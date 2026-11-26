import { categories } from "../data/categories";
import type { Product } from "../types/product";
import type { CartItem, Coupon, LocalState } from "../types/local-store";
export function isSale(product: Product) {
  return (
    typeof product.compareAtPrice === "number" &&
    product.compareAtPrice > product.price
  );
}
export function cartSubtotal(cart: CartItem[], products: Product[]) {
  return (
    Math.round(
      cart.reduce(
        (total, item) =>
          total +
          (products.find((product) => product.slug === item.slug)?.price ?? 0) *
            item.quantity,
        0,
      ) * 100,
    ) / 100
  );
}
export function couponResult(
  coupon: Coupon | undefined,
  subtotal: number,
  today: string,
) {
  if (!coupon)
    return {
      discount: 0,
      error: "Coupon not found. Check the code and try again.",
    };
  if (!coupon.enabled)
    return { discount: 0, error: "This coupon is disabled." };
  if (today < coupon.startsAt)
    return { discount: 0, error: "This coupon is not active yet." };
  if (today > coupon.endsAt)
    return { discount: 0, error: "This coupon has expired." };
  if (subtotal < coupon.minimum)
    return {
      discount: 0,
      error: `This coupon needs a minimum subtotal of ₹${coupon.minimum.toLocaleString("en-IN")}.`,
    };
  return {
    discount:
      Math.round(
        Math.min(
          subtotal,
          coupon.kind === "percent"
            ? (subtotal * coupon.amount) / 100
            : coupon.amount,
        ) * 100,
      ) / 100,
    error: "",
  };
}
export function cartError(item: CartItem, products: Product[]) {
  const product = products.find((product) => product.slug === item.slug);
  if (!product || product.status !== "active")
    return "This product is no longer available in the catalogue. Remove it from your bag.";
  const variant = product.variants.find(
    (variant) => variant.id === item.variantId,
  );
  if (!variant) return "Choose an available variant on the product page.";
  if (
    !Number.isInteger(item.quantity) ||
    item.quantity < 1 ||
    item.quantity > 99
  )
    return "Quantity must be a whole number from 1 to 99.";
  return "";
}
export function orderTotals(state: LocalState, today: string) {
  const subtotal = cartSubtotal(state.cart, state.products);
  const result = state.couponCode
    ? couponResult(
        state.coupons.find((coupon) => coupon.code === state.couponCode),
        subtotal,
        today,
      )
    : { discount: 0, error: "" };
  return {
    subtotal,
    discount: result.discount,
    total: Math.round((subtotal - result.discount) * 100) / 100,
    couponError: result.error,
  };
}
export function internalDestination(value: string, products: Product[]) {
  return [
    "/",
    "/products",
    "/cart",
    "/checkout",
    "/search",
    ...categories.map((category) => `/categories/${category.id}`),
    ...products.map((product) => `/products/${product.slug}`),
  ].includes(value);
}
