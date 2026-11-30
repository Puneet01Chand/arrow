import { createHash } from 'node:crypto';
import type { DemoOrder } from '../types/local-store';
import type { OrderNotification } from '../types/order-notification';
import type { PaymentStore } from './razorpay-service';
import { orderEmail } from './order-email-template';
import { adminOrderPath } from './admin-order-link';

export function notificationEligible(order: DemoOrder) {
  return order.payment?.provider === 'razorpay' && order.payment.status === 'captured' && order.payment.cartFinalized && !order.payment.issue && !!order.customerAccount?.email;
}
export class NotificationFailure extends Error {
  constructor(public code: string, public definitelyRejected = false) { super(code); }
}
export type NotificationMessage = ReturnType<typeof orderEmail> & {attachments?:{filename:string;content:string;contentType:string}[]};
export interface NotificationSender {
  provider?: 'resend'|'gmail';
  idempotent?: boolean;
  envelope: (recipient?:string) => {from:string;to:string;siteUrl?:string};
  send: (message: NotificationMessage & {from:string;to:string}, key:string) => Promise<string>;
}
export type NotificationResult = {status:'sent'|'pending'|'failed'|'skipped'|'review';code?:string};
type Claim = NotificationResult | {status:'claimed';order:DemoOrder;notification:OrderNotification;hadUncertainAttempt:boolean};
// Firebase CAS owns the lease; provider idempotency covers timeouts/crashes between
// acceptance and the sent marker. Never blindly retry ambiguous sends after 23h.
export function orderNotifications(store: PaymentStore, sender: NotificationSender, options: {now?:()=>number;token:()=>string;log?:(code:string)=>void;audience?:'customer';message?:(order:DemoOrder)=>Promise<NotificationMessage>}) {
  const now = options.now ?? Date.now;
  const provider=sender.provider??'resend';
  const field=options.audience==='customer'?'customerNotification':'notification';
  const eligible=(order:DemoOrder)=>notificationEligible(order)&&(field!=='customerNotification'||order.status!=='Cancelled');
  return async function notify(id:string):Promise<NotificationResult> {
    try {
      const token = options.token(), time = now();
      const claimed = await store.transact<Claim>(data=>{
        const order = data.orders.find(order=>order.id===id);
        if (!order || !eligible(order)) return {data,result:{status:'skipped' as const}};
        const previous = order[field] ?? {status:'pending' as const,attempts:0};
        if (previous.status==='sent') return {data,result:{status:'sent' as const}};
        if ((previous.leaseUntil??0)>time || (previous.nextAttemptAt??0)>time) return {data,result:{status:'pending' as const}};
        if(previous.firstAttemptAt!==undefined&&(previous.provider??'resend')!==provider)return {data,result:{status:'review' as const,code:'provider_changed'}};
        if(sender.idempotent===false&&previous.sendStartedAt)return {data,result:{status:'review' as const,code:'gmail_delivery_uncertain'}};
        if(previous.errorCode==='receipt_changed')return {data,result:{status:'review' as const,code:'receipt_changed'}};
        if (previous.firstAttemptAt!==undefined && time-previous.firstAttemptAt>=23*60*60*1000) {
          const notification:OrderNotification={...previous,status:'failed',errorCode:'delivery_uncertain'};
          return {data:{...data,orders:data.orders.map(value=>value.id===id?{...value,[field]:notification}:value)},result:{status:'review' as const,code:'delivery_uncertain'}};
        }
        let envelope: {from:string;to:string;siteUrl?:string};
        try { envelope=previous.envelope??sender.envelope(field==='customerNotification'?order.customerAccount!.email:undefined); }
        catch(error) { const code=error instanceof NotificationFailure?error.code:'configuration';const notification:OrderNotification={...previous,status:'failed',attempts:previous.attempts+1,errorCode:code,nextAttemptAt:time+60_000};return {data:{...data,orders:data.orders.map(value=>value.id===id?{...value,[field]:notification}:value)},result:{status:'failed' as const,code}}; }
        const receipt=field==='customerNotification'?(previous.receipt??{id:order.id,customer:order.customer,customerAccount:order.customerAccount,checkoutDetails:order.checkoutDetails,createdAt:order.createdAt,status:order.status,lines:order.lines,subtotal:order.subtotal,discount:order.discount,total:order.total,deliveryFee:order.deliveryFee,coupon:order.coupon,payment:order.payment}):undefined;
        const notification:OrderNotification={...previous,...(receipt?{receipt}:{}),provider,status:'pending',attempts:previous.attempts+1,templateVersion:previous.templateVersion??(previous.firstAttemptAt!==undefined?1:4),token,leaseUntil:time+120_000,firstAttemptAt:previous.firstAttemptAt??time,lastAttemptAt:new Date(time).toISOString(),envelope};
        return {data:{...data,orders:data.orders.map(value=>value.id===id?{...value,[field]:notification}:value)},result:{status:'claimed' as const,hadUncertainAttempt:previous.firstAttemptAt!==undefined,order:{...order,[field]:notification},notification}};
      });
      if (claimed.result.status!=='claimed') {if(claimed.result.code)options.log?.(claimed.result.code);return claimed.result;}
      const {order,notification:claimedNotification,hadUncertainAttempt}=claimed.result;
      let resendId:string;
      try { const {from,to,siteUrl}=claimedNotification.envelope!;
        const orderPath=(claimedNotification.templateVersion??1)>=3?adminOrderPath(order.id):'/admin/orders';
        const orderUrl=siteUrl?new URL(orderPath,siteUrl).href:undefined;
        if(field==='customerNotification'&&!options.message)throw new NotificationFailure('configuration',true);
        const message=options.message?await options.message({...order,...claimedNotification.receipt}):orderEmail(order,{version:claimedNotification.templateVersion??1,orderUrl});
        if(field==='customerNotification') {
          const payloadHash=createHash('sha256').update(JSON.stringify({...message,from,to})).digest('hex');
          if(claimedNotification.payloadHash&&claimedNotification.payloadHash!==payloadHash)throw new NotificationFailure('receipt_changed');
          const owned=await store.transact(data=>{
            const current=data.orders.find(value=>value.id===id);
            const owns=!!current&&eligible(current)&&current[field]?.token===token&&(current[field]?.leaseUntil??0)>now()&&!(sender.idempotent===false&&current[field]?.sendStartedAt);
            return {data:owns?{...data,orders:data.orders.map(value=>value.id===id?{...value,[field]:{...value[field]!,payloadHash,...(sender.idempotent===false?{sendStartedAt:new Date(now()).toISOString()}: {})}}:value)}:data,result:owns};
          });
          if(!owned.result)return {status:'pending'};
        }
        resendId=await sender.send({...message,from,to},`aerovate/${field==='customerNotification'?'customer-receipt-v1':'order-v1'}/${id}`); }
      catch (error) {
        const failure=error instanceof NotificationFailure?error:new NotificationFailure('provider_unavailable');
        await store.transact(data=>({data:{...data,orders:data.orders.map(value=>{
          if(value.id!==id||value[field]?.token!==token||value[field]!.status==='sent')return value;
          const {token: _token,leaseUntil: _lease,...notification}=value[field]!;
          void _token;void _lease;
          return {...value,[field]:{...notification,status:'failed' as const,errorCode:failure.code,nextAttemptAt:now()+60_000,...(failure.definitelyRejected&&(!hadUncertainAttempt||sender.idempotent===false)?{firstAttemptAt:undefined,envelope:undefined,payloadHash:undefined,sendStartedAt:undefined}: {})}};
        })},result:null}));
        options.log?.(failure.code);
        return {status:'failed',code:failure.code};
      }
      // Sent is persisted only after the provider returns a non-empty email ID.
      if(!resendId)throw new NotificationFailure('missing_email_id');
      await store.transact(data=>({data:{...data,orders:data.orders.map(value=>{
        if(value.id!==id||value[field]?.token!==token)return value;
        const {token: _token,leaseUntil: _lease,errorCode: _error,nextAttemptAt: _retry,...notification}=value[field]!;
        void _token;void _lease;void _error;void _retry;
        return {...value,[field]:{...notification,status:'sent' as const,resendId,sentAt:new Date(now()).toISOString()}};
      })},result:null}));
      return {status:'sent'};
    } catch { options.log?.('notification_storage_or_transport');return {status:'failed',code:'notification_storage_or_transport'}; }
  };
}
