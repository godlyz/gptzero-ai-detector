import type { ReactNode } from "react";
import type { NativeRouteProps } from "./registry";
import type { SiteConfig } from "@/lib/content";
import { SiteShell } from "@/components/site/SiteChrome";
import { SectionView, FaqBlock } from "@/components/site/PageBits";
import { Closing, inline } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";


/** A reading page: its title line, its sections in copy order, its questions, back to the checker. */
export function ReadingPage({ content, config, children, lead, related }: NativeRouteProps & { children?: ReactNode; lead?: ReactNode; related?: ReactNode }) {
  const flow = content.sections.filter((s) => s.id !== "closing");
  const closing = content.sections.find((s) => s.id === "closing");
  return (
    <SiteShell config={config}>
      <header className="aid-page-head">
        <div className="ss-container">
        <h1>{content.h1}</h1>
        {lead ?? (content.heroText ? <p className="aid-page-lede">{inline(content.heroText)}</p> : null)}
      </div>
      </header>
      {children}
      {flow.map((section, index) => (
        <SectionView key={section.id} section={section} band={index % 2 === 1} />
      ))}
      {content.faq?.length ? <FaqBlock content={content} /> : null}
      {related ? <div className="ss-container"><div className="aid-prose aid-related">{related}</div></div> : null}
      <Closing
        id={closing?.id ?? "closing"}
        title={closing?.title ?? content.h1}
        line={closing?.body}
        className="aid-closing"
        action={<a className="aid-btn aid-btn-primary aid-closing-link" href="/#tool">{uiStringsFor().detect}</a>}
      />
    </SiteShell>
  );
}
