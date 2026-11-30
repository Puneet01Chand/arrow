import { createHash } from 'node:crypto';
import { deliveryFee } from './checkout-details';
import { orderTotals, cartError } from './local-commerce';
import { cartChange, shopperState, type CommerceData } from './cloud-commerce';
import { cleanCheckoutDetails } from './checkout-details';
import { CatalogueError } from './cloud-catalogue';
import type { DemoOrder, OrderCustomer } from '../types/local-store';
import type { GatewayOrder, GatewayPayment } from '../types/payment';
function replace(data:CommerceData,order:DemoOrder):CommerceData { return {...data,orders:data.orders.map(o=>o.id===order.id?order:o)}; }
export function ownedPayment(data:CommerceData,shopper:string,customer:OrderCustomer,id:string) {
  const order=data.orders.find(o=>o.id===id);
  if(!order?.payment||data.owners[id]!==shopper||order.customerAccount?.uid!==customer.uid)throw new CatalogueError('Payment order not found for this customer.',404);
  return order;
}
export function preparePayment(data:CommerceData,shopper:string,customer:OrderCustomer,input:{requestId:string;checkoutDetails:unknown},now=Date.now()) {
  if(!/^[a-zA-Z0-9-]{8,80}$/.test(input.requestId))throw new CatalogueError('A valid checkout request is required.');
  const cart=data.carts[shopper];
  const details=cleanCheckoutDetails(input.checkoutDetails);
  if(!details)throw new CatalogueError('Complete your delivery name, phone, and address.');
  if(!customer.uid||!customer.name||!/^\S+@\S+\.\S+$/.test(customer.email))throw new CatalogueError('Sign in with a valid customer email.',401);
  const fingerprint=createHash('sha256').update(JSON.stringify({items:cart?.items??[],coupon:cart?.couponCode??'',details,uid:customer.uid})).digest('hex');
  const totals=orderTotals({...shopperState(data,shopper),coupons:data.coupons},new Date(now).toISOString().slice(0,10));
  const matchesQuote=(order:DemoOrder)=>!totals.couponError&&order.payment?.amount===Math.round((totals.total+deliveryFee(totals.total))*100)&&order.lines.every((line,index)=>line.unitPrice===data.products.find(p=>p.slug===order.payment!.items[index]?.slug)?.price);
  const exact=data.orders.find(o=>data.owners[o.id]===shopper&&o.customerAccount?.uid===customer.uid&&o.payment?.requestId===input.requestId);
  const existing=exact??data.orders.find(o=>data.owners[o.id]===shopper&&o.customerAccount?.uid===customer.uid&&o.payment?.fingerprint===fingerprint&&o.payment.status!=='captured'&&(o.payment.status==='authorized'||matchesQuote(o)));
  if(existing?.payment){
    if(existing.payment.status==='captured')return {data,order:existing,create:false};
    if(existing.payment.fingerprint!==fingerprint)throw new CatalogueError('Your bag or delivery details changed. Start a new payment.',409);
    if(existing.payment.status!=='authorized'){
      if(totals.couponError)throw new CatalogueError(totals.couponError,409);
      if(!matchesQuote(existing))throw new CatalogueError('Your bag or delivery details changed, including prices or discounts. Start a new payment.',409);
    }
    if(existing.payment.items.some(item=>cartError(item,data.products)))throw new CatalogueError('Some selections are no longer available. Review your bag.',409);
    const order={...existing,payment:{...existing.payment,status:existing.payment.status==='authorized'?'authorized' as const:'pending' as const,reservedUntil:0}};
    return {data:replace(data,order),order,create:false};
  }
  const quote=cartChange(data,shopper,{action:'checkout',requestId:input.requestId,checkoutDetails:details},now,customer);
  if(!quote.order)throw new CatalogueError('The order could not be prepared. Please retry.',409);
  const amount=Math.round(quote.order.total*100);
  if(!Number.isSafeInteger(amount)||amount<100||amount>100_000_000)throw new CatalogueError('The payable amount must be between ₹1 and ₹10,00,000.');
  const order:DemoOrder={...quote.order,payment:{provider:'razorpay',mode:'test',status:'pending',amount,currency:'INR',requestId:input.requestId,fingerprint,items:cart.items.map(i=>({...i})),creation:'creating',updatedAt:new Date(now).toISOString(),reservedUntil:0,cartFinalized:false}};
  // Reuse the existing order allocator and quote, but retain the bag until capture is verified.
  return {data:{...data,orderSequence:quote.data.orderSequence,orders:[order,...data.orders],owners:{...data.owners,[order.id]:shopper}},order,create:true};
}
export function attachGatewayOrder(data:CommerceData,id:string,remote:GatewayOrder) {
  const order=data.orders.find(o=>o.id===id);
  if(!order?.payment)throw new CatalogueError('The payment order is unavailable.',503);
  if(!/^order_[a-zA-Z0-9]{1,80}$/.test(remote.id)||remote.receipt!==id||remote.amount!==order.payment.amount||remote.currency!=='INR'||remote.notes?.application!=='aerovate-store'||remote.notes?.internalOrderId!==id)throw new CatalogueError('Payment order details do not match.',502);
  if(order.payment.razorpayOrderId&&order.payment.razorpayOrderId!==remote.id)throw new CatalogueError('A different payment order is already attached.',409);
  const updated:DemoOrder={...order,payment:{...order.payment,creation:'ready',razorpayOrderId:remote.id}};
  return {data:replace(data,updated),order:updated};
}
export function applyGatewayPayment(data:CommerceData,id:string,remote:GatewayOrder,payment:GatewayPayment,eventId?:string,now=Date.now()) {
  const attached=attachGatewayOrder(data,id,remote);data=attached.data;
  const order=attached.order,p=order.payment!;
  if(payment.order_id!==p.razorpayOrderId||!/^pay_[A-Za-z0-9]{1,80}$/.test(payment.id)||payment.currency!=='INR'||payment.amount!==p.amount)throw new CatalogueError('Payment details do not match this order.',409);
  if(!['captured','authorized','failed','created'].includes(payment.status))throw new CatalogueError('Payment is not in a supported state.',409);
  const events=eventId?[...new Set([...(p.events??[]),eventId])].slice(-100):p.events;
  if(p.status==='captured'){
    const issue=payment.status==='captured'&&p.razorpayPaymentId!==payment.id?'duplicate_payment' as const:p.issue;
    const updated={...order,payment:{...p,...(events?{events}:{}),...(issue?{issue}:{})}};
    return {data:replace(data,updated),order:updated};
  }
  if(p.status==='authorized'&&payment.status!=='captured'){const updated={...order,payment:{...p,...(events?{events}:{})}};return {data:replace(data,updated),order:updated};}
  const status=payment.status==='created'?'pending':payment.status as 'captured'|'authorized'|'failed';
  if(status==='captured'&&(!payment.captured||remote.status!=='paid'||remote.amount_paid!==p.amount))throw new CatalogueError('Payment capture has not been confirmed yet.',409);
  let updated:DemoOrder={...order,payment:{...p,status,razorpayPaymentId:payment.id,updatedAt:new Date(now).toISOString(),...(events?{events}:{})}};
  if(status==='captured'){
    updated={...updated,notification:updated.notification??{status:'pending',attempts:0},customerNotification:updated.customerNotification??{status:'pending',attempts:0},payment:{...updated.payment!,capturedAt:new Date(now).toISOString(),cartFinalized:true}};
    const owner=data.owners[id],cart=data.carts[owner];
    // Remove only purchased quantities; retain items added during Checkout.
    if(cart){const items=cart.items.flatMap(i=>{const bought=p.items.find(b=>b.slug===i.slug&&b.variantId===i.variantId)?.quantity??0;const quantity=i.quantity-bought;return quantity>0?[{...i,quantity}]:[];});data={...data,carts:{...data.carts,[owner]:{...cart,items,couponCode:items.length?cart.couponCode:'',updatedAt:now}}};}
  }
  return {data:replace(data,updated),order:updated};
}
export function markPaymentCancelled(data:CommerceData,id:string) {
  const order=data.orders.find(o=>o.id===id);
  if(!order?.payment)throw new CatalogueError('Payment order not found.',404);
  if(['captured','authorized'].includes(order.payment.status))return {data,order};
  const updated:DemoOrder={...order,payment:{...order.payment,status:order.payment.status==='failed'?'failed':'cancelled',reservedUntil:0,updatedAt:new Date().toISOString()}};
  return {data:replace(data,updated),order:updated};
}
