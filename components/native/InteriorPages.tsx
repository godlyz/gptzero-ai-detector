import type { ReactNode } from "react";
import type { NativeRouteProps } from "./registry";
import { ReadingPage } from "./ReadingPage";
import { uiStringsFor } from "@/lib/ui-strings";

export function GptzeroPage(props: NativeRouteProps) { return <ReadingPage {...props} />; }
export function ContactPage({ content, ...rest }: NativeRouteProps) {
  const ui = uiStringsFor();
  const topic = content.sections.find((s) => s.id === "what-to-write");
  return (
    <ReadingPage content={{ ...content, sections: content.sections.filter((s) => s.id !== "what-to-write") }} {...rest}>
      <section className="aid-contact" aria-labelledby="contact-form-title">
        <div className="aid-contact-form">
          <h2 id="contact-form-title">{ui.contactFormTitle}</h2>
          <form data-shipsite-contact noValidate>
            <div className="aid-field">
              <label htmlFor="contact-name">{ui.contactName}</label>
              <input id="contact-name" name="name" type="text" autoComplete="name" required />
            </div>
            <div className="aid-field">
              <label htmlFor="contact-email">{ui.contactEmail}</label>
              <input id="contact-email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="aid-field">
              <label htmlFor="contact-message">{ui.contactMessage}</label>
              <textarea id="contact-message" name="message" rows={7} required />
            </div>
            <button type="submit" className="aid-btn aid-btn-primary">{ui.contactSend}</button>
            <p data-shipsite-status role="status" aria-live="polite" />
          </form>
        </div>
        {topic ? (
          <div className="aid-contact-aside" id={topic.id}>
            <h2>{topic.title}</h2>
            <p>{topic.body}</p>
            <ul>{topic.items?.map((i) => <li key={i.title}><strong>{i.title}</strong>{i.body ? <> — {i.body}</> : null}</li>)}</ul>
          </div>
        ) : null}
      </section>
    </ReadingPage>
  );
}
export function PrivacyPage(props: NativeRouteProps) { return <ReadingPage {...props} />; }
export function TermsPage(props: NativeRouteProps) { return <ReadingPage {...props} />; }
export function CookiesPage(props: NativeRouteProps) { return <ReadingPage {...props} />; }
export function RefundPage(props: NativeRouteProps) { return <ReadingPage {...props} />; }
