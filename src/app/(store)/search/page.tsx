import { ShopPage } from "@/components/court/shop-page";
export const metadata = { title: "Search the shop" };
export default function SearchPage() {
  return (
    <main id="main-content">
      <ShopPage mode={{ kind: "search" }} />
    </main>
  );
}
