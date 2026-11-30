import { AccountPage } from "@/components/court/account-page";
export const metadata = { title: "My orders", robots: { index: false } };
export default function Page() {
  return (
    <main id="main-content">
      <AccountPage />
    </main>
  );
}
