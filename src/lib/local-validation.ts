import { validOrderPayment } from './order-payment';
import { isLocalImage } from "./image-hosts";
import { checkoutDetailsError } from './checkout-details';
import type { Product } from "../types/product";
import type { Coupon, DemoOrder, LocalState } from "../types/local-store";
import { internalDestination } from "./local-commerce";
const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown, max = 500): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const money = (value: unknown, max = 10000000): value is number =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= max &&
  Math.abs(value * 100 - Math.round(value * 100)) < 0.00001;
const date = (value: unknown): value is string =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value;
export function validImageReference(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (isLocalImage(value)) return true;
  if (/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) return value.length <= 300000;
  if (value.length > 2000) return false;
  try { const url = new URL(value); return url.protocol === "https:" && !!url.hostname && !url.username && !url.password; } catch { return false; }
}
function validProductInformation(value: unknown): boolean {
  if (!record(value) || value.version !== 1) return false;
  // Realtime Database omits empty arrays. The version marker preserves intentionally empty sections.
  const features = value.features ?? [], specifications = value.specifications ?? [];
  return Array.isArray(features) && features.length <= 20 && features.every(item=>text(item,300)) && Array.isArray(specifications) && specifications.length <= 30 && specifications.every(item=>Array.isArray(item)&&item.length===2&&text(item[0],100)&&text(item[1],500)) && new Set(specifications.map(item=>item[0].trim().toLowerCase())).size===specifications.length;
}
export function validProduct(value: unknown): value is Product {
  if (!record(value)) return false;
  return (
    text(value.slug, 80) &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.slug) &&
    text(value.name, 180) &&
    text(value.description, 2000) &&
    typeof value.category === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.category) && value.category.length <= 80 &&
    money(value.price) &&
    (value.compareAtPrice === undefined ||
      (money(value.compareAtPrice) && value.compareAtPrice > value.price)) &&
    validImageReference(value.image) &&
    (value.images === undefined || (Array.isArray(value.images) && value.images.length <= 7 && value.images.every(validImageReference) && new Set(value.images).size === value.images.length)) &&
    (value.tag === undefined || (typeof value.tag === "string" && value.tag.length <= 40)) &&
    (value.information === undefined || validProductInformation(value.information)) &&
    ["active", "archived"].includes(String(value.status)) &&
    typeof value.featured === "boolean" &&
    typeof value.popular === "boolean" &&
    (value.sample === undefined || typeof value.sample === "boolean") &&
    (value.sourceUrl === undefined || text(value.sourceUrl, 1000)) &&
    text(value.addedAt, 40) &&
    Number.isFinite(Date.parse(value.addedAt)) &&
    (value.hasVariants === undefined || typeof value.hasVariants === "boolean") &&
    Array.isArray(value.variants) &&
    value.variants.length > 0 &&
    value.variants.length <= 20 &&
    value.variants.every(
      (variant) =>
        record(variant) &&
        text(variant.id, 80) &&
        text(variant.label, 100) &&
        (variant.color === undefined || (typeof variant.color === "string" && /^#[0-9a-fA-F]{6}$/.test(variant.color))) &&
        (variant.image === undefined || validImageReference(variant.image)),
    ) &&
    (value.hasVariants !== false || value.variants.length === 1) &&
    new Set(value.variants.map((variant) => variant.id)).size ===
      value.variants.length
  );
}
export function validCoupon(value: unknown): value is Coupon {
  if (!record(value)) return false;
  return (
    text(value.id, 80) &&
    text(value.code, 30) &&
    /^[A-Z0-9-]+$/.test(value.code) &&
    text(value.name, 150) &&
    ["percent", "fixed"].includes(String(value.kind)) &&
    money(value.amount) &&
    value.amount > 0 &&
    (value.kind !== "percent" || value.amount <= 100) &&
    money(value.minimum) &&
    date(value.startsAt) &&
    date(value.endsAt) &&
    value.endsAt >= value.startsAt &&
    typeof value.enabled === "boolean"
  );
}
export function validOrder(value: unknown): value is DemoOrder {
  return (
    record(value) &&
    text(value.id, 100) &&
    text(value.customer, 150) &&
    (value.tracking === undefined || (record(value.tracking) && text(value.tracking.number,100) && typeof value.tracking.carrier === "string" && value.tracking.carrier.length <= 100 && Number.isSafeInteger(value.tracking.version) && Number(value.tracking.version)>0 && typeof value.tracking.updatedAt === "string" && Number.isFinite(Date.parse(value.tracking.updatedAt)))) &&
    (value.payment === undefined || validOrderPayment(value.payment) && value.payment.amount === Math.round(Number(value.total)*100)) &&
    (value.customerAccount === undefined || (record(value.customerAccount) &&
      text(value.customerAccount.uid, 128) && text(value.customerAccount.name, 150) &&
      text(value.customerAccount.email, 320))) &&
    (value.checkoutDetails === undefined || !checkoutDetailsError(value.checkoutDetails)) &&
    (value.deliveryFee === undefined || money(value.deliveryFee)) &&
    text(value.createdAt, 40) &&
    Number.isFinite(Date.parse(value.createdAt)) &&
    ["Processing", "Shipped", "Delivered", "Cancelled"].includes(
      String(value.status),
    ) &&
    money(value.subtotal, 200000000000) &&
    money(value.discount, 200000000000) &&
    money(value.total, 200000000000) &&
    (value.coupon === undefined || text(value.coupon, 30)) &&
    value.discount <= value.subtotal &&
    Math.abs(value.total - (value.subtotal - value.discount + (typeof value.deliveryFee === "number" ? value.deliveryFee : 0))) < 0.01 &&
    Array.isArray(value.lines) &&
    value.lines.length > 0 &&
    value.lines.length <= 200 &&
    value.lines.every(
      (line) =>
        record(line) &&
        text(line.name, 180) &&
        text(line.variant, 100) &&
        typeof line.quantity === "number" &&
        Number.isInteger(line.quantity) &&
        line.quantity >= 1 &&
        line.quantity <= 99 &&
        money(line.unitPrice),
    ) &&
    Math.abs(
      value.subtotal -
        value.lines.reduce(
          (total, line) => total + line.unitPrice * line.quantity,
          0,
        ),
    ) < 0.01
  );
}
// Storage is untrusted input: reject malformed or oversized snapshots instead of casting JSON.
export function parseSnapshot(raw: string): LocalState | null {
  if (raw.length > 2000000) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!record(parsed) || parsed.version !== 2 || !record(parsed.state))
      return null;
    const state = parsed.state;
    if (
      !Array.isArray(state.products) ||
      state.products.length > 200 ||
      !state.products.every(validProduct) ||
      new Set(state.products.map((product) => product.slug)).size !==
        state.products.length
    )
      return null;
    if (
      !Array.isArray(state.coupons) ||
      state.coupons.length > 100 ||
      !state.coupons.every(validCoupon) ||
      new Set(state.coupons.map((coupon) => coupon.id)).size !==
        state.coupons.length ||
      new Set(state.coupons.map((coupon) => coupon.code)).size !==
        state.coupons.length
    )
      return null;
    if (
      !Array.isArray(state.cart) ||
      state.cart.length > 200 ||
      !state.cart.every(
        (item) =>
          record(item) &&
          text(item.slug, 80) &&
          text(item.variantId, 80) &&
          typeof item.quantity === "number" &&
          Number.isInteger(item.quantity) &&
          item.quantity >= 1 &&
          item.quantity <= 99,
      )
    )
      return null;
    if (
      new Set(state.cart.map((item) => `${item.slug}:${item.variantId}`))
        .size !== state.cart.length
    )
      return null;
    if (
      !Array.isArray(state.orders) ||
      state.orders.length > 500 ||
      !state.orders.every(validOrder) ||
      new Set(state.orders.map((order) => order.id)).size !==
        state.orders.length
    )
      return null;
    if (
      typeof state.couponCode !== "string" ||
      state.couponCode.length > 30 ||
      !record(state.banner) ||
      !text(state.banner.heading, 150) ||
      !text(state.banner.description, 500) ||
      !text(state.banner.cta, 60) ||
      (state.banner.image !== undefined && !validImageReference(state.banner.image)) ||
      typeof state.banner.destination !== "string" ||
      !internalDestination(state.banner.destination, state.products)
    )
      return null;
    return {
      products: state.products,
      cart: state.cart,
      coupons: state.coupons,
      orders: state.orders,
      couponCode: state.couponCode,
      banner: {
        heading: state.banner.heading,
        description: state.banner.description,
        cta: state.banner.cta,
        destination: state.banner.destination,
        ...(state.banner.image ? { image: state.banner.image as string } : {}),
      },
    };
  } catch {
    return null;
  }
}
