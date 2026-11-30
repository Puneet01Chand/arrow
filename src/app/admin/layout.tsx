// Root layout for the admin (it has its own <html>; see src/app/(store)/layout.tsx).
import "../globals.css";
import "./fonts.css";
import "./admin.css";
import type { Metadata } from "next";
import { PageMotion } from "@/components/shared/page-motion";
import { LocalStoreProvider, LocalNotice } from "@/components/local/local-store";
import { brand } from "@/data/brand";
export const metadata: Metadata = { title: `${brand.name} Admin`, robots: { index: false, follow: false } };
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <LocalStoreProvider>
          <LocalNotice />
          <div className="admin-ui"><PageMotion>{children}</PageMotion></div>
        </LocalStoreProvider>
      </body>
    </html>
  );
}
