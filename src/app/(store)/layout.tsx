// Root layout for the storefront. The store, the admin and the admin previews
// each have their own root layout, so the Night Court storefront styles never
// load on admin pages (and moving between them is a full page load).
import "../globals.css";
import "./storefront-theme.css";
import "@/frontend/styles/globals.css";
import "./night-court.css";
import type { Metadata, Viewport } from "next";
import Image from "next/image";
import { brand } from "@/data/brand";
import { LocalStoreProvider, LocalNotice } from "@/components/local/local-store";
import { CartFeedbackProvider } from "@/components/storefront/cart-feedback";
import { PageMotion } from "@/components/storefront/page-motion";
import { CartProvider, FlyLayer } from "@/frontend/lib/cart.jsx";
import Nav from "@/frontend/ui/Nav.jsx";
import Footer from "@/frontend/sections/Footer.jsx";
import CartDrawer from "@/frontend/ui/CartDrawer.jsx";
import StoreScope from "@/frontend/ui/StoreScope.jsx";

export const metadata: Metadata = {
  title: {
    default: `${brand.name} | Feather shuttlecocks for club and tournament play`,
    template: `%s | ${brand.name}`,
  },
  description: brand.description,
  openGraph: {
    title: `${brand.name} | Feather shuttlecocks for club and tournament play`,
    description: "Feather and nylon shuttlecocks by the tube, with a speed guide for your hall.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#070908",
  colorScheme: "dark",
};

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-type="product" data-scroll-behavior="smooth">
      <body className="sf">
        <a className="skip" href="#main-content">
          Skip to content
        </a>
        <LocalStoreProvider>
          <CartProvider>
            <CartFeedbackProvider>
              <LocalNotice />
              <Nav />
              <StoreScope>
                <PageMotion>{children}</PageMotion>
              </StoreScope>
              <Footer />
              <CartDrawer />
              <FlyLayer />
              {brand.whatsapp && (
                <a
                  className="whatsapp-contact"
                  href={`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent(brand.whatsappMessage)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Chat with ${brand.name} on WhatsApp`}
                  title="WhatsApp us"
                >
                  <Image src="/images/whatsapp-contact.png" alt="" width={56} height={56} unoptimized />
                </a>
              )}
            </CartFeedbackProvider>
          </CartProvider>
        </LocalStoreProvider>
      </body>
    </html>
  );
}
