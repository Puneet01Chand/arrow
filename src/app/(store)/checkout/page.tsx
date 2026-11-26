import { Container } from "@/components/shared/container";
import { CheckoutView } from "@/components/storefront/checkout-view";
export const metadata = { title: "Checkout" };
export default function CheckoutPage() {
  return (
    <main id="main-content">
      <Container className="cart-page">
        <CheckoutView/>
      </Container>
    </main>
  );
}
