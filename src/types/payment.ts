import type { CartItem, OrderCustomer } from './local-store';
export type PaymentStatus = 'pending' | 'failed' | 'authorized' | 'captured' | 'cancelled';
export interface OrderPayment {
  provider: 'razorpay';
  mode: 'test';
  status: PaymentStatus;
  amount: number;
  currency: 'INR';
  requestId: string;
  fingerprint: string;
  items: CartItem[];
  creation: 'creating' | 'ready' | 'unknown';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  updatedAt: string;
  reservedUntil: number;
  cartFinalized: boolean;
  capturedAt?: string;
  issue?: 'stock_unavailable' | 'duplicate_payment';
  events?: string[];
}
export interface PaymentCheckout {
  internalOrderId: string;
  orderId?: string;
  amount: number;
  currency: 'INR';
  keyId: string;
  status: PaymentStatus;
  issue?: OrderPayment['issue'];
  customer: OrderCustomer;
  phone: string;
}
export interface GatewayOrder { id:string; amount:number; currency:string; receipt:string; status:string; amount_paid?:number; notes?:Record<string,string> }
export interface GatewayPayment { id:string; order_id:string; amount:number; currency:string; status:string; captured?:boolean }
export interface PaymentGateway {
  createOrder(input:{amount:number;currency:'INR';receipt:string;notes:Record<string,string>}):Promise<GatewayOrder>;
  findOrders(receipt:string):Promise<GatewayOrder[]>;
  fetchOrder(id:string):Promise<GatewayOrder>;
  fetchPayment(id:string):Promise<GatewayPayment>;
  orderPayments(id:string):Promise<GatewayPayment[]>;
}
