// 404 for URLs that match no route. The app has several root layouts, so this
// page brings its own <html> and the Night Court styles.
import "@/frontend/styles/globals.css";
import "./(store)/court.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found | Aerovate", robots: { index: false } };
export const viewport: Viewport = { themeColor: "#070908", colorScheme: "dark" };

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body>
        <main className="court lost">
          <div className="lost__ground" aria-hidden="true">
            <svg className="lost__court" viewBox="0 0 610 1340" fill="none" stroke="currentColor" strokeWidth="4">
              <rect x="2" y="2" width="606" height="1336" />
              <path d="M48 2v1336M562 2v1336M2 670h606M2 472h606M2 868h606M305 2v470M305 868v470M2 78h606M2 1262h606" />
            </svg>
          </div>
          <div className="wrap lost__inner" data-enter>
            <Link className="lost__brand" href="/" aria-label="Aerovate, home">
              <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
                <path d="M6 4h20l-6.2 15.5h-7.6z" fill="currentColor" />
                <path d="M9.4 9.2h13.2M11 13.6h10" stroke="#070908" strokeWidth="1.4" />
                <circle cx="16" cy="24.4" r="4.6" fill="#D9FF3F" />
              </svg>
              AEROVATE
            </Link>
            <p className="eyebrow">404 · OUT</p>
            <h1 className="lost__title">That one landed outside the lines.</h1>
            <p className="lost__lede">The link may be old, or the page has moved. Everything in the shop is one tap away.</p>
            <p className="lost__actions">
              <Link className="btn btn--primary" href="/products">
                Shop all products
              </Link>
              <Link className="btn btn--ghost" href="/">
                Back to Aerovate
              </Link>
            </p>
          </div>
        </main>
      </body>
    </html>
  );
}
