import { Container } from "@/components/shared/container";
import { CartView } from "@/components/storefront/cart-view";
export const metadata = { title: "Your shopping bag" };
export default function CartPage() {
  return (
    <main id="main-content">
      <Container className="cart-page">
        <CartView key="cart" />
      </Container>
    </main>
  );
}
