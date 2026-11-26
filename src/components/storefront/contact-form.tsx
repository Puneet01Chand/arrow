"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { brand } from "@/data/brand";

export function ContactForm() {
  const [draft, setDraft] = useState("");
  function prepareEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const body = `Name: ${data.get("firstName")} ${data.get("lastName")}\nEmail: ${data.get("email")}\nPhone: ${data.get("phone") || "Not provided"}\n\n${data.get("message")}`;
    setDraft(`mailto:${brand.supportEmail}?subject=${encodeURIComponent(String(data.get("subject") || "Website enquiry"))}&body=${encodeURIComponent(body)}`);
  }
  return (
    <form className="contact-form" onSubmit={prepareEmail} onChange={() => setDraft("")}>
      <p className="eyebrow">SEND AN ENQUIRY</p>
      <h2>How can we help?</h2>
      <p className="contact-form-intro">Questions about shuttle speeds, pack sizes, your order or a bulk price for your club? Start here.</p>
      <div className="contact-field-grid">
        <label>First name <span aria-hidden="true">*</span><input name="firstName" autoComplete="given-name" required maxLength={80} /></label>
        <label>Last name <span aria-hidden="true">*</span><input name="lastName" autoComplete="family-name" required maxLength={80} /></label>
        <label>Email <span aria-hidden="true">*</span><input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
        <label>Phone <span className="optional">(optional)</span><input name="phone" type="tel" autoComplete="tel" maxLength={30} /></label>
      </div>
      <label>Subject<select name="subject" defaultValue="Product enquiry"><option>Product enquiry</option><option>Order support</option><option>Bulk order for a club or academy</option><option>Partnerships & wholesale</option><option>Something else</option></select></label>
      <label>Message <span aria-hidden="true">*</span><textarea name="message" required rows={5} maxLength={3000} placeholder="Tell us a little about what you need…" /></label>
      <p className="contact-form-note">This form prepares an email draft. You send it from your email app. Your message is not stored on this site.</p>
      <button className="button button-dark" type="submit">Prepare email draft <span aria-hidden="true">↗</span></button>
      {draft && <div className="contact-draft" role="status"><p>Your draft is ready. Open your email app to review and send it.</p><a className="text-link" href={draft}>Open email draft ↗</a></div>}
    </form>
  );
}
