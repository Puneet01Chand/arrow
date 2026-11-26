"use client";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { brand } from "@/data/brand";
export function Newsletter() {
  const [message, setMessage] = useState("");
  return (
    <div className="newsletter">
      <p className="eyebrow">THE {brand.name.toUpperCase()} EDIT</p>
      <h2>Stay in the game.</h2>
      <p>Restocks, new speeds and fresh grips.</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setMessage(
            "Online signup is not available yet. Please contact us to stay in touch.",
          );
        }}
      >
        <label className="sr-only" htmlFor="newsletter-email">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          required
          placeholder="Your email address"
        />
        <button aria-label="Newsletter signup" type="submit">
          <ArrowRight size={22} />
        </button>
      </form>
      <small>Online signup is coming soon.</small>
      <p role="status">{message}</p>
    </div>
  );
}
