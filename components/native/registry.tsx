import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import { HomePage } from "./HomePage";
import { ReadingPage } from "./ReadingPage";
import { ContactPage } from "./InteriorPages";
import { CookiesPage } from "./InteriorPages";
import { GptzeroPage } from "./InteriorPages";
import { GptzeroVsZerogptPage } from "./InteriorPages";
import { HowItWorksPage } from "./InteriorPages";
import { PricingPage } from "./PricingPage";
import { PrivacyPage } from "./InteriorPages";
import { RefundPage } from "./InteriorPages";
import { TermsPage } from "./InteriorPages";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/ai-detector-false-positive/": ReadingPage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/gptzero/": GptzeroPage,
  "/gptzero-vs-zerogpt/": GptzeroVsZerogptPage,
  "/how-it-works/": HowItWorksPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund/": RefundPage,
  "/terms/": TermsPage,
};

