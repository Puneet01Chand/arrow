import type { DemoOrder } from '../types/local-store';
import type { OrderPayment } from '../types/payment';
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const id=(v:unknown,prefix:string)=>typeof v==='string'&&new RegExp(`^${prefix}_[A-Za-z0-9]{1,80}$`).test(v);
export function validOrderPayment(v:unknown):v is OrderPayment {
  if(object(v)&&v.cartFinalized===undefined&&typeof v.stockDeducted==='boolean')v={...v,cartFinalized:v.stockDeducted};
  if(!object(v))return false;
  return v.provider==='razorpay'&&v.mode==='test'&&['pending','failed','authorized','captured','cancelled'].includes(String(v.status))&&Number.isSafeInteger(v.amount)&&Number(v.amount)>=100&&v.currency==='INR'&&typeof v.requestId==='string'&&/^[a-zA-Z0-9-]{8,80}$/.test(v.requestId)&&typeof v.fingerprint==='string'&&/^[a-f0-9]{64}$/.test(v.fingerprint)&&['creating','ready','unknown'].includes(String(v.creation))&&(v.razorpayOrderId===undefined||id(v.razorpayOrderId,'order'))&&(v.razorpayPaymentId===undefined||id(v.razorpayPaymentId,'pay'))&&typeof v.updatedAt==='string'&&Number.isFinite(Date.parse(v.updatedAt))&&typeof v.reservedUntil==='number'&&Number.isFinite(v.reservedUntil)&&typeof v.cartFinalized==='boolean'&&(v.capturedAt===undefined||typeof v.capturedAt==='string'&&Number.isFinite(Date.parse(v.capturedAt)))&&(v.issue===undefined||['stock_unavailable','duplicate_payment'].includes(String(v.issue)))&&(v.events===undefined||Array.isArray(v.events)&&v.events.length<=100&&v.events.every(e=>typeof e==='string'&&e.length<=128))&&Array.isArray(v.items)&&v.items.length>0&&v.items.length<=200&&v.items.every(i=>object(i)&&typeof i.slug==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(i.slug)&&typeof i.variantId==='string'&&i.variantId.length>0&&i.variantId.length<=80&&Number.isInteger(i.quantity)&&Number(i.quantity)>=1&&Number(i.quantity)<=99)&&(v.status!=='captured'||!!v.razorpayOrderId&&!!v.razorpayPaymentId&&!!v.capturedAt)&&(v.cartFinalized!==true||v.status==='captured');
}
export function paymentLabel(order:DemoOrder) {
  const status=order.payment?.status;
  return status==='captured'?'Paid':status?`${status[0].toUpperCase()}${status.slice(1)}`:'Unpaid / legacy';
}
// Sandbox transactions never contribute to genuine business revenue.
export function paidRevenue(orders:DemoOrder[]) {
  return orders.filter(o=>o.payment?.status==='captured'&&o.payment.mode!=='test').reduce((sum,o)=>sum+o.total,0);
}

// Preserve receipts created before inventory tracking was removed.
export function migrateOrderPayment(value:unknown):unknown {
  if(!object(value)||!object(value.payment)||value.payment.cartFinalized!==undefined||typeof value.payment.stockDeducted!=='boolean')return value;
  const {stockDeducted,...payment}=value.payment;
  return {...value,payment:{...payment,cartFinalized:stockDeducted}};
}
