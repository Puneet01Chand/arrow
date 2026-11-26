// Root layout for the signed-in admin previews (/banner-preview, /product-preview).
import "../globals.css";
import { LocalStoreProvider, LocalNotice } from "@/components/local/local-store";
export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <LocalStoreProvider>
          <LocalNotice />
          {children}
        </LocalStoreProvider>
      </body>
    </html>
  );
}
