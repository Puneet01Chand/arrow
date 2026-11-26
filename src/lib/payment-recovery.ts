import type { CartItem, DemoOrder } from '../types/local-store';

export type PaymentReceipt={orderId:string;cartKey:string};

export function checkoutAttemptKey(cartKey:string,details:DemoOrder['checkoutDetails'],uid:string) {
  return JSON.stringify({cartKey,details,uid});
}
export function recoveredAttemptKey(order:DemoOrder) {
  return checkoutAttemptKey(JSON.stringify({cart:order.payment?.items??[],coupon:order.coupon??''}),order.checkoutDetails,order.customerAccount?.uid??'');
}
export function checkoutChanged(message:string) {
  return /^Your bag or delivery details changed[.,]/i.test(message);
}

// A receipt belongs to the current attempt, never to the button's busy state.
export function visiblePaymentOrder(order:DemoOrder|null,uid:string|undefined,cart:CartItem[],receipt:PaymentReceipt|null) {
  if(!uid||!order||order.customerAccount?.uid!==uid)return null;
  const completed=order.payment?.status==='captured'&&order.payment.cartFinalized&&!order.payment.issue;
  const currentReceipt=receipt?.orderId===order.id&&receipt.cartKey===JSON.stringify(cart);
  return completed&&cart.length>0&&!currentReceipt?null:order;
}

export interface PaymentReference { uid:string;requestId:string;internalOrderId?:string;completed?:boolean }
export function readPaymentReference(raw:string|null,uid:string,hasItems=false):PaymentReference|null {
  if(!raw||raw.length>1000)return null;
  try {
    const value=JSON.parse(raw);
    if(!value||value.uid!==uid||typeof value.requestId!=='string'||!/^[A-Za-z0-9-]{8,80}$/.test(value.requestId)||(value.internalOrderId!==undefined&&(typeof value.internalOrderId!=='string'||!/^SW\d{6}$/.test(value.internalOrderId)))||value.completed===true&&hasItems)return null;
    return {uid,requestId:value.requestId,...(value.internalOrderId?{internalOrderId:value.internalOrderId}:{}),...(value.completed===true?{completed:true}:{})};
  }catch{return null;}
}
export function checkoutRequest(previous:{key:string;id:string}|null,key:string,completed:boolean,createId:()=>string) {
  if(completed||!previous||previous.key&&previous.key!==key)return {key,id:createId()};
  return {key,id:previous.id};
}
