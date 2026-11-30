'use client';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { readPaymentReference, checkoutRequest, checkoutAttemptKey, recoveredAttemptKey, checkoutChanged, visiblePaymentOrder, type PaymentReference, type PaymentReceipt } from '@/lib/payment-recovery';
import { useLocalStore } from '@/components/local/local-store';
import type { CheckoutDetails, DemoOrder, OrderCustomer } from '@/types/local-store';
import type { PaymentCheckout } from '@/types/payment';
import { brand } from "@/data/brand";
const STORAGE='aerovate-razorpay-checkout-v1';
type Verification={razorpay_order_id:string;razorpay_payment_id:string;razorpay_signature:string};
type CheckoutOptions={key:string;order_id:string;amount:number;currency:string;name:string;description:string;image:string;prefill:{name:string;email:string;contact:string};theme:{color:string;backdrop_color:string};handler:(details:Verification)=>void;modal:{ondismiss:()=>void;confirm_close:boolean};timeout:number};
type CheckoutInstance={open:()=>void;on:(event:string,handler:()=>void)=>void};
declare global { interface Window { Razorpay?:new (options:CheckoutOptions)=>CheckoutInstance } }
let scriptPromise:Promise<void>|undefined;
function loadCheckout() {
  if(window.Razorpay)return Promise.resolve();
  if(scriptPromise)return scriptPromise;
  scriptPromise=new Promise<void>((resolve,reject)=>{
    const script=document.createElement('script');script.src='https://checkout.razorpay.com/v1/checkout.js';script.async=true;
    const failed=()=>{clearTimeout(timer);script.remove();scriptPromise=undefined;reject(new Error('Unable to load Razorpay Checkout. Check your connection and retry.'));};
    const timer=setTimeout(failed,20_000);
    script.onload=()=>{clearTimeout(timer);if(window.Razorpay)resolve();else failed();};script.onerror=failed;document.head.appendChild(script);
  });
  return scriptPromise;
}
function remembered(uid:string,hasItems=false) {try{return readPaymentReference(sessionStorage.getItem(STORAGE),uid,hasItems);}catch{return null;}}
function remember(value:PaymentReference) {try{sessionStorage.setItem(STORAGE,JSON.stringify(value));}catch{/* Recovery also works by retrying against the current server cart. */}}
function rememberCompleted(order:DemoOrder) {const uid=order.customerAccount?.uid;if(order.payment?.status==='captured'&&order.payment.cartFinalized&&!order.payment.issue&&uid){const saved=remembered(uid);if(saved)remember({...saved,internalOrderId:order.id,completed:true});}}
export function useRazorpayPayment(customer:OrderCustomer|null,cartKey:string,expire:()=>void) {
  const {paymentRequest,retryCart,ready,state}=useLocalStore();
  const [stage,setStage]=useState(''),[error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [verifying,setVerifying]=useState(false);
  const [recoveredUid,setRecoveredUid]=useState<string>();
  const [order,setOrder]=useState<DemoOrder|null>(null);
  const [receipt,setReceipt]=useState<PaymentReceipt|null>(null);
  const submitting=useRef(false);
  const attemptVersion=useRef(0);
  const request=useRef<{key:string;id:string}|null>(null);
  const requestOwner=useRef<string|undefined>(undefined);
  const uid=customer?.uid;
  const recover=useEffectEvent(async(accountUid:string)=>{
    const saved=remembered(accountUid,state.cart.length>0);
    if(!saved)return null;
    const result=await paymentRequest('/api/razorpay/status',saved.internalOrderId?{internalOrderId:saved.internalOrderId}:{requestId:saved.requestId});
    return {saved,result};
  });
  useEffect(()=>{
    if(!uid||!ready)return;
    let active=true;
    const version=attemptVersion.current;
    void Promise.resolve().then(async()=>{
      if(!active)return;
      const recovered=await recover(uid);if(!recovered)return;
      const {saved,result}=recovered;
      if(!active||version!==attemptVersion.current)return;
      if(result.order){setOrder(result.order);rememberCompleted(result.order);if(result.order.payment?.status==='captured')request.current=null;}
      if(result.error)setError(result.error);
      if(result.order&&result.order.payment?.status!=='captured'){request.current={key:recoveredAttemptKey(result.order),id:saved.requestId};requestOwner.current=uid;}
    }).catch(()=>{if(active&&version===attemptVersion.current)setError('Unable to check your previous payment. Please retry.');}).finally(()=>{if(active)setRecoveredUid(uid);});
    return()=>{active=false;};
  },[uid,ready]);
  const recovering=!!uid&&recoveredUid!==uid;
  const currentOrder=visiblePaymentOrder(order,uid,state.cart,receipt);
  async function checkStatus() {
    if(submitting.current||!currentOrder)return;
    attemptVersion.current++;
    submitting.current=true;setBusy(true);setStage('Checking payment status…');setError('');
    try{
      const result=await paymentRequest('/api/razorpay/status',{internalOrderId:currentOrder.id});
      if(result.error)throw new Error(result.error);
      if(result.order){setReceipt({orderId:result.order.id,cartKey:JSON.stringify(result.cart??[])});setOrder(result.order);rememberCompleted(result.order);if(result.order.payment?.status==='captured')request.current=null;}
    }catch(failure){setError(failure instanceof Error?failure.message:'Unable to verify payment. Please contact support.');}
    finally{submitting.current=false;setBusy(false);setVerifying(false);setStage('');}
  }
  async function pay(details:CheckoutDetails) {
    if(submitting.current||!customer)return;
    attemptVersion.current++;
    const previousCaptured=order?.payment?.status==='captured';
    setOrder(null);setReceipt(null);
    submitting.current=true;setBusy(true);setError('');setStage('Preparing your order…');
    try{
      const synced=await retryCart();if(synced.error)throw new Error(synced.error);
      await loadCheckout();
      const key=checkoutAttemptKey(cartKey,details,customer.uid);
      if(requestOwner.current!==customer.uid)request.current=null;
      requestOwner.current=customer.uid;
      request.current=checkoutRequest(request.current,key,previousCaptured,()=>crypto.randomUUID());
      let requestId=request.current.id;
      remember({uid:customer.uid,requestId});
      setStage('Creating secure payment…');
      let prepared=await paymentRequest('/api/razorpay/order',{requestId,checkoutDetails:details});
      // This explicit pre-checkout conflict means the server checked the old
      // attempt and found it unpaid. Replace its quote once; never retry an
      // uncertain network result or a payment verification automatically.
      if(prepared.error&&checkoutChanged(prepared.error)){
        request.current={key,id:crypto.randomUUID()};requestId=request.current.id;
        remember({uid:customer.uid,requestId});
        setStage('Updating your payment details…');
        prepared=await paymentRequest('/api/razorpay/order',{requestId,checkoutDetails:details});
      }
      if(prepared.error)throw new Error(prepared.error);
      if(prepared.order){setReceipt({orderId:prepared.order.id,cartKey:JSON.stringify(prepared.cart??[])});setOrder(prepared.order);rememberCompleted(prepared.order);}
      const checkout=prepared.checkout;
      if(!checkout)throw new Error('Secure payment could not be prepared.');
      remember({uid:customer.uid,requestId,internalOrderId:checkout.internalOrderId,...(checkout.status==='captured'&&prepared.order?.payment?.cartFinalized&&!prepared.order.payment.issue?{completed:true}:{})});
      if(checkout.status==='captured'){request.current=null;return;}
      if(checkout.status==='authorized')return;
      if(!checkout.orderId||!checkout.keyId.startsWith('rzp_test_'))throw new Error('Unable to start this payment. Please try again.');
      setStage('Opening Razorpay Checkout…');
      await new Promise<void>((resolve,reject)=>{
        let settled=false;
        const complete=async(values?:Verification)=>{
          if(settled)return;settled=true;setVerifying(!!values);setStage(values?'Verifying your payment…':'Checking payment status…');
          try{
            const result=await paymentRequest(values?'/api/razorpay/verify':'/api/razorpay/cancel',{internalOrderId:checkout.internalOrderId,...values});
            if(result.error)throw new Error(result.error);
            if(result.order){setReceipt({orderId:result.order.id,cartKey:JSON.stringify(result.cart??[])});setOrder(result.order);rememberCompleted(result.order);if(result.order.payment?.status==='captured')request.current=null;}
            resolve();
          }catch(failure){reject(failure);}
        };
        const instance=new window.Razorpay!({key:checkout.keyId,order_id:checkout.orderId!,amount:checkout.amount,currency:checkout.currency,name:brand.legalName,image:new URL('/brand/aerovate-badge.png',window.location.origin).href,description:`Order ${checkout.internalOrderId}`,prefill:prefill(checkout),theme:{color:'#A6CE39',backdrop_color:'#0D0D0D'},timeout:900,handler:values=>{void complete(values);},modal:{confirm_close:true,ondismiss:()=>{void complete();}}});
        instance.on('payment.failed',()=>{setError('Payment failed. Please try again in Checkout, or close it to return to your bag.');});
        instance.open();
      });
    }catch(failure){const message=failure instanceof Error?failure.message:'Unable to verify payment. Please contact support.';setError(message);if(checkoutChanged(message))request.current=null;if(/sign in|session has expired/i.test(message))expire();}
    finally{submitting.current=false;setBusy(false);setVerifying(false);setStage('');}
  }
  return {pay,checkStatus,busy,verifying,recovering,stage,error,order:currentOrder,paid:currentOrder?.payment?.status==='captured'&&!currentOrder.payment.issue&&currentOrder.payment.cartFinalized?currentOrder:null};
}
function prefill(checkout:PaymentCheckout) {return {name:checkout.customer.name,email:checkout.customer.email,contact:checkout.phone};}
