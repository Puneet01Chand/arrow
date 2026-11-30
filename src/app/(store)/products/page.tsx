import { ShopPage } from "@/components/court/shop-page";
export const metadata = { title: "Shop shuttlecocks and grips" };
export default function ProductsPage() {
  return (
    <main id="main-content">
      <ShopPage mode={{ kind: "all" }} />
    </main>
  );
}
