import type { ManagedCategory, Product } from "./product";
export interface CartItem {
  slug: string;
  variantId: string;
  quantity: number;
}
export interface Coupon {
  id: string;
  code: string;
  name: string;
  kind: "percent" | "fixed";
  amount: number;
  minimum: number;
  startsAt: string;
  endsAt: string;
  enabled: boolean;
}
export interface Banner {
  image?: string;
  heading: string;
  description: string;
  cta: string;
  destination: string;
}
export type OrderStatus = "Processing" | "Shipped" | "Delivered" | "Cancelled";
export interface OrderLine {
  name: string;
  variant: string;
  quantity: number;
  unitPrice: number;
}
export interface OrderCustomer {
  uid: string;
  name: string;
  email: string;
}
export interface CheckoutDetails {
  firstName: string;
  lastName: string;
  phone: string;
  country: 'India';
  address: string;
  city: string;
  region: string;
  postalCode: string;
}
export interface OrderTracking {
  number: string;
  carrier: string;
  version: number;
  updatedAt: string;
  notification?: import("./order-notification").OrderNotification;
}
export interface DemoOrder {
  customerNotification?: import("./order-notification").OrderNotification;
  tracking?: OrderTracking;
  notification?: import("./order-notification").OrderNotification;
  payment?: import("./payment").OrderPayment;
  id: string;
  customer: string;
  customerAccount?: OrderCustomer;
  checkoutDetails?: CheckoutDetails;
  deliveryFee?: number;
  createdAt: string;
  status: OrderStatus;
  lines: OrderLine[];
  subtotal: number;
  discount: number;
  total: number;
  coupon?: string;
}
export interface LocalState {
  products: Product[];
  categories?: ManagedCategory[];
  cart: CartItem[];
  coupons: Coupon[];
  couponCode: string;
  banner: Banner;
  homeBanners?: import("./home-banner").HomeBanner[];
  orders: DemoOrder[];
}
