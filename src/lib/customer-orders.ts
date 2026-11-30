import type { CheckoutDetails, DemoOrder, OrderLine, OrderStatus } from '../types/local-store';
import type { CartItem } from '../types/local-store';
import { paymentLabel } from './order-payment';

// What a signed-in customer may see of their own orders on /account. Orders are
// matched on the Google account uid stamped on them at checkout, never on an
// email or name from the request. Payment internals (gateway ids, fingerprints,
// request ids, reservation times), notification logs and other customers'
// records never leave the server.

export type TimelineStep = { key: 'placed' | 'paid' | 'shipped' | 'delivered' | 'cancelled'; label: string; at?: string; done: boolean };

export interface CustomerOrder {
  id: string;
  createdAt: string;
  status: OrderStatus;
  payment: 'Paid' | 'Awaiting confirmation' | 'Needs review';
  lines: (OrderLine & Partial<Pick<CartItem, 'slug' | 'variantId'>>)[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  coupon?: string;
  delivery?: CheckoutDetails;
  tracking?: { number: string; carrier: string };
  timeline: TimelineStep[];
  receipt: boolean;
}

/** Orders a customer placed and Razorpay took (or is still confirming) payment for. */
export function visibleToCustomer(order: DemoOrder, uid: string) {
  const status = order.payment?.status;
  return !!uid && order.customerAccount?.uid === uid && (status === 'captured' || status === 'authorized');
}

/** A receipt is only offered once payment is captured and the order is settled. */
export const hasReceipt = (order: DemoOrder) =>
  order.payment?.status === 'captured' && order.payment.cartFinalized === true && !order.payment.issue;

export function orderTimeline(order: DemoOrder): TimelineStep[] {
  const paid = order.payment?.status === 'captured';
  const placed: TimelineStep = { key: 'placed', label: 'Order placed', at: order.createdAt, done: true };
  const payment: TimelineStep = { key: 'paid', label: paid ? 'Payment confirmed' : 'Confirming payment', at: paid ? order.payment?.capturedAt : undefined, done: paid };
  if (order.status === 'Cancelled') return [placed, payment, { key: 'cancelled', label: 'Cancelled', done: true }];
  const shipped = order.status === 'Shipped' || order.status === 'Delivered';
  return [
    placed,
    payment,
    { key: 'shipped', label: 'Dispatched', at: shipped ? order.tracking?.updatedAt : undefined, done: shipped },
    { key: 'delivered', label: 'Delivered', done: order.status === 'Delivered' },
  ];
}

export function customerOrder(order: DemoOrder): CustomerOrder {
  const items = order.payment?.items ?? [];
  const label = paymentLabel(order);
  return {
    id: order.id,
    createdAt: order.createdAt,
    status: order.status,
    payment: order.payment?.issue ? 'Needs review' : label === 'Paid' ? 'Paid' : 'Awaiting confirmation',
    // The payment snapshot lists the items in the same order as the lines.
    lines: order.lines.map((line, index) => ({
      name: line.name,
      variant: line.variant,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      ...(items[index] ? { slug: items[index].slug, variantId: items[index].variantId } : {}),
    })),
    subtotal: order.subtotal,
    discount: order.discount,
    deliveryFee: order.deliveryFee ?? 0,
    total: order.total,
    ...(order.coupon ? { coupon: order.coupon } : {}),
    ...(order.checkoutDetails ? { delivery: order.checkoutDetails } : {}),
    ...(order.tracking?.number ? { tracking: { number: order.tracking.number, carrier: order.tracking.carrier } } : {}),
    timeline: orderTimeline(order),
    receipt: hasReceipt(order),
  };
}

/** The signed-in customer's orders, newest first. */
export function customerOrders(orders: DemoOrder[], uid: string): CustomerOrder[] {
  return orders
    .filter((order) => visibleToCustomer(order, uid))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .map(customerOrder);
}

/** One of the customer's own orders by id, or undefined for anyone else's. */
export function ownOrder(orders: DemoOrder[], uid: string, id: string) {
  return orders.find((order) => order.id === id && visibleToCustomer(order, uid));
}
