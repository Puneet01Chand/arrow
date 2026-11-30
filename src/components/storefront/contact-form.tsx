"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { brand } from "@/data/brand";

// No email service is connected, so the form prepares a draft for the
// customer's own email app. Nothing is stored on the site.
export function ContactForm() {
  const [draft, setDraft] = useState("");
  function prepareEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const body = `Name: ${data.get("firstName")} ${data.get("lastName")}\nEmail: ${data.get("email")}\nPhone: ${data.get("phone") || "Not provided"}\n\n${data.get("message")}`;
    setDraft(`mailto:${brand.supportEmail}?subject=${encodeURIComponent(String(data.get("subject") || "Website enquiry"))}&body=${encodeURIComponent(body)}`);
  }
  return (
    <form className="contact__form" onSubmit={prepareEmail} onChange={() => setDraft("")} aria-labelledby="contact-form-title">
      <h2 id="contact-form-title" className="page-h3">
        Send a message
      </h2>
      <div className="form-grid">
        <label className="cfield">
          <span>First name</span>
          <input name="firstName" autoComplete="given-name" required maxLength={80} />
        </label>
        <label className="cfield">
          <span>Last name</span>
          <input name="lastName" autoComplete="family-name" required maxLength={80} />
        </label>
        <label className="cfield">
          <span>Email</span>
          <input name="email" type="email" autoComplete="email" required maxLength={254} />
        </label>
        <label className="cfield">
          <span>Phone (optional)</span>
          <input name="phone" type="tel" autoComplete="tel" maxLength={30} />
        </label>
        <label className="cfield form-grid__full">
          <span>Subject</span>
          <select className="select" name="subject" defaultValue="Product enquiry">
            <option>Product enquiry</option>
            <option>Order support</option>
            <option>Bulk order for a club or academy</option>
            <option>Partnerships and wholesale</option>
            <option>Something else</option>
          </select>
        </label>
        <label className="cfield form-grid__full">
          <span>Message</span>
          <textarea name="message" required rows={6} maxLength={3000} placeholder="Tell us what you need" />
        </label>
      </div>
      <p className="co__muted">This opens a draft in your email app for you to send. Your message is not stored on this site.</p>
      <button className="btn btn--primary" type="submit">
        Write the email <span className="m-arrow" aria-hidden="true">→</span>
      </button>
      {draft && (
        <div className="contact__draft" role="status">
          <p>Your draft is ready.</p>
          <a className="btn btn--ghost btn--sm" href={draft}>
            Open it in your email app
          </a>
        </div>
      )}
    </form>
  );
}
