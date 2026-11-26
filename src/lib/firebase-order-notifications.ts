import 'server-only';
import { after } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getWorkspace, transactWorkspace } from './firebase-workspace';
import { notificationEligible, orderNotifications } from './order-notifications';
import { resendOrderSender } from './resend-email';
import { customerReceiptMessage } from './customer-receipt-message';
import type { DemoOrder } from '../types/local-store';

export const notifyOrder = orderNotifications({read:getWorkspace,transact:transactWorkspace},resendOrderSender,{
  token:randomUUID,
  // Never log provider error objects, headers, recipient, or customer details.
  log:code=>console.error('[order-notification]',{code}),
});
export const notifyCustomerOrder=orderNotifications({read:getWorkspace,transact:transactWorkspace},resendOrderSender,{token:randomUUID,audience:'customer',message:customerReceiptMessage,log:code=>console.error('[customer-receipt]',{code})});
export function scheduleOrderNotification(order:DemoOrder) {
  if(!notificationEligible(order)||(order.notification?.status==='sent'&&order.customerNotification?.status==='sent'))return;
  try { after(async()=>{await Promise.allSettled([notifyOrder(order.id),notifyCustomerOrder(order.id)]);}); }
  catch { console.error('[order-notification]',{code:'scheduling_failed'}); }
}
