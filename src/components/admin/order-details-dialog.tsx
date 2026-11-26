"use client";
import { useState } from "react";
import { Package, Mail, Check, ReceiptText } from 'lucide-react';
import { useAdminToast } from "./admin-toast";
import { useLocalStore } from "@/components/local/local-store";
import { orderEmailFailure } from "@/lib/order-email-status";
import { paymentLabel } from "@/lib/order-payment";
import { canFulfil, fulfilmentLabel } from '@/lib/order-fulfilment';
import { productVariantImage } from '@/lib/product-editor';
import { AssetImage } from '@/components/shared/asset-image';
import { displayPhone } from '@/lib/phone-country';
import { AdminDialog as Modal } from "./admin-dialog";
import { formatPrice } from "@/lib/utils";
import "./order-payments.css";
import './order-details.css';
export function OrderDetailsDialog({orderId,onClose,onStatusSaved}:{orderId:string|null;onClose:()=>void;onStatusSaved?:(message:string)=>void}) {
  const notify=useAdminToast();
  const {state,setOrderStatus,retryCatalogue}=useLocalStore();
  const order=state.orders.find(order=>order.id===orderId);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  async function fulfil() {
    if(!order||busy)return;
    setBusy(true);setError('');
    try {const result=await setOrderStatus(order.id,'Delivered');if(result.error)throw new Error(result.error);notify('Order marked as fulfilled.');onStatusSaved?.(`${order.id} fulfilled.`);}
    catch(e){setError(e instanceof Error?e.message:'Unable to update order.');}finally{setBusy(false);}
  }
  async function retryTeamEmail(audience:'team'|'customer'='team') {
    if(!order||busy)return;setBusy(true);setError('');
    try {const response=await fetch('/api/admin/order-notifications',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orderId:order.id,audience})});const result=await response.json();if(!response.ok||['failed','review','skipped'].includes(result.notification?.status)) {
      const code=result.notification?.code;
      const detail=orderEmailFailure(code,result.notification?.status);
      throw new Error(result.error??`${detail}${code?` (${code})`:''}`);
    }notify(result.notification?.status==='sent'?'Order notification accepted by Resend.':'Notification is processing.');}
    catch(e){setError(e instanceof Error?e.message:'Unable to retry notification.');}finally{await retryCatalogue();setBusy(false);}
  }
  const eligible=order?canFulfil(order):false,fulfilled=order?.status==='Delivered';
  const address=order?.checkoutDetails;
  return <Modal open={!!order} onClose={()=>{if(!busy)onClose();}} title={`Saved order ${order?.id??''}`} className="order-details-modal">
    {order&&<div className="order-workspace" aria-busy={busy}>
      <header className="order-workspace-header"><div><div className="order-workspace-title"><h2>Order #{order.id}</h2><span className="admin-payment-badge" data-payment-status={order.payment?.status??'unpaid'}>{paymentLabel(order)}</span><span className={`fulfilment-badge${fulfilled?' is-fulfilled':''}`}>{fulfilmentLabel(order)}</span></div><p>Placed on {new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(new Date(order.createdAt))} IST</p></div>
      <div className="order-header-actions"><a className="order-action" href={`/api/admin/order-receipt?order=${encodeURIComponent(order.id)}`} target="_blank" rel="noopener noreferrer"><ReceiptText size={16}/>View receipt</a>{!fulfilled&&<button type="button" className="order-action order-action-primary" disabled={busy||!eligible} onClick={()=>void fulfil()}><Check size={16}/>{busy?'Updating…':'Mark as fulfilled'}</button>}</div></header>
      {error&&<p className="form-error" role="alert">{error}</p>}
      {order.payment?.issue&&<p className="form-error" role="alert">This payment requires manual review before fulfilment.</p>}
      <div className="order-workspace-grid"><div className="order-workspace-main">
        <section className="order-card"><h3><Package size={19}/>Items ({order.lines.reduce((sum,line)=>sum+line.quantity,0)})</h3><div className="order-shipping-bar"><span>{fulfilled?'Fulfilled products':'Products to fulfil'}</span><span className={`fulfilment-badge${fulfilled?' is-fulfilled':''}`}>{fulfilmentLabel(order)}</span></div>
        <div className="order-item-list">{order.lines.map((line,index)=>{const item=order.payment?.items?.[index],product=state.products.find(p=>p.slug===item?.slug);return <article key={index}><div className="order-item-image">{product?<AssetImage src={productVariantImage(product,item?.variantId??'')} alt={line.name} sizes="64px"/>:<Package size={26}/>}</div><div><strong>{line.name}</strong><p>{line.variant} · Qty {line.quantity}</p></div><span>{formatPrice(line.unitPrice)}</span><span>× {line.quantity}</span><strong>{formatPrice(line.quantity*line.unitPrice)}</strong></article>;})}</div></section>
        <section className="order-card"><h3>Payment info <span className="admin-payment-badge" data-payment-status={order.payment?.status??'unpaid'}>{paymentLabel(order)}</span></h3><dl className="order-costs"><div><dt>Items</dt><dd>{formatPrice(order.subtotal)}</dd></div>{order.discount>0&&<div><dt>Discount {order.coupon}</dt><dd>−{formatPrice(order.discount)}</dd></div>}<div><dt>Delivery</dt><dd>{formatPrice(order.deliveryFee??0)}</dd></div><div><dt>Tax</dt><dd>Included in prices</dd></div><div className="order-cost-total"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div></dl><div className="order-payment-reference"><strong>Amount customer paid <span>{formatPrice(order.payment?.status==='captured'?order.total:0)}</span></strong><p>Paid with Razorpay</p><p>Payment ID: {order.payment?.razorpayPaymentId??'Not received'}</p><p>Razorpay Order ID: {order.payment?.razorpayOrderId??'Not received'}</p></div></section>
        {eligible&&<section className="order-card order-email-status"><h3><Mail size={18}/>Customer receipt email</h3><p>Status: {order.customerNotification?.status??'Not queued'}</p>{order.customerNotification?.status==='failed'&&<p className="order-email-failure">{orderEmailFailure(order.customerNotification.errorCode)}<br/><strong>Failure code: {order.customerNotification.errorCode??'unavailable'}</strong></p>}{order.customerNotification?.status!=='sent'&&<button className="order-action" type="button" disabled={busy} onClick={()=>void retryTeamEmail('customer')}>Retry customer receipt email</button>}<p>The customer receives the order receipt as a PDF attachment. Sent means the email provider accepted it for delivery.</p></section>}
        {eligible&&<section className="order-card order-email-status"><h3><Mail size={18}/>Team notification</h3><p>Status: {order.notification?.status??'Not queued'}</p>{order.notification?.status==='failed'&&<p className="order-email-failure">{orderEmailFailure(order.notification.errorCode)}<br/><strong>Failure code: {order.notification.errorCode??'unavailable'}</strong></p>}{order.notification?.status!=='sent'&&<button className="order-action" type="button" disabled={busy} onClick={()=>void retryTeamEmail()}>Retry order notification</button>}</section>}
      </div><aside className="order-card order-customer-card"><h3>Order info</h3><section><h4>Contact info</h4><strong>{order.customer}</strong>{order.customerAccount?.email&&<a href={`mailto:${order.customerAccount.email}`}>{order.customerAccount.email}</a>}{address&&<p>{displayPhone(address.phone)}</p>}</section><section><h4>Delivery method</h4><p>Standard delivery within India</p><p>Dispatch confirmed by our team</p></section><section><h4>Delivery address</h4>{address?<><strong>{address.firstName} {address.lastName}</strong><p>{address.address}<br/>{address.city}, {address.region} {address.postalCode}<br/>{address.country}</p><p>{displayPhone(address.phone)}</p></>:<p>No delivery address recorded.</p>}</section><section><h4>Billing address</h4><p>Same as delivery address</p></section></aside></div>
    </div>}
  </Modal>;
}
