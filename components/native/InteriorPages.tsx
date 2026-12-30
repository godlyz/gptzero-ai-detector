import ContactForm from "@/components/site/ContactForm";
import type { ReactNode } from "react";
import type { NativeRouteProps } from "./registry";
import { ReadingPage } from "./ReadingPage";
import { uiStringsFor } from "@/lib/ui-strings";

export function GptzeroPage(props: NativeRouteProps) {
  return (
    <ReadingPage {...props}>
      <div className="ss-container">
        <p className="aid-related">
          Curious what the score is actually measuring? Read <a className="aid-link" href="/how-it-works/">how AI detectors work</a> — the signals, the probability and a worked example you can rerun.
        </p>
      </div>
    </ReadingPage>
  );
}
export function HowItWorksPage(props: NativeRouteProps) {
  return (
    <ReadingPage
      {...props}
      actions={
        <div className="aid-page-ctas">
          {props.content.ctas.map((cta) => (
            <a key={cta.href} className={cta.primary ? "aid-btn aid-btn-primary" : "aid-btn aid-btn-quiet"} href={cta.href}>
              {cta.label}
            </a>
          ))}
        </div>
      }
    />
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
