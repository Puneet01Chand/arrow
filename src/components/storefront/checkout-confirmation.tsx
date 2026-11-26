'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Check, ArrowUpRight, MapPin, ShoppingBag, LockKeyhole } from 'lucide-react';
import { useLocalStore } from '@/components/local/local-store';
import { AssetImage } from '@/components/shared/asset-image';
import { formatPrice } from '@/lib/utils';
import { productVariantImage } from '@/lib/product-editor';
import type { DemoOrder } from '@/types/local-store';
import { ProductGrid } from './product-card';
export function CheckoutConfirmation({order}:{order:DemoOrder}){
  const {state}=useLocalStore();
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{heading.current?.focus({preventScroll:true});heading.current?.closest('section')?.scrollIntoView({block:'start'});},[order.id]);
  const purchased=new Set(order.payment?.items.map(item=>item.slug)??[]);
  const recommendations=state.products.filter(p=>p.status==='active'&&!purchased.has(p.slug)).slice(0,4);
  const address=order.checkoutDetails;
  return <div className="order-confirmation">
    <section className="order-confirmation-hero" aria-labelledby="order-confirmation-heading">
      <div className="order-confirmation-main"><div className="order-confirmation-check" aria-hidden="true"><Check size={28} strokeWidth={2.5}/></div><div className="order-confirmation-copy"><p className="eyebrow">ORDER CONFIRMED</p><h1 id="order-confirmation-heading" ref={heading} tabIndex={-1}>Thank you, {address?.firstName??'player'}.</h1><p>Your next game starts here. Great gear, great choice.</p></div></div>
      <div className="order-confirmation-reference"><div><span>Order number</span><strong>{order.id}</strong></div><div><span>Total paid</span><strong>{formatPrice(order.total)}</strong></div><p className="order-confirmation-verified" role="status"><Check size={16}/>Payment verified</p></div>
      <div className="order-confirmation-footer"><Link className="button button-dark" href="/products">Continue shopping <ArrowUpRight size={17}/></Link></div>
    </section>
    <div className="order-confirmation-details"><section className="order-confirmation-panel"><h2><ShoppingBag size={20}/>Your game-day picks</h2><div className="order-confirmation-lines">{order.lines.map((line,index)=>{const item=order.payment?.items[index],product=state.products.find(p=>p.slug===item?.slug);return <article className="order-confirmation-line" key={`${line.name}:${line.variant}:${index}`}><div className="order-confirmation-image">{product?<AssetImage src={productVariantImage(product,item?.variantId??'')} alt={line.name} sizes="76px"/>:<ShoppingBag size={25}/>}</div><div><strong>{line.name}</strong><p>{line.variant} · Qty {line.quantity}</p></div><strong>{formatPrice(line.quantity*line.unitPrice)}</strong></article>;})}</div><dl className="checkout-totals"><div><dt>Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>{order.discount>0&&<div><dt>Discount</dt><dd>−{formatPrice(order.discount)}</dd></div>}<div><dt>Delivery</dt><dd>{order.deliveryFee?formatPrice(order.deliveryFee):'Free'}</dd></div><div className="checkout-grand-total"><dt>Total paid</dt><dd>{formatPrice(order.total)}</dd></div></dl></section>{address&&<section className="order-confirmation-panel order-confirmation-address"><h2><MapPin size={20}/>Delivery details</h2><strong>{address.firstName} {address.lastName}</strong><p>{address.address}<br/>{address.city}, {address.region} {address.postalCode}<br/>{address.country}</p><p>{address.phone}<br/>{order.customerAccount?.email}</p></section>}</div>
    {recommendations.length>0&&<section className="order-recommendations" aria-labelledby="order-recommendations-heading"><div className="order-recommendations-heading"><div><p className="eyebrow">KEEP YOUR GAME GOING</p><h2 id="order-recommendations-heading">You might also like</h2></div><Link className="text-link" href="/products">Shop all <ArrowUpRight size={17}/></Link></div><ProductGrid products={recommendations}/></section>}
  </div>;
}

export function CheckoutPaymentProgress(){
  const [slow,setSlow]=useState(false);
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{
    heading.current?.focus({preventScroll:true});
    heading.current?.closest('section')?.scrollIntoView({block:'start'});
    const timer=setTimeout(()=>setSlow(true),8000);
    return()=>clearTimeout(timer);
  },[]);
  return <div className="order-confirmation"><section className="order-confirmation-hero order-payment-progress" aria-busy="true" aria-labelledby="payment-progress-heading"><div className="order-progress-spinner" aria-hidden="true"><LockKeyhole size={24}/></div><p className="eyebrow">SECURE PAYMENT CHECK</p><h1 id="payment-progress-heading" ref={heading} tabIndex={-1}>Finishing your order<span className="order-progress-dots" aria-hidden="true">…</span></h1><p role="status" aria-live="polite">{slow?'Your bank is taking a little longer. Keep this page open; there’s no need to pay again.':'Confirming your payment and getting your order details ready.'}</p><p className="order-test-note">Your confirmation will appear here automatically.</p></section></div>;
}
