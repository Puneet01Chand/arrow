import type { DemoOrder } from '../types/local-store';
export function canFulfil(order:DemoOrder) {
  return order.status!=='Cancelled'&&order.payment?.status==='captured'&&order.payment.cartFinalized&&!order.payment.issue;
}
export function fulfilmentLabel(order:DemoOrder) {
  return order.status==='Delivered'?'Fulfilled':'Unfulfilled';
}
