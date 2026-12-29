// HTML answers the Worker builds itself: a 404 page and a public share report.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const base = (title, body, extraHead = "") => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>${extraHead}
<style>
:root{color-scheme:light dark;--bg:#fff;--fg:#1f1a1b;--muted:#5c5355;--wine:#4a0f1c;--accent:#ffd23f;--line:#e6dfe0}
@media (prefers-color-scheme:dark){:root{--bg:#1a1315;--fg:#f4eef0;--muted:#b9adb0;--line:#3a2f32}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:17px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:640px;margin:0 auto;padding:56px 20px 72px}
h1{font-size:clamp(28px,5vw,40px);line-height:1.15;margin:0 0 16px;text-wrap:balance}
p{margin:0 0 14px;color:var(--muted)}
a{color:var(--wine)}@media (prefers-color-scheme:dark){a{color:#ffd23f}}
.big{font-size:72px;font-weight:700;line-height:1;color:var(--fg);font-variant-numeric:tabular-nums}
.bar{height:12px;border-radius:6px;background:var(--line);overflow:hidden;margin:20px 0}
.bar i{display:block;height:100%;background:var(--wine)}
.meta{font-size:15px}
</style></head>
<body><main>${body}</main></body></html>`;

export function notFoundResponse(env, url) {
  const html = base("Page not found — AI Detector", `<h1>This page does not exist</h1>
<p>The address <strong>${esc(url.pathname)}</strong> has no page here. The free checker runs from the home page.</p>
<p><a href="/">Go to the AI Detector checker</a> · <a href="/pricing/">Pricing</a> · <a href="/contact/">Contact</a></p>`);
  const headers = { "content-type": "text/html; charset=utf-8" };
  if (env.SHIPSITE_ENVIRONMENT !== "production") headers["x-robots-tag"] = "noindex, nofollow";
  return new Response(html, { status: 404, headers });
}

// A share link shows the score and the per-sentence marks only; the text itself never leaves the owner's device.
export function reportPage(report, slug) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(report.overall) || 0)));
  const marks = Array.isArray(report.sentences) ? report.sentences : [];
  const rows = marks.map((m, i) => {
    const p = Math.max(0, Math.min(100, Math.round(Number(m.prob) * 100)));
    return `<li><span>${p}% likely ${p >= 50 ? "AI" : "human"}</span><span class="dot" aria-hidden="true"></span></li>`;
  }).join("");
  const date = report.created_at ? String(report.created_at).slice(0, 10) : "";
  return base(`AI Detector report — ${pct}% AI`, `<p>Shared detection report${date ? ` · <time datetime="${esc(date)}">${esc(date)}</time>` : ""}</p>
<h1>${pct}% likely AI-written</h1>
<div class="bar" role="img" aria-label="${pct}% likely AI-written"><i style="width:${pct}%"></i></div>
<p class="meta">${Number(report.word_count) || 0} words · ${marks.length} sentences marked${date ? ` · ${esc(date)}` : ""}</p>
<p>The text itself is not included: this report shows the score and the sentence marks only.</p>
<ol style="padding-left:20px;color:var(--muted)">${rows}</ol>
<p><a href="/">Check your own text with the free AI Detector</a></p>`);
}
