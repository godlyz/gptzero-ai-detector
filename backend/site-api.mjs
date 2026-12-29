// AI Detector's own API: sessions, saved scans, public reports, batch runs, contact.
import { createHash } from "node:crypto";

const TIER_LIMITS = {
  free: { saved_scans: 0, shareable_reports_per_month: 0, batch_files_per_run: 1, seats: 0, history_months: 0 },
  pro: { saved_scans: 200, shareable_reports_per_month: 50, batch_files_per_run: 20, seats: 1, history_months: 12 },
  "pro-annual": { saved_scans: 200, shareable_reports_per_month: 50, batch_files_per_run: 20, seats: 1, history_months: 12 },
  studio: { saved_scans: 1000, shareable_reports_per_month: 250, batch_files_per_run: 100, seats: 5, history_months: 24 },
  "studio-annual": { saved_scans: 1000, shareable_reports_per_month: 250, batch_files_per_run: 100, seats: 5, history_months: 24 },
};
export { TIER_LIMITS };

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}
export const fail = (status, error) => json({ error }, status);

export async function readJson(request, maxBytes = 2_000_000) {
  const text = await request.text();
  if (text.length > maxBytes) return { error: "too_large" };
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" ? value : { error: "bad_request" };
  } catch {
    return { error: "bad_request" };
  }
}

function clientIp(request) {
  return request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

// Fixed windows of 60 s, kept per bucket; old windows are pruned as they are touched.
export async function rateLimit(db, bucket, limit) {
  const window = Math.floor(Date.now() / 60_000);
  await db.prepare("DELETE FROM rate_hits WHERE window_start < ?").bind(window - 2).run();
  const row = await db.prepare(
    "INSERT INTO rate_hits (bucket, window_start, hits) VALUES (?, ?, 1) ON CONFLICT(bucket, window_start) DO UPDATE SET hits = hits + 1 RETURNING hits",
  ).bind(bucket, window).first();
  return (row?.hits ?? limit + 1) <= limit;
}

export async function currentUser(request, env) {
  const raw = request.headers.get("cookie") || "";
  const pair = raw.split(";").map((p) => p.trim()).find((p) => p.startsWith("shipsite_session="));
  const token = pair ? decodeURIComponent(pair.slice("shipsite_session=".length)) : "";
  if (!token || !env.DB) return null;
  try {
    const hash = createHash("sha256").update(token).digest("hex");
    const row = await env.DB.prepare(
      "SELECT user_sub, user_email, expires_at FROM shipsite_sessions WHERE token_hash = ?",
    ).bind(hash).first();
    if (!row || typeof row.user_sub !== "string" || !row.user_sub.trim()) return null;
    if (Date.parse(row.expires_at) <= Date.now()) return null;
    return { sub: row.user_sub, email: typeof row.user_email === "string" ? row.user_email : null };
  } catch {
    return null;
  }
}

export function planLimits(planId) {
  return TIER_LIMITS[planId] || TIER_LIMITS.free;
}

// A paid plan is whatever the site's entitlement records say; nothing is sold yet, so free is the default.
export async function activePlan(db, user) {
  if (!db) return "free";
  try {
    const row = await db.prepare(
      "SELECT tier_id FROM shipsite_entitlements WHERE user_sub = ? AND (ends_at IS NULL OR ends_at > ?) ORDER BY updated_at_ms DESC LIMIT 1",
    ).bind(user.sub, Date.now()).first();
    return row?.tier_id && TIER_LIMITS[row.tier_id] ? row.tier_id : "free";
  } catch {
    return "free";
  }
}

async function idempotent(db, request, scope, owner, build) {
  const key = request.headers.get("idempotency-key");
  if (!key || key.length > 200) return build();
  const existing = await db.prepare(
    "SELECT response FROM idempotency_keys WHERE scope = ? AND key = ? AND owner_sub = ? AND created_at > ?",
  ).bind(scope, key, owner, new Date(Date.now() - 86_400_000).toISOString()).first();
  if (existing) return json(JSON.parse(existing.response));
  const response = await build();
  if (response.status < 300) {
    const body = await response.clone().text();
    await db.prepare("INSERT OR IGNORE INTO idempotency_keys (scope, key, owner_sub, response, created_at) VALUES (?, ?, ?, ?, ?)")
      .bind(scope, key, owner, body, new Date().toISOString()).run();
  }
  return response;
}

const id = (prefix) => prefix + "_" + createHash("sha256").update(prefix + Math.random() + Date.now()).digest("hex").slice(0, 12);

function validSentences(value) {
  return Array.isArray(value) && value.length > 0 && value.length <= 5000 &&
    value.every((s) => s && typeof s.text === "string" && typeof s.score === "number" && ["likely_ai", "likely_human", "mixed"].includes(s.label));
}

export async function handleSiteApi(request, env, path) {
  const db = env.DB;
  if (!db) return fail(503, "database_unavailable");
  const user = await currentUser(request, env);

  if (path === "/api/auth/config") {
    return json({ google: null, guest: true, checkout: false });
  }

  if (path === "/api/auth/me") {
    if (!(await rateLimit(db, `me:${clientIp(request)}`, 60))) return fail(429, "rate_limited");
    if (!user) return json({ user: null });
    const plan = await activePlan(db, user);
    return json({ user: { sub: user.sub, email: user.email, plan, limits: planLimits(plan) } });
  }

  if (path === "/api/scans") {
    if (!user) return fail(401, "unauthenticated");
    if (request.method === "GET") {
      const plan = await activePlan(db, user);
      const months = planLimits(plan).history_months;
      const since = new Date(Date.now() - months * 30.5 * 86_400_000).toISOString();
      const { results } = await db.prepare(
        "SELECT id, overall, word_count, sentences, created_at, (SELECT slug FROM reports r WHERE r.scan_id = s.id) AS report_slug FROM saved_scans s WHERE owner_sub = ? AND created_at >= ? ORDER BY created_at DESC LIMIT 200",
      ).bind(user.sub, since).all();
      return json({ scans: results || [], remaining: Math.max(0, planLimits(plan).saved_scans - (results || []).length) });
    }
    if (request.method !== "POST") return fail(405, "method_not_allowed");
    if (!(await rateLimit(db, `scans:${user.sub}`, 30))) return fail(429, "rate_limited");
    const plan = await activePlan(db, user);
    const limits = planLimits(plan);
    if (limits.saved_scans === 0) return json({ error: "entitlement_required", plan, limits, upgrade_to: "pro" }, 402);
    const body = await readJson(request);
    if (body.error) return fail(400, "bad_request");
    const overall = Math.round(Number(body.overall));
    const wordCount = Math.round(Number(body.word_count));
    if (!Number.isFinite(overall) || overall < 0 || overall > 100 || !Number.isFinite(wordCount) || wordCount < 0 || !validSentences(body.sentences)) {
      return fail(400, "bad_request");
    }
    const sourceText = typeof body.source_text === "string" && body.source_text.length <= 400_000 ? body.source_text : null;
    return idempotent(db, request, "scan", user.sub, async () => {
      const { count } = await db.prepare("SELECT COUNT(*) AS count FROM saved_scans WHERE owner_sub = ?").bind(user.sub).first();
      if (count >= limits.saved_scans) return json({ error: "entitlement_required", plan, limits, upgrade_to: "studio" }, 402);
      const scanId = id("sc");
      const createdAt = new Date().toISOString();
      await db.prepare("INSERT INTO saved_scans (id, owner_sub, overall, word_count, sentences, source_text, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(scanId, user.sub, overall, wordCount, JSON.stringify(body.sentences), sourceText, createdAt).run();
      return json({ id: scanId, created_at: createdAt, remaining: limits.saved_scans - count - 1 }, 201);
    });
  }

  if (path.startsWith("/api/scans/")) {
    if (!user) return fail(401, "unauthenticated");
    const scanId = path.slice("/api/scans/".length);
    const row = await db.prepare("SELECT id, overall, word_count, sentences, source_text, created_at FROM saved_scans WHERE id = ? AND owner_sub = ?")
      .bind(scanId, user.sub).first();
    if (!row) return fail(404, "not_found");
    if (request.method === "DELETE") {
      await db.prepare("DELETE FROM saved_scans WHERE id = ?").bind(scanId).run();
      return json({ deleted: true });
    }
    return json({ ...row, sentences: JSON.parse(row.sentences) });
  }

  if (path === "/api/reports") {
    if (!user) return fail(401, "unauthenticated");
    if (request.method !== "POST") return fail(405, "method_not_allowed");
    const plan = await activePlan(db, user);
    const limits = planLimits(plan);
    if (limits.shareable_reports_per_month === 0) return json({ error: "entitlement_required", plan, limits, upgrade_to: "pro" }, 402);
    const body = await readJson(request);
    if (body.error) return fail(400, "bad_request");
    return idempotent(db, request, "report", user.sub, async () => {
      const scan = await db.prepare("SELECT id FROM saved_scans WHERE id = ? AND owner_sub = ?").bind(String(body.scan_id || ""), user.sub).first();
      if (!scan) return fail(404, "not_found");
      const existing = await db.prepare("SELECT slug FROM reports WHERE scan_id = ?").bind(scan.id).first();
      if (existing) return json({ slug: existing.slug, url: `/r/${existing.slug}` });
      const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
      const { count } = await db.prepare("SELECT COUNT(*) AS count FROM reports r JOIN saved_scans s ON s.id = r.scan_id WHERE s.owner_sub = ? AND r.created_at >= ?")
        .bind(user.sub, since).first();
      if (count >= limits.shareable_reports_per_month) return json({ error: "entitlement_required", plan, limit: limits.shareable_reports_per_month, unit: "reports_per_month" }, 402);
      const slug = createHash("sha256").update(scan.id + Math.random()).digest("hex").slice(0, 16);
      await db.prepare("INSERT INTO reports (id, scan_id, slug, created_at) VALUES (?, ?, ?, ?)")
        .bind(id("rp"), scan.id, slug, new Date().toISOString()).run();
      return json({ slug, url: `/r/${slug}` }, 201);
    });
  }

  if (path === "/api/batch") {
    if (!user) return fail(401, "unauthenticated");
    if (request.method !== "POST") return fail(405, "method_not_allowed");
    if (!(await rateLimit(db, `batch:${user.sub}`, 10))) return fail(429, "rate_limited");
    const plan = await activePlan(db, user);
    const limits = planLimits(plan);
    if (limits.batch_files_per_run <= 1) return json({ error: "entitlement_required", plan, limits, upgrade_to: "pro" }, 402);
    const body = await readJson(request, 8_000_000);
    if (body.error) return fail(400, "bad_request");
    const files = Array.isArray(body.files) ? body.files : [];
    if (files.length === 0 || files.length > limits.batch_files_per_run) {
      return json({ error: "batch_limit", limit: limits.batch_files_per_run, unit: "files_per_run", plan }, files.length === 0 ? 400 : 402);
    }
    if (!files.every((f) => f && typeof f.name === "string" && typeof f.overall === "number" && Number.isFinite(f.overall))) return fail(400, "bad_request");
    // Detection ran in the visitor's browser; the batch keeps the per-file verdicts together.
    const runId = id("bt");
    const createdAt = new Date().toISOString();
    const results = files.map((f) => ({ name: f.name.slice(0, 200), overall: Math.round(f.overall), word_count: Math.max(0, Math.round(Number(f.word_count) || 0)) }));
    await db.prepare("INSERT INTO batch_runs (id, owner_sub, status, total, results, created_at) VALUES (?, ?, 'complete', ?, ?, ?)")
      .bind(runId, user.sub, results.length, JSON.stringify(results), createdAt).run();
    return json({ id: runId, status: "complete", total: results.length, created_at: createdAt, results }, 201);
  }

  if (path === "/api/_site/contact") {
    if (request.method !== "POST") return fail(405, "method_not_allowed");
    if (!(await rateLimit(db, `contact:${clientIp(request)}`, 5))) return fail(429, "rate_limited");
    const raw = await request.text();
    let fields = {};
    try { fields = Object.fromEntries(new URLSearchParams(raw)); } catch { return fail(400, "bad_request"); }
    const message = (fields.message || "").trim();
    const email = (fields.email || "").trim();
    if (!message || message.length > 10_000 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(400, "invalid_input");
    await db.prepare("INSERT INTO shipsite_contact_messages (id, name, email, subject, message, page, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(id("cm"), (fields.name || "").trim().slice(0, 200) || null, email.slice(0, 200), (fields.subject || "").trim().slice(0, 300) || null, message, (fields.page || "/contact/").slice(0, 200), new Date().toISOString()).run();
    // A submit that raced hydration arrives as a native form post: send the visitor back to the form.
    if ((request.headers.get("Accept") || "").includes("text/html")) {
      return new Response(null, { status: 303, headers: { Location: "/contact/?sent=1" } });
    }
    return json({ ok: true }, 201);
  }

  return fail(404, "not_found");
}

// Public report page: a slug shows a scan's score and sentence marks, never its text or owner.
export async function publicReport(env, slug) {
  if (!env.DB || !/^[a-f0-9]{16}$/.test(slug)) return null;
  try {
    const row = await env.DB.prepare(
      "SELECT s.overall, s.word_count, s.sentences, r.created_at FROM reports r JOIN saved_scans s ON s.id = r.scan_id WHERE r.slug = ?",
    ).bind(slug).first();
    if (!row) return null;
    return { overall: row.overall, word_count: row.word_count, sentences: JSON.parse(row.sentences), created_at: row.created_at };
  } catch {
    return null;
  }
}
