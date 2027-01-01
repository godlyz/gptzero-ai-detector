"use client";
// Site-owned production analytics loaders.
//
// Shipsite keeps the owner's analytics ids in its own settings and does not
// manage lib/site-config.json here, so any public id the build's kit has not
// picked up is kept in THIS file, in static production code. The loader below
// runs without a settings API or database: nothing is fetched, so measurement
// survives settings requests failing. Only a vendor missing from the page is
// injected here, via document.createElement("script"); GA4 and Plausible stay
// with the measurement kit's own loader (components/Analytics and
// lib/shipsite-events.ts), so no vendor is ever requested twice.
//
// Privacy: the script is mounted behind the kit's mayReport() gate — the
// "session" mode waits for the visitor's consent, and the "aggregate" mode
// (this site) never counts a Do Not Track / Global Privacy Control browser.

import { useEffect } from "react";
import siteConfig from "./site-config.json";
import { mayReport } from "./shipsite-events";

type AnalyticsTags = {
  gtm?: string;
  ga4?: string;
  cloudflare?: string;
  clarity?: string;
  plausible?: { src?: string; domain?: string } | null;
};

// Microsoft Clarity, from the owner's analytics settings (public project id).
// Used only when the build's analyticsTags carries no clarity id of its own.
const PRODUCTION_CLARITY_ID = "1015i6wjqg3";

/** The tags the live page reports with: the build's analyticsTags plus the ids only this file holds. */
export function productionAnalyticsTags(): AnalyticsTags {
  const tags = (siteConfig as { analyticsTags?: AnalyticsTags | null }).analyticsTags ?? {};
  return tags.clarity ? tags : { ...tags, clarity: PRODUCTION_CLARITY_ID };
}

function clarityAlreadyLoaded(w: any): boolean {
  try {
    return typeof w.clarity === "function" ||
      Boolean(w.document.querySelector('script[src^="https://www.clarity.ms/tag/"]'));
  } catch {
    return false;
  }
}

/** Inject the one vendor the page misses (Microsoft Clarity), once, on production builds only. */
export function loadProductionAnalytics(): void {
  if (typeof window === "undefined") return;
  // Supplied public ids ship in production builds only; previews, dev and
  // every other build load nothing here. Same gate the kit uses before
  // forwarding events to vendors.
  if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
  const w = window as any;
  if (!w.__shipsiteProductionTags) {
    w.__shipsiteProductionTags = true;
    // In the "session" mode agreement arrives as the consent control's event;
    // re-run the gate then. Aggregate mode needs no consent.
    w.addEventListener?.("shipsite:analytics-consent", () => loadProductionAnalytics());
  }
  if (!mayReport()) return;
  const id = productionAnalyticsTags().clarity;
  if (!id || clarityAlreadyLoaded(w)) return;
  // Clarity's standard queue loader, mounted exactly once: calls made before
  // the script arrives are queued and replayed by the real loader, so the
  // kit's clarity("event", …) / clarity("set", "funnel_step", …) forwards work
  // from the first event on.
  w.clarity = w.clarity || ((...args: unknown[]) => {
    (w.clarity.q = w.clarity.q || []).push(args);
  });
  w.clarity.q = w.clarity.q || [];
  const script = w.document.createElement("script");
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${encodeURIComponent(id)}`;
  const first = w.document.getElementsByTagName("script")[0];
  const parent: ParentNode = first?.parentNode ?? w.document.head;
  parent.insertBefore(script, first ?? null);
}

/** Mounted once from app/layout.tsx beside the kit's <Analytics />; renders nothing. */
export default function ProductionAnalytics(): null {
  useEffect(() => { loadProductionAnalytics(); }, []);
  return null;
}
