"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";

type Props = { children: ReactNode; label: string; pending: string; sent: string; failed: string };

export default function ContactForm({ children, label, pending, sent, failed }: Props) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
    if (new URLSearchParams(window.location.search).get("sent") === "1") {
      setStatus(sent);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [sent]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    // Before hydration the form posts natively (method/action) and the Worker redirects back.
    e.preventDefault();
    const form = e.currentTarget;
    if (busy) return;
    setBusy(true);
    setStatus(pending);
    try {
      const body = new URLSearchParams();
      new FormData(form).forEach((v, k) => body.append(k, String(v)));
      body.set("page", window.location.pathname);
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
      if (res.ok && data.ok) {
        setStatus(sent);
        form.reset();
      } else {
        setStatus(failed);
      }
    } catch {
      setStatus(failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      data-shipsite-contact
      data-hydrated={hydrated ? "true" : "false"}
      method="post"
      action="/api/_site/contact"
      noValidate
      onSubmit={onSubmit}
    >
      {children}
      <button type="submit" className="aid-btn aid-btn-primary" aria-busy={busy}>
        {label}
      </button>
      <p data-shipsite-status role="status" aria-live="polite">
        {status}
      </p>
    </form>
  );
}
