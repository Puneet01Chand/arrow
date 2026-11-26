import 'server-only';
import Razorpay from 'razorpay';
import { CatalogueError } from './cloud-catalogue';
import type { GatewayOrder, GatewayPayment, PaymentGateway } from '../types/payment';
export function razorpayConfiguration() {
  const keyId=process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret=process.env.RAZORPAY_KEY_SECRET?.trim();
  if(!keyId||!keySecret)throw new CatalogueError('Payments are temporarily unavailable. Please contact support.',503);
  if(!/^rzp_test_[A-Za-z0-9]+$/.test(keyId))throw new CatalogueError('The payment configuration needs attention. Please contact support.',503);
  return {keyId,keySecret};
}
export function webhookSecret() {
  razorpayConfiguration();
  const secret=process.env.RAZORPAY_WEBHOOK_SECRET;
  if(!secret||secret.length<32)throw new CatalogueError('The payment webhook configuration needs attention.',503);
  return secret;
}
export function razorpayGateway():PaymentGateway {
  const {keyId,keySecret}=razorpayConfiguration();
  const sdk=new Razorpay({key_id:keyId,key_secret:keySecret});
  const order=(value:unknown)=>value as GatewayOrder;
  const payment=(value:unknown)=>value as GatewayPayment;
  // API errors can contain request headers. Never log or expose the SDK error.
  async function safe<T>(task:()=>Promise<T>):Promise<T>{try{return await task();}catch{throw new CatalogueError('Razorpay could not be reached. Your order is preserved; check its status before retrying.',502);}}
  return {
    createOrder:input=>safe(async()=>order(await sdk.orders.create({...input,partial_payment:false}))),
    findOrders:receipt=>safe(async()=>(await sdk.orders.all({receipt,count:100})).items.map(order)),
    fetchOrder:id=>safe(async()=>order(await sdk.orders.fetch(id))),
    fetchPayment:id=>safe(async()=>payment(await sdk.payments.fetch(id))),
    orderPayments:id=>safe(async()=>(await sdk.orders.fetchPayments(id)).items.map(payment)),
  };
}
