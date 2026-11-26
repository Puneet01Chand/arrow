import { defaultBanner } from "./default-banner";
import { products } from "./products";
import type {
  LocalState,
  Coupon,
  OrderStatus,
} from "@/types/local-store";
export const sampleCoupons: Coupon[] = [
  {
    id: "rally10",
    code: "RALLY10",
    name: "Rally ready · sample promotion",
    kind: "percent",
    amount: 10,
    minimum: 1000,
    startsAt: "2026-01-01",
    endsAt: "2099-12-31",
    enabled: true,
  },
  {
    id: "club150",
    code: "CLUB150",
    name: "Club night · sample promotion",
    kind: "fixed",
    amount: 150,
    minimum: 2000,
    startsAt: "2026-01-01",
    endsAt: "2099-12-31",
    enabled: true,
  },
  {
    id: "expired",
    code: "EXPIRED",
    name: "Expired sample",
    kind: "percent",
    amount: 5,
    minimum: 0,
    startsAt: "2020-01-01",
    endsAt: "2020-12-31",
    enabled: true,
  },
];
export const orderStatuses: OrderStatus[] = [
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];
export const initialState: LocalState = {
  products,
  cart: [],
  coupons: sampleCoupons,
  couponCode: "",
  banner: defaultBanner,
  // A new store starts without orders; real ones arrive through checkout.
  orders: [],
};
export const adminNavigation = [
  "Dashboard",
  "Products",
  "Categories",
  "Orders",
  "Customers",
  "Coupons",
  "Banners",
  "Analytics",
  "Customer Care",
  "Settings",
];
export const reports = {
  "7": {
    label: "Last 7 days",
    visitors: 2418,
    revenue: 84520,
    orders: 64,
    bars: [7000, 14000, 9500, 16000, 10500, 17500, 10020],
  },
  "30": {
    label: "Last 30 days",
    visitors: 10842,
    revenue: 362400,
    orders: 287,
    bars: [38000, 51000, 47500, 61000, 53900, 62000, 49000],
  },
  "90": {
    label: "Last 90 days",
    visitors: 32710,
    revenue: 1098750,
    orders: 864,
    bars: [125000, 164000, 141000, 185000, 172500, 159750, 151500],
  },
} as const;
