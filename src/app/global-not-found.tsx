// 404 for URLs that match no route. The app has several root layouts, so this
// page brings its own <html> and styles.
import "@/frontend/styles/globals.css";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found | Arrow" };

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body>
        <main className="wrap not-found">
          <p className="eyebrow">404 · OUT OF COURT</p>
          <h1 className="h2">This page is not on the court.</h1>
          <p className="lede">The link may be old, or the page has moved.</p>
          <p className="not-found__actions">
            <Link className="btn btn--primary" href="/">Back to Arrow</Link>
            <Link className="btn btn--ghost" href="/products">Shop all products</Link>
          </p>
        </main>
      </body>
    </html>
  );
}
