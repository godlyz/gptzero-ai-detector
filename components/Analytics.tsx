// Analytics tags from lib/site-config.json (analyticsTags), rendered only on the
// production build. Each vendor's bootstrap runs as code; no script text.
"use client";

import { useEffect } from "react";
import siteConfig from "../lib/site-config.json";

const isProduction = process.env.NEXT_PUBLIC_BUILD_ENV === "production";

type Tags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { domain?: string; src?: string };
};

function addScript(src: string, attrs: Record<string, string> = {}) {
  if (document.querySelector(`script[src="${src}"]`)) return;
  const s = document.createElement("script");
  s.src = src;
  s.async = true;
  for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
  document.head.appendChild(s);
}

function load(tags: Tags) {
  const w = window as unknown as Record<string, unknown>;
  if (tags.ga4) {
    w.dataLayer = w.dataLayer || [];
    w.gtag = function () {
      (w.dataLayer as unknown[]).push(arguments);
    };
    const gtag = w.gtag as (...a: unknown[]) => void;
    gtag("js", new Date());
    gtag("config", tags.ga4);
    addScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
  }
  if (tags.clarity) {
    w.clarity = w.clarity || function () {
      const q = ((w.clarity as unknown as { q?: unknown[] }).q = (w.clarity as unknown as { q?: unknown[] }).q || []);
      q.push(arguments);
    };
    addScript(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
  }
  if (tags.gtm) {
    w.dataLayer = w.dataLayer || [];
    (w.dataLayer as unknown[]).push({ "gtm.start": Date.now(), event: "gtm.js" });
    addScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
  }
  if (tags.cloudflare) {
    addScript("https://static.cloudflareinsights.com/beacon.min.js", { "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }) });
  }
  const plausible = tags.plausible;
  if (plausible?.src) {
    try {
      if (new URL(plausible.src).protocol === "https:") {
        addScript(plausible.src, plausible.domain ? { "data-domain": plausible.domain } : {});
      }
    } catch {
      /* invalid URL: skipped */
    }
  }
}

export default function Analytics() {
  useEffect(() => {
    if (isProduction) load(siteConfig.analyticsTags as Tags);
  }, []);
  return null;
}
