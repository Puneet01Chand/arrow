import 'server-only';
import { scheduleOrderNotification } from './firebase-order-notifications';
import { getWorkspace, transactWorkspace } from './firebase-workspace';
import type { CommerceData } from './cloud-commerce';
import { paymentService } from './razorpay-service';
import { razorpayConfiguration, razorpayGateway } from './razorpay';
import type { DemoOrder } from '../types/local-store';
import type { PaymentCheckout } from '../types/payment';
export function razorpayService(onCommit?:(data:CommerceData)=>void) {
  return paymentService({read:getWorkspace,transact:async change=>{
    const committed=await transactWorkspace(change);
    onCommit?.(committed.data);
    return committed;
  }},razorpayGateway(),scheduleOrderNotification);
}
export function checkoutResponse(order:DemoOrder):PaymentCheckout {
  return {internalOrderId:order.id,orderId:order.payment!.razorpayOrderId,amount:order.payment!.amount,currency:'INR',keyId:razorpayConfiguration().keyId,status:order.payment!.status,issue:order.payment!.issue,customer:order.customerAccount!,phone:order.checkoutDetails!.phone};
}
