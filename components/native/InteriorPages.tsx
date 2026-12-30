import ContactForm from "@/components/site/ContactForm";
import type { ReactNode } from "react";
import type { NativeRouteProps } from "./registry";
import { ReadingPage } from "./ReadingPage";
import { uiStringsFor } from "@/lib/ui-strings";

export function GptzeroPage(props: NativeRouteProps) {
  return (
    <ReadingPage {...props} related={<p>Where do its scores come from? <a href="/how-it-works/">How do AI detectors work?</a> explains the method on real text.</p>} />
  );
}
export function HowItWorksPage(props: NativeRouteProps) {
  return (
    <ReadingPage {...props} related={<p>Seen a score you want to check yourself? Our <a href="/gptzero/">GPTZero guide</a> reads one against it, and the <a href="/#tool">free AI detector</a> runs the same text in your browser.</p>} />
  );
}
export function ContactPage({ content, ...rest }: NativeRouteProps) {
  const ui = uiStringsFor();
  const topic = content.sections.find((s) => s.id === "what-to-write");
  return (
    <ReadingPage content={{ ...content, sections: content.sections.filter((s) => s.id !== "what-to-write") }} {...rest}>
      <section className="aid-contact" aria-labelledby="contact-form-title">
        <div className="aid-contact-form">
          <h2 id="contact-form-title">{ui.contactFormTitle}</h2>
          <ContactForm
            label={ui.contactSend}
            pending={ui.contactPending}
            sent={ui.contactSent}
            failed={ui.contactFailed}
          >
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
          </ContactForm>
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
