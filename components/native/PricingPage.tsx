import type { NativeRouteProps } from "./registry";
import type { SiteConfig } from "@/lib/content";
import { SiteShell } from "@/components/site/SiteChrome";
import { FaqBlock, SectionView } from "@/components/site/PageBits";
import { Plans, PlanCard, Section, inline } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";

type Tier = { id: string; name: string; monthly?: number; yearly?: number; once?: number; features: string[] };

const TIERS: Tier[] = [
  { id: "pro", name: "Pro", monthly: 9, yearly: 90, features: ["20,000 words per scan", "20 files per batch run", "200 saved scans", "50 shareable reports a month"] },
  { id: "studio", name: "Studio", monthly: 19, yearly: 190, features: ["50,000 words per scan", "100 files per batch run", "1,000 saved scans", "300 shareable reports a month"] },
  { id: "report-pack", name: "Report Pack", once: 19, features: ["20,000 words per scan", "20 files per batch run", "40 saved scans", "20 shareable reports"] },
];

export function PricingPage({ content, config }: NativeRouteProps & { config: SiteConfig }) {
  const ui = uiStringsFor();
  const comparison = content.sections.find((s) => s.id === "comparison");
  const table = comparison?.table;
  const closing = content.sections.find((s) => s.id === "closing");
  const perMonth = (n: number) => <><span className="aid-price">${n}</span><span className="aid-per">/mo</span></>;
  const card = (t: Tier, yearly: boolean) => (
    <PlanCard
      key={t.id + (yearly ? "-y" : "")}
      name={t.name}
      price={t.once ? <><span className="aid-price">${t.once}</span><span className="aid-per"> once</span></> : yearly ? perMonth(t.yearly! / 12) : perMonth(t.monthly!)}
      terms={t.once ? "One purchase, no renewal" : yearly ? <>Billed ${t.yearly} a year · save 17%</> : "Billed monthly · cancel anytime"}
      features={t.features}
      featured={t.id === "pro"}
      billing={t.once ? undefined : yearly ? "year" : "month"}
    />
  );
  return (
    <SiteShell config={config}>
      <header className="aid-page-head aid-pricing-head">
        <div className="ss-container">
        <h1>{content.h1}</h1>
        <p className="aid-page-lede">{inline(content.heroText)}</p>
        </div>
      </header>
      <Section id="plans" title="Plans" className="aid-plans-section" data-state="checkout_unavailable">
        <p className="aid-plans-note">{content.sections.find((s) => s.id === "plans")?.body}</p>
        <Plans periods={{ month: uiStringsFor().monthly ?? "Monthly", year: "Yearly" }} defaultPeriod="month" className="aid-plans">
          {[TIERS[0], TIERS[1]].map((t) => card(t, false))}
          {card(TIERS[2], false)}
          {[TIERS[0], TIERS[1]].map((t) => card(t, true))}
        </Plans>
        <p className="aid-sales-closed" role="note">{ui.checkoutClosed}</p>
      </Section>
      {comparison ? <SectionView section={comparison} band /> : null}
      <FaqBlock content={content} />
      <Section id="closing" title={closing?.title ?? "Check text now"} className="aid-closing">
        <p>{closing?.body}</p>
        <a className="aid-btn aid-btn-primary" href="/#tool">{ui.detect}</a>
      </Section>
    </SiteShell>
  );
}

export default PricingPage;
