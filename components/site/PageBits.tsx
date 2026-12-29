import type { ReactNode } from "react";
import { Cards, Faq, Points, Section, inline } from "@/components/Layout";
import type { PageContent, PageSection } from "@/lib/content";

export const prose = (text: string) => text.split(/\n{2,}/).filter((t) => t.trim()).map((t, i) => <p key={i}>{inline(t)}</p>);

/** One content section, composed by what its copy holds: steps, points, cards, a table, a picture. */
export function SectionView({ section, band, className, lead, aside }: { section: PageSection; band?: boolean; className?: string; lead?: ReactNode; aside?: ReactNode }) {
  const items = section.items ?? [];
  const steps = section.steps ?? [];
  const table = section.table;
  const asideNode = aside ?? (section.image ? <figure className="aid-figure"><img src={section.image.src} alt={section.image.alt} loading="lazy" />{section.image.caption ? <figcaption>{inline(section.image.caption)}</figcaption> : null}</figure> : undefined);
  const body = <>{prose(section.body)}</>;
  return (
    <Section id={section.id} title={section.title} band={band} className={className}
      lead={steps.length || table ? undefined : undefined}>
      {steps.length ? (
        <div className="aid-split">
          <div className="aid-split-main"><Points items={steps.map((s) => ({ title: s.title, text: s.body }))} ordered />{body}</div>
          {asideNode ? <div className="aid-split-aside">{asideNode}</div> : null}
        </div>
      ) : table ? (
        <>{body}<div className="ss-scroll"><TableView table={table} /></div></>
      ) : items.length ? (
        <div className={asideNode ? "aid-split" : undefined}>
          <div className={asideNode ? "aid-split-main" : undefined}>
            {asideNode ? null : body}
            {items.length <= 3 ? <Cards>{items.map((item, i) => <article className="aid-card" key={i}><h3>{inline(item.title)}</h3><p>{inline(item.body)}</p></article>)}</Cards> : <Points items={items.map((item) => ({ title: item.title, text: item.body }))} />}
          </div>
          {asideNode ? <div className="aid-split-aside">{asideNode ? <>{body}{asideNode}</> : null}</div> : null}
        </div>
      ) : (
        <div className={asideNode ? "aid-split" : undefined}>
          <div className="aid-prose">{body}</div>
          {asideNode ? <div className="aid-split-aside">{asideNode}</div> : null}
        </div>
      )}
    </Section>
  );
}

export function TableView({ table }: { table: NonNullable<PageSection["table"]> }) {
  return (
    <table className="aid-table">
      {table.caption ? <caption>{inline(table.caption)}</caption> : null}
      <thead><tr>{table.columns.map((c, i) => <th key={i} scope="col">{inline(c)}</th>)}</tr></thead>
      <tbody>{table.rows.map((row, r) => <tr key={r}>{row.cells.map((cell, i) => i === 0 ? <th scope="row" key={i}>{inline(cell)}</th> : <td key={i}>{inline(cell)}</td>)}</tr>)}</tbody>
    </table>
  );
}

export function FaqBlock({ content }: { content: PageContent }) {
  const faq = content.faq ?? [];
  if (!faq.length) return null;
  return <Section id="faq" title="Questions and answers"><Faq items={faq.map((f) => ({ question: f.question, answer: f.answer }))} /></Section>;
}
