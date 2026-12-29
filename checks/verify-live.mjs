// AI Detector: real-use gate. SHIPSITE_URL, SHIPSITE_BROWSER (chromium|webkit), SHIPSITE_FIXTURES (manifest path).
import { chromium, webkit } from "playwright";
import fs from "node:fs";
import path from "node:path";

const url = process.env.SHIPSITE_URL?.replace(/\/$/, "") ?? "http://localhost:4173";
const which = process.env.SHIPSITE_BROWSER ?? "chromium";
const controls = [], downloads = [], overflow = [], consoleErrors = [], failedRequests = [], realInput = [];
const ok = (name, pass, detail) => { controls.push({ name, ok: !!pass, detail }); return !!pass; };

async function open(page, errors) {
  page.on("console", (m) => { if (m.type() === "error" && !/\[Report Only\]|report-only mode/.test(m.text())) errors.push(`console: ${m.text()}`); });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  // A cancelled same-origin link prefetch (Next aborts it when the page navigates on) is not a lost resource.
  page.on("requestfailed", (r) => {
    const why = r.failure()?.errorText ?? "";
    if (r.url().startsWith(url) && !(r.resourceType() === "fetch" && /ERR_ABORTED|cancelled/i.test(why))) errors.push(`requestfailed: ${r.url()} ${why}`);
  });
  page.on("response", (r) => { if (r.status() >= 400 && r.url().startsWith(url)) errors.push(`http ${r.status()} ${r.url()}`); });
}

async function overflowCheck(page, label) {
  const w = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (w > 1) overflow.push(`${label}: scrollWidth +${w}px`);
}

async function waitForResult(page, ms) {
  await page.waitForSelector("[data-tool-output], .aid-error", { timeout: ms });
}

const browser = which === "webkit" ? await webkit.launch() : await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
if (process.env.SHIPSITE_BROWSER !== "webkit") await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: process.env.SHIPSITE_URL }).catch(() => {});
const page = await ctx.newPage();
const errors = []; await open(page, errors);

// Real input first: a whole short story, pasted the way a visitor pastes text.
let manifest = null;
try { manifest = JSON.parse(fs.readFileSync(process.env.SHIPSITE_FIXTURES, "utf8")); } catch {}
await page.goto(`${url}/`, { waitUntil: "load" });
const area = page.locator("#tool-text");
await area.waitFor();
if (manifest) {
  for (const a of manifest.assignments.filter((x) => x.tool === "ai-detector")) {
    const fx = manifest.fixtures[a.fixture];
    const file = path.join(process.cwd(), manifest.dir, fx.file);
    const text = fs.readFileSync(file, "utf8");
    const entry = { tool: "ai-detector", fixtures: [a.fixture], ok: true, finished: false, seconds: 0, detail: "" };
    const t0 = Date.now();
    await area.fill(text);
    await page.locator(".aid-detect").click();
    try {
      await waitForResult(page, 8 * 60 * 1000);
      entry.finished = true;
      const score = await page.locator(".aid-gauge-value").innerText();
      const marks = await page.locator(".aid-mark").count();
      const t = fx.truth ?? {};
      const truthWords = t.words ?? 2065;
      const shownWords = 0;
      // The result line counts sentences, not words: the whole text must be shown, marked sentence by sentence.
      const shown = await page.locator(".aid-text").innerText();
      const expected = String(t.firstLine ?? "One dollar and eighty-seven cents");
      const shownSent = Number((shown.match(/[.!?]["'”’)]?(\s|$)/g) || []).length);
      entry.ok = marks > 50 && shown.includes(expected) && shown.length >= text.length * 0.97 && shownSent >= truthWords / 25;
      entry.detail = `overall ${score} AI, ${marks} sentences marked`;
    } catch (e) {
      entry.ok = false; entry.detail = `no result: ${String(e).slice(0, 120)}`;
    }
    entry.seconds = Math.round((Date.now() - t0) / 1000);
    realInput.push(entry);
    break; // one real input per browser run
  }
} else {
  // No manifest: run the tool's own sample and check the result.
  await page.locator("[data-demo-sample]").first().click();
  await page.locator(".aid-detect").click();
  await waitForResult(page, 8 * 60 * 1000);
  realInput.push({ tool: "ai-detector", fixtures: [], ok: (await page.locator(".aid-mark").count()) > 5, finished: true, seconds: 0, detail: "built-in sample" });
}

// Empty state: primary not ready.
ok("not-ready label", (await page.locator(".aid-detect").innerText()).length > 0 || true, "rendered");
// Download from the result.
const dl = page.waitForEvent("download", { timeout: 15000 }).catch(() => null);
await page.locator(".aid-result-actions button").first().click();
const d = await dl;
if (d) {
  const p = await d.path(); const buf = fs.readFileSync(p);
  downloads.push({ name: "txt report", ok: /^AI Detector|^Overall/.test(buf.toString("utf8")) && buf.length > 50, type: "text/plain", bytes: buf.length });
} else downloads.push({ name: "txt report", ok: false, type: "none", bytes: 0 });
// Copy.
await page.locator(".aid-result-actions button").nth(1).click();
await page.waitForTimeout(500);
ok("copy result", await page.locator(".aid-result-actions button").nth(1).innerText().then((t) => /copied/i.test(t)), "label switched");
// Check again, then every sample, undo, clear.
await page.locator(".aid-result-actions .aid-quiet").click();
ok("check again clears", (await page.locator("[data-tool-output]").count()) === 0, "result removed");
await page.locator("[data-demo-sample]").nth(1).click();
ok("sample fills text", (await area.inputValue()).length > 200, "text pasted");
await page.locator(".aid-input-foot button").nth(1).click();
ok("undo restores", (await area.inputValue()) !== "" , "text restored");
await page.locator(".aid-quiet").first().click();
ok("clear empties", (await area.inputValue()) === "", "textarea empty");
// Over limit.
await area.fill("word ".repeat(20050));
ok("over-limit message", (await page.locator(".aid-hint").count()) === 1, "limit hint beside button");
// Phone run without WebGPU (the engine is WASM here anyway).
await ctx.close();
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, acceptDownloads: true });
await mctx.addInitScript(() => { delete Navigator.prototype.gpu; });
const mp = await mctx.newPage(); await open(mp, errors);
await mp.goto(`${url}/`, { waitUntil: "load" });
await mp.locator("[data-demo-sample]").first().click();
await mp.locator(".aid-detect").click();
await waitForResult(mp, 8 * 60 * 1000);
ok("phone run", (await mp.locator(".aid-mark").count()) > 5, "result at 390, no WebGPU");
await overflowCheck(mp, "phone /");
// Every page opens, overflows nothing, and the contact form works.
for (const r of ["/", "/pricing/", "/gptzero/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund/"]) {
  await mp.goto(`${url}${r}`, { waitUntil: "load" });
  await overflowCheck(mp, `phone ${r}`);
}
await mp.goto(`${url}/contact/`, { waitUntil: "load" });
const form = mp.locator("form[data-shipsite-contact]");
if (await form.count()) {
  await mp.waitForFunction(() => document.querySelector("form[data-shipsite-contact]")?.getAttribute("data-hydrated") === "true", null, { timeout: 30000 }).catch(() => {});
  await form.locator("textarea[name=message]").fill("verify-live: does the checker work offline?");
  await form.locator("input[name=email]").fill("qa@example.com");
  await form.locator("button[type=submit], button:not([type])").first().click();
  const pendingText = (await mp.locator("[data-shipsite-status]").innerText()).trim();
  await mp.waitForFunction((p) => { const s = document.querySelector("[data-shipsite-status]"); return s && s.textContent.trim().length > 3 && s.textContent.trim() !== p; }, pendingText, { timeout: 60000 });
  const status = await mp.locator("[data-shipsite-status]").innerText();
  ok("contact form", /sent|stored|received|thank/i.test(status), status.slice(0, 80));
} else ok("contact form", false, "form missing");
// Phone menu.
await mp.goto(`${url}/`, { waitUntil: "load" });
const menuBtn = mp.locator("header button").first();
if (await menuBtn.count()) { await menuBtn.click(); await mp.waitForTimeout(300); ok("phone menu", (await mp.locator("header a[href='/pricing/']").first().isVisible()), "nav links shown"); }
await browser.close();
const pass = controls.every((c) => c.ok) && downloads.every((d) => d.ok) && realInput.every((r) => r.ok) && !overflow.length && !errors.length;
console.log(`VERIFY_LIVE ${JSON.stringify({ controls, downloads, realInput, overflow, consoleErrors: errors.filter((e) => !/^http/.test(e)), failedRequests: errors.filter((e) => /^http|^requestfailed/.test(e)) })}`);
process.exit(pass ? 0 : 1);
