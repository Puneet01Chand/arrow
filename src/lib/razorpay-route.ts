import 'server-only';
import { NextRequest } from 'next/server';
import { requireCustomer } from './customer-auth';
import { storeCommand, shopperSession, storeResponse, storeFailure } from './store-api';
import { razorpayConfiguration } from './razorpay';
import { razorpayService, checkoutResponse } from './razorpay-server';
import { getWorkspace } from './firebase-workspace';
import { shopperState, type CommerceData } from './cloud-commerce';
import { CatalogueError } from './cloud-catalogue';
export async function paymentRoute(request:NextRequest,action:'order'|'status'|'verify'|'cancel') {
  try {
    const input=await storeCommand(request,12_000);
    if(!input||typeof input!=='object'||Array.isArray(input))throw new CatalogueError('Valid payment details are required.');
    const body=input as Record<string,unknown>;
    const session=shopperSession(request),customer=await requireCustomer(request);
    let committed:CommerceData|undefined;
    const service=razorpayService(data=>{committed=data;});
    let id=body.internalOrderId;
    if(action==='status'&&!id&&typeof body.requestId==='string'&&/^[A-Za-z0-9-]{8,80}$/.test(body.requestId)){
      const data=await getWorkspace();
      id=data.orders.find(o=>data.owners[o.id]===session.id&&o.customerAccount?.uid===customer.uid&&o.payment?.requestId===body.requestId)?.id;
    }
    if(action!=='order'&&(typeof id!=='string'||!/^SW\d{6}$/.test(id)))throw new CatalogueError('A valid order reference is required.');
    let order;
    if(action==='order'){
      if(typeof body.requestId!=='string')throw new CatalogueError('A checkout request ID is required.');
      order=await service.create(session.id,customer,{requestId:body.requestId,checkoutDetails:body.checkoutDetails});
    }else if(action==='verify'){
      if(!['razorpay_order_id','razorpay_payment_id','razorpay_signature'].every(k=>typeof body[k]==='string'&&String(body[k]).length<=128))throw new CatalogueError('Valid payment verification details are required.');
      order=await service.verify(session.id,customer,{internalOrderId:id as string,razorpay_order_id:body.razorpay_order_id as string,razorpay_payment_id:body.razorpay_payment_id as string,razorpay_signature:body.razorpay_signature as string},razorpayConfiguration().keySecret);
    }else order=await service[action](session.id,customer,id as string);
    return storeResponse({checkout:checkoutResponse(order),order:{...order,notification:undefined,customerNotification:undefined},state:shopperState(committed??await getWorkspace(),session.id)},session);
  }catch(error){return storeFailure(error);}
}
