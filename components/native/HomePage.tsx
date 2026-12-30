import type { NativeRouteProps } from "./registry";
import { SiteShell } from "@/components/site/SiteChrome";
import { SectionView, FaqBlock } from "@/components/site/PageBits";
import { AIDetectorTool } from "@/components/AIDetectorTool";
import { HeroTool, Closing } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";

export function HomePage({ content, config }: NativeRouteProps) {
  const ui = uiStringsFor();
  const sections = content.sections;
  const flow = sections.filter((s) => s.id !== "closing");
  const closing = sections.find((s) => s.id === "closing");
  return (
    <SiteShell config={config}>
      <HeroTool id="tool" title={content.h1} intro={content.heroText} className="aid-hero">
        <AIDetectorTool ui={ui} />
      </HeroTool>
      {flow.map((section, index) => (
        <SectionView key={section.id} section={section} band={index % 2 === 1} />
      ))}
      <FaqBlock content={content} />
      {closing ? (
        <Closing
          id="closing-section"
          title={closing.title}
          line={closing.body}
          className="aid-closing"
          action={<a className="aid-btn aid-btn-primary aid-closing-link" href="#tool">Paste your text to detect AI</a>}
        />
      ) : null}
    </SiteShell>
  );
}

export default HomePage;
