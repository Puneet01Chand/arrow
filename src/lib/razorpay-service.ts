import type { CommerceData } from './cloud-commerce';
import type { DemoOrder, OrderCustomer } from '../types/local-store';
import type { GatewayOrder, PaymentGateway } from '../types/payment';
import { CatalogueError } from './cloud-catalogue';
import { preparePayment, attachGatewayOrder, applyGatewayPayment, ownedPayment, markPaymentCancelled } from './razorpay-commerce';
import { validRazorpaySignature } from './razorpay-signatures';
export interface PaymentStore {
  read:()=>Promise<CommerceData>;
  transact:<T>(change:(data:CommerceData)=>{data:CommerceData;result:T})=>Promise<{data:CommerceData;result:T}>;
}
export function paymentService(store:PaymentStore,gateway:PaymentGateway,onOrder?:(order:DemoOrder)=>void) {
  function observed(order:DemoOrder) {
    // Notifications must never turn a verified payment into an error response.
    try { onOrder?.(order); } catch { /* A persisted notification can be retried. */ }
    return order;
  }
  async function attach(id:string,remote:GatewayOrder) {
    return (await store.transact(data=>{const updated=attachGatewayOrder(data,id,remote);return {data:updated.data,result:updated.order};})).result;
  }
  async function remoteFor(order:DemoOrder) {
    if(order.payment?.razorpayOrderId)return gateway.fetchOrder(order.payment.razorpayOrderId);
    const matches=(await gateway.findOrders(order.id)).filter(r=>r.receipt===order.id&&r.notes?.application==='aerovate-store'&&r.notes?.internalOrderId===order.id);
    if(matches.length!==1)throw new CatalogueError('Payment order creation is still unconfirmed. Check again shortly or contact support with your order number; do not start another payment.',503);
    await attach(order.id,matches[0]);return matches[0];
  }
  async function reconcile(order:DemoOrder,paymentId?:string,eventId?:string,expectCapture=false) {
    const remote=await remoteFor(order);
    const payments=await gateway.orderPayments(remote.id);
    // Prefer a captured payment over an older failed attempt, regardless of event order.
    let payment=payments.find(p=>p.status==='captured')??payments.find(p=>p.status==='authorized');
    if(!payment&&paymentId)payment=await gateway.fetchPayment(paymentId);
    payment??=payments.find(p=>p.status==='failed');
    if(!payment){if(eventId)throw new CatalogueError('Payment outcome is not available yet. Retry delivery.',503);return attach(order.id,remote);}
    const confirmed=await gateway.fetchPayment(payment.id);
    if(expectCapture&&confirmed.status!=='captured'||eventId&&confirmed.status==='created')throw new CatalogueError('Payment outcome is not available yet. Retry delivery.',503);
    const currentRemote=confirmed.status==='captured'?await gateway.fetchOrder(remote.id):remote;
    return observed((await store.transact(data=>{const changed=applyGatewayPayment(data,order.id,currentRemote,confirmed,eventId);return {data:changed.data,result:changed.order};})).result);
  }
  return {
    async create(shopper:string,customer:OrderCustomer,input:{requestId:string;checkoutDetails:unknown}) {
      const existingData=await store.read();
      const existing=existingData.orders.find(o=>existingData.owners[o.id]===shopper&&o.customerAccount?.uid===customer.uid&&o.payment?.requestId===input.requestId);
      if(existing?.payment){
        const current=await reconcile(existing);
        if(current.payment?.status==='captured'||current.payment?.status==='authorized')return current;
      }
      const prepared=await store.transact(data=>{const changed=preparePayment(data,shopper,customer,input);return {data:changed.data,result:{order:changed.order,create:changed.create}};});
      const {order,create}=prepared.result;
      if(order.payment!.status==='captured')return observed(order);
      if(!create)return reconcile(order);
      try {
        const remote=await gateway.createOrder({amount:order.payment!.amount,currency:'INR',receipt:order.id,notes:{application:'aerovate-store',internalOrderId:order.id,mode:'test'}});
        return await attach(order.id,remote);
      }catch{
        // A timed-out POST may have succeeded remotely. Keep one internal order
        // and recover by receipt; never blindly issue a second Orders POST.
        await store.transact(data=>({data:{...data,orders:data.orders.map(o=>o.id===order.id&&o.payment&&!o.payment.razorpayOrderId?{...o,payment:{...o.payment,creation:'unknown' as const}}:o)},result:null}));
        throw new CatalogueError('Secure payment creation could not be confirmed. Your order is saved. Check payment status and retry safely.',503);
      }
    },
    async status(shopper:string,customer:OrderCustomer,id:string) {
      return reconcile(ownedPayment(await store.read(),shopper,customer,id));
    },
    async verify(shopper:string,customer:OrderCustomer,input:{internalOrderId:string;razorpay_order_id:string;razorpay_payment_id:string;razorpay_signature:string},secret:string) {
      const order=ownedPayment(await store.read(),shopper,customer,input.internalOrderId);
      const gatewayOrderId=order.payment?.razorpayOrderId??(await remoteFor(order)).id;
      if(input.razorpay_order_id!==gatewayOrderId||!validRazorpaySignature(`${gatewayOrderId}|${input.razorpay_payment_id}`,input.razorpay_signature,secret))throw new CatalogueError('Payment verification failed. Your order and bag are preserved. Check payment status or contact support.',400);
      // A signed callback identifies the exact payment. Fetch its authoritative
      // state and the order together instead of listing and re-fetching payments.
      const [remote,confirmed]=await Promise.all([gateway.fetchOrder(gatewayOrderId),gateway.fetchPayment(input.razorpay_payment_id)]);
      if(confirmed.id!==input.razorpay_payment_id)throw new CatalogueError('Payment details do not match this order.',409);
      if(confirmed.status!=='captured')return reconcile(order,input.razorpay_payment_id);
      // The order response can briefly lag behind capture; refresh only then.
      const currentRemote=remote.status==='paid'&&remote.amount_paid===order.payment!.amount?remote:await gateway.fetchOrder(gatewayOrderId);
      return observed((await store.transact(data=>{const changed=applyGatewayPayment(data,order.id,currentRemote,confirmed);return {data:changed.data,result:changed.order};})).result);
    },
    async cancel(shopper:string,customer:OrderCustomer,id:string) {
      const order=ownedPayment(await store.read(),shopper,customer,id);
      // Check for a successful/authorized payment before recording a dismissal.
      const current=await reconcile(order);
      return (await store.transact(data=>{ownedPayment(data,shopper,customer,id);const changed=markPaymentCancelled(data,current.id);return {data:changed.data,result:changed.order};})).result;
    },
    async webhook(event:unknown,eventId:string) {
      if(!event||typeof event!=='object')throw new CatalogueError('Invalid webhook payload.');
      const value=event as {event?:string;payload?:{payment?:{entity?:{id?:string;order_id?:string}};order?:{entity?:{id?:string}}}};
      if(!['payment.authorized','payment.captured','payment.failed','order.paid'].includes(value.event??''))return {ignored:true};
      const id=value.payload?.payment?.entity?.order_id??value.payload?.order?.entity?.id;
      if(!id||!/^order_[A-Za-z0-9]{1,80}$/.test(id))throw new CatalogueError('A valid webhook order ID is required.');
      const data=await store.read();
      const remote=await gateway.fetchOrder(id);
      if(remote.notes?.application!=='aerovate-store')return {ignored:true};
      const order=data.orders.find(o=>o.payment?.razorpayOrderId===id||o.id===remote.receipt&&o.id===remote.notes?.internalOrderId&&o.payment);
      if(!order)throw new CatalogueError('The webhook order is not available yet. Retry delivery.',503);
      if(order.payment?.events?.includes(eventId)){observed(order);return {duplicate:true};}
      const current=await reconcile(order,value.payload?.payment?.entity?.id,eventId,['payment.captured','order.paid'].includes(value.event??''));
      if(['payment.captured','order.paid'].includes(value.event??'')&&current.payment?.status!=='captured')throw new CatalogueError('Capture is not available from Razorpay yet. Retry delivery.',503);
      if(value.event==='payment.failed'&&current.payment?.status==='pending')throw new CatalogueError('Payment outcome is not available yet. Retry delivery.',503);
      return {processed:true};
    },
  };
}
