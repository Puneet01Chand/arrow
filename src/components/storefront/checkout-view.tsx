'use client';
import { displayPhone } from '@/lib/phone-country';
import { brand } from "@/data/brand";
import { useState, useRef, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, LockKeyhole, Truck } from 'lucide-react';
import { useLocalStore } from '@/components/local/local-store';
import { AssetImage } from '@/components/shared/asset-image';
import { cartError, orderTotals, isSale } from '@/lib/local-commerce';
import { deliveryFee } from '@/lib/checkout-details';
import { formatPrice } from '@/lib/utils';
import { productVariantImage } from '@/lib/product-editor';
import type { CheckoutDetails } from '@/types/local-store';
import { useCustomerAuth } from './use-customer-auth';
import { GoogleSignIn } from './google-sign-in';
import { ContentSkeleton } from './content-skeleton';
import { useRazorpayPayment } from './use-razorpay-payment';
import { CheckoutAddresses } from './checkout-addresses';
import { CheckoutConfirmation, CheckoutPaymentProgress } from './checkout-confirmation';
import './checkout-view.css';

export function CheckoutView() {
  const {state,ready,today,applyCoupon,removeCoupon}=useLocalStore();
  const auth=useCustomerAuth(true);
  const [step,setStep]=useState<number|null>(null);
  const [details,setDetails]=useState<{uid:string;data:CheckoutDetails}|null>(null);
  const [code,setCode]=useState('');
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const heading=useRef<HTMLHeadingElement>(null);
  const totals=orderTotals(state,today);
  const shipping=deliveryFee(totals.total);
  const total=Math.round((totals.total+shipping)*100)/100;
  const count=state.cart.reduce((sum,item)=>sum+item.quantity,0);
  const invalid=state.cart.map(item=>cartError(item,state.products)).find(Boolean);
  const payment=useRazorpayPayment(auth.customer,JSON.stringify({cart:state.cart,coupon:state.couponCode}),auth.expire);
  const currentDetails=details?.uid===auth.customer?.uid?details?.data:payment.order?.checkoutDetails;
  const receipt=payment.paid;
  const paymentBusy=busy||payment.busy||payment.recovering;
  const activeStep=auth.customer&&currentDetails?(step??(payment.order?2:1)):1;
  function go(next:number){setStep(next);setError('');heading.current?.focus();}
  async function promo(event:FormEvent) {
    event.preventDefault();if(paymentBusy)return;setBusy(true);setError('');setMessage('');
    const result=await applyCoupon(code);setBusy(false);setError(result.error);if(!result.error)setMessage('Coupon code applied.');
  }
  async function finish(){
    if(paymentBusy||auth.busy)return;
    if(!auth.customer||!currentDetails){go(1);setError('Log in and complete your details to continue.');return;}
    if(invalid||totals.couponError){setError(invalid||totals.couponError);return;}
    // Keep recovered delivery details visible while a fresh attempt clears its old order.
    setDetails({uid:auth.customer.uid,data:currentDetails});
    setError('');await payment.pay(currentDetails);
  }
  if(!ready)return <ContentSkeleton cart/>;
  if(payment.verifying)return <CheckoutPaymentProgress/>;
  if(receipt)return <CheckoutConfirmation order={receipt}/>;
  if(!state.cart.length&&payment.recovering)return <div className="page-intro" role="status"><h1>Checking your order.</h1><p>Please wait while we check your previous payment.</p></div>;
  if(!state.cart.length)return <div className="page-intro empty-state"><h1>Your bag is waiting.</h1><p>Find something for your next game.</p><Link className="button button-dark" href="/products">Continue browsing</Link></div>;
  return <div className="secure-checkout">
    <header className="checkout-page-heading"><div><p className="eyebrow"><LockKeyhole size={14}/> SECURE CHECKOUT</p><h1>Checkout.</h1></div><Link href="/products" className="text-link"><ArrowLeft size={16}/>Continue browsing</Link></header>
    <div className="secure-checkout-layout">
      <div className="checkout-form-column">
        {payment.recovering&&<p className="checkout-muted" role="status">Checking your previous payment…</p>}
        {!auth.customer&&!auth.loading&&<p className="checkout-account-prompt">Have an account? <button type="button" className="text-button" onClick={()=>void auth.signIn()} disabled={auth.busy}>Log in</button></p>}
        <GoogleSignIn auth={auth} disabled={paymentBusy} onSignOut={()=>{if(paymentBusy)return;void auth.signOut();setDetails(null);setStep(1);}}/>
        <ol className="checkout-step-list" aria-label="Checkout progress">{['Details','Delivery & payment'].map((label,index)=><li key={label} aria-current={activeStep===index+1?'step':undefined} className={activeStep>=index+1?'is-current':''}><span>{activeStep>index+1?<Check size={13}/>:index+1}</span>{label}</li>)}</ol>
        <section className="checkout-stage" aria-labelledby="checkout-stage-heading">
          <h2 id="checkout-stage-heading" ref={heading} tabIndex={-1}>{activeStep===1?'Your details':'Delivery method'}</h2>
          {activeStep===1?<CheckoutAddresses key={auth.customer?.uid??'signed-out'} customer={auth.customer} initial={currentDetails} disabled={paymentBusy||auth.busy||auth.loading} onContinue={value=>{if(auth.customer){setDetails({uid:auth.customer.uid,data:value});go(2);}}}/>:<>
            <div className="checkout-address-summary"><strong>{currentDetails?.firstName} {currentDetails?.lastName}</strong><p>{auth.customer?.email} · {displayPhone(currentDetails?.phone)}</p><p>{currentDetails?.address}<br/>{currentDetails?.city}, {currentDetails?.region} {currentDetails?.postalCode}<br/>India</p><button type="button" className="text-button" onClick={()=>go(1)} disabled={paymentBusy}>Edit details</button></div>
            <label className="checkout-delivery-option"><input type="radio" name="delivery" checked readOnly/><Truck size={22}/><span><strong>Standard delivery</strong><small>Within India · dispatch confirmed by our team</small></span><strong>{shipping===0?'Free':formatPrice(shipping)}</strong></label>
            <p className="checkout-muted">₹{brand.deliveryCharge} delivery below ₹{brand.freeShippingFrom.toLocaleString("en-IN")}. Free on orders of ₹{brand.freeShippingFrom.toLocaleString("en-IN")} or more after discounts.</p>
            <button type="button" className="button button-dark checkout-continue" disabled={paymentBusy||auth.busy||!!invalid||!!totals.couponError||payment.order?.payment?.status==='authorized'||payment.order?.payment?.status==='captured'} onClick={()=>void finish()}>{payment.stage||'Continue to payment'}</button>
            {payment.order&&<div role="status"><p>Order {payment.order.id} · {payment.order.payment?.status==='cancelled'?'Payment cancelled. Your bag is preserved.':payment.order.payment?.status==='failed'?'Payment failed. Your bag is preserved.':payment.order.payment?.status==='authorized'?'Payment authorized; awaiting capture. Success is not confirmed yet.':payment.order.payment?.issue?'Payment captured; order needs review. Contact support with this order number.':'Payment pending.'}</p><button type="button" className="text-button" disabled={paymentBusy} onClick={()=>void payment.checkStatus()}>Check payment status</button></div>}
          </>}
          {(error||payment.error)&&<p className="form-error" role="alert">{error||payment.error}</p>}
        </section>
      </div>
      <aside className="checkout-order-summary" aria-label="Order summary">
        <div className="checkout-summary-heading"><h2>Order summary <span>({count} {count===1?'item':'items'})</span></h2><Link href="/cart" className="text-link">Edit bag</Link></div>
        <div className="checkout-summary-items">{state.cart.map(item=>{const product=state.products.find(p=>p.slug===item.slug);const variant=product?.variants.find(v=>v.id===item.variantId);return <article className="checkout-summary-item" key={`${item.slug}:${item.variantId}`}><Link href={`/products/${item.slug}`} className="checkout-item-image" aria-label={product?.name??'Product'}>{product&&<AssetImage src={productVariantImage(product,item.variantId)} alt={product.name} sizes="84px"/>}<span aria-label={`Quantity ${item.quantity}`}>{item.quantity}</span></Link><div><Link href={`/products/${item.slug}`}>{product?.name??'Unavailable product'}</Link>{variant?.label&&<p>{variant.label}</p>}<div className="checkout-item-prices">{product&&isSale(product)&&<del aria-label={`Regular price ${formatPrice(product.compareAtPrice!)}`}>{formatPrice(product.compareAtPrice!)}</del>}<strong aria-label={`Price ${formatPrice(product?.price??0)}`}>{formatPrice(product?.price??0)}</strong></div><p>Qty: {item.quantity}</p></div><strong>{formatPrice((product?.price??0)*item.quantity)}</strong></article>;})}</div>
        <details className="checkout-promo" open={!!state.couponCode}><summary>Enter a coupon code</summary><form onSubmit={promo}><label htmlFor="checkout-promo-code" className="sr-only">Coupon code</label><input id="checkout-promo-code" value={code} onChange={event=>setCode(event.target.value)} maxLength={30} placeholder="Coupon code" required/><button type="submit" className="button button-outline" disabled={paymentBusy}>{busy?'Saving…':'Apply'}</button></form>{state.couponCode&&<div className="checkout-applied-code"><span>{state.couponCode}</span><button type="button" className="text-button" disabled={paymentBusy} onClick={async()=>{setBusy(true);const result=await removeCoupon();setBusy(false);setError(result.error);setMessage(result.error?'':'Coupon code removed.');}}>Remove</button></div>}</details>
        {message&&<p className="form-success" role="status">{message}</p>}
        {(invalid||totals.couponError)&&<p className="form-error" role="alert">{invalid||totals.couponError}</p>}
        <dl className="checkout-totals"><div><dt>Subtotal</dt><dd>{formatPrice(totals.subtotal)}</dd></div>{totals.discount>0&&<div><dt>Discount</dt><dd>−{formatPrice(totals.discount)}</dd></div>}<div><dt>Delivery</dt><dd>{shipping===0?'Free':formatPrice(shipping)}</dd></div><div className="checkout-grand-total"><dt>Total</dt><dd><small>INR</small>{formatPrice(total)}</dd></div></dl><p className="checkout-muted">Incl. of all taxes. Delivery is calculated after discounts.</p>
      </aside>
    </div>
  </div>;
}
