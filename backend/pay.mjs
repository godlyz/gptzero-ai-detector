// /api/pay/* for AI Detector. No payment platform is connected yet, so nothing is sold:
// checkout answers 503 payments_not_connected, plan reports the Free tier and the page hides buy controls.
import { json, fail, rateLimit, currentUser, activePlan, planLimits, readJson, TIER_LIMITS } from "./site-api.mjs";

const OFFERS = [
  { id: "pro", tier_id: "pro", period: "month", price_usd: 9 },
  { id: "pro-annual", tier_id: "pro-annual", period: "year", price_usd: 90 },
  { id: "studio", tier_id: "studio", period: "month", price_usd: 19 },
  { id: "studio-annual", tier_id: "studio-annual", period: "year", price_usd: 190 },
];

export function paymentsConnected(env) {
  return Boolean(env.PAYMENT_SECRET_KEY || env.PAYMENT_TEST_SECRET_KEY || env.PAYMENT_PROVIDER_KEY);
}

export async function handlePay(request, env, path, url) {
  if (path === "/api/pay/status") {
    const key = env.PAYMENT_SECRET_KEY || "";
    const testKey = env.PAYMENT_TEST_SECRET_KEY || "";
    const mode = /^sk_live_|rk_live_/.test(key) ? "live" : /^sk_test_|rk_test_/.test(testKey) ? "test" : "setup";
    return json({ ready: mode !== "setup", keysBound: mode !== "setup", mode, project: env.SHIPSITE_PROJECT_ID || null, provider: env.PAYMENT_PROVIDER || null, products: [] });
  }
  if (path === "/api/pay/plan") {
    const user = await currentUser(request, env);
    const plan = user && env.DB ? await activePlan(env.DB, user) : "free";
    const plans = Object.entries(TIER_LIMITS).map(([id, limits]) => {
      const offer = OFFERS.find((o) => o.tier_id === id);
      return {
        id, limits, price_usd: offer?.price_usd ?? 0, billing_period: id === "free" ? "none" : offer?.period === "year" ? "year" : "month",
        checkout: id === "free" || !offer ? "disabled" : paymentsConnected(env) ? "enabled" : "unavailable",
      };
    });
    return json({ plan, limits: planLimits(plan), plans, selling: paymentsConnected(env) && env.PUBLIC_SALES !== "false" });
  }
  if (!paymentsConnected(env)) {
    // A visitor who opens these in a browser gets a page, never raw JSON.
    if (path === "/api/pay/checkout" || path === "/api/pay/return" || path === "/api/pay/") {
      return Response.redirect(new URL("/pricing/", url.origin).href, 303);
    }
    if (path === "/api/pay/webhook") return fail(503, "payments_not_connected");
    return fail(503, "payments_not_connected");
  }
  // Connected: the platform's keys decide test or live; nothing below runs until they exist.
  if (path === "/api/pay/checkout") {
    if (request.method !== "GET") return fail(405, "method_not_allowed");
    const user = await currentUser(request, env);
    if (!user) return fail(401, "unauthenticated");
    const offer = OFFERS.find((o) => o.id === url.searchParams.get("plan"));
    if (!offer) return fail(400, "unknown_plan");
    return fail(503, "payments_not_connected");
  }
  if (path === "/api/pay/portal") {
    const user = await currentUser(request, env);
    if (!user) return fail(401, "unauthenticated");
    return fail(403, "forbidden");
  }
  if (path === "/api/pay/webhook") return fail(503, "payments_not_connected");
  if (path === "/api/pay/return" || path === "/api/pay/") return fail(503, "payments_not_connected");
  return fail(404, "not_found");
}
