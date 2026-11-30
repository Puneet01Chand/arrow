import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHmac} from 'node:crypto';
const require=createRequire(import.meta.url);
const {readCommerce,cartChange,adminChange}=require('/tmp/aerovate-payment-tests/lib/cloud-commerce.js');
const {preparePayment,attachGatewayOrder,applyGatewayPayment,ownedPayment}=require('/tmp/aerovate-payment-tests/lib/razorpay-commerce.js');
const {paymentService}=require('/tmp/aerovate-payment-tests/lib/razorpay-service.js');
const {validRazorpaySignature}=require('/tmp/aerovate-payment-tests/lib/razorpay-signatures.js');
const {validOrder}=require('/tmp/aerovate-payment-tests/lib/local-validation.js');
const {paidRevenue}=require('/tmp/aerovate-payment-tests/lib/order-payment.js');
const {products}=require('/tmp/aerovate-payment-tests/data/products.js');
const shopper='a'.repeat(32),other='b'.repeat(32),now=Date.now();
const customer={uid:'google-test-customer',name:'Test Customer',email:'test@example.com'};
const address={firstName:'Test',lastName:'Customer',phone:'+919876543210',country:'India',address:'Test address 1',city:'New Delhi',region:'Delhi',postalCode:'110001'};
const source=products[0];
function workspace(stock=10){const product={...structuredClone(source),status:'active',price:100,compareAtPrice:200,variants:[{...source.variants[0],stock}]};const data=readCommerce({version:1,products:[product]});return cartChange(data,shopper,{action:'set',slug:product.slug,variantId:product.variants[0].id,quantity:2,requestId:'test-cart-0001'},now).data;}
function prepare(data=workspace(),requestId='test-checkout-0001'){return preparePayment(data,shopper,customer,{requestId,checkoutDetails:address},now);}
function remote(order,status='created'){return {id:'order_Test123',amount:order.payment.amount,currency:'INR',receipt:order.id,status,amount_paid:status==='paid'?order.payment.amount:0,notes:{application:'aerovate-store',internalOrderId:order.id,mode:'test'}};}
function payment(order,status='captured',id='pay_Test123'){return {id,order_id:'order_Test123',amount:order.payment.amount,currency:'INR',status,captured:status==='captured'};}
function serviceFixture(data=workspace(),onOrder){
 let state=structuredClone(data),calls=0,orders=[];let status='created',payStatus;
 const store={read:async()=>structuredClone(state),transact:async change=>{const result=change(structuredClone(state));state=result.data;return result;}};
 const gateway={createOrder:async input=>{calls++;const r={...input,id:'order_Test123',status:'created',amount_paid:0};orders=[r];return r;},findOrders:async receipt=>orders.filter(o=>o.receipt===receipt),fetchOrder:async()=>({...orders[0],status,amount_paid:status==='paid'?orders[0].amount:0}),fetchPayment:async id=>({id,order_id:'order_Test123',amount:orders[0].amount,currency:'INR',status:payStatus,captured:payStatus==='captured'}),orderPayments:async()=>payStatus?[{id:'pay_Test123',order_id:'order_Test123',amount:orders[0].amount,currency:'INR',status:payStatus,captured:payStatus==='captured'}]:[]};
 return {store,gateway,service:paymentService(store,gateway,onOrder),get state(){return state;},get calls(){return calls;},setPayment(s){payStatus=s;status=s==='captured'?'paid':'attempted';}};
}
test('server quote uses current price, coupon and delivery; opening Checkout retains cart',()=>{
 let data=workspace();data={...data,coupons:[{id:'coupon',code:'TEST10',name:'Test discount',kind:'percent',amount:10,minimum:0,startsAt:'2020-01-01',endsAt:'2099-01-01',enabled:true}],carts:{...data.carts,[shopper]:{...data.carts[shopper],couponCode:'TEST10'}}};
 const changed=preparePayment(data,shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address,total:1,price:1},now);
 assert.equal(changed.order.subtotal,200);assert.equal(changed.order.discount,20);assert.equal(changed.order.deliveryFee,49);assert.equal(changed.order.total,229);assert.equal(changed.order.payment.amount,22900);assert.equal(changed.order.payment.currency,'INR');assert.equal(changed.data.products[0].variants[0].stock,undefined);assert.equal(changed.data.carts[shopper].items[0].quantity,2);assert.equal(changed.order.payment.status,'pending');assert.ok(validOrder(changed.order));
});
test('missing customer, address, empty cart, inactive variants and invalid coupon cannot create payment orders',()=>{
 assert.throws(()=>preparePayment(workspace(),shopper,{...customer,email:''},{requestId:'test-checkout-0001',checkoutDetails:address}));
 assert.throws(()=>preparePayment(workspace(),shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:{}}));
 const empty=workspace();empty.carts[shopper].items=[];assert.throws(()=>prepare(empty));
 const inactive=workspace();inactive.products[0].status='archived';assert.throws(()=>prepare(inactive));
 const coupon=workspace();coupon.carts[shopper].couponCode='INVALID';assert.throws(()=>prepare(coupon));
});
test('duplicate requests and different keys for the same checkout reuse one order number',()=>{
 const first=prepare();const duplicate=prepare(first.data);assert.equal(duplicate.order.id,first.order.id);assert.equal(duplicate.data.orders.length,1);assert.equal(duplicate.create,false);
 const anotherKey=prepare(first.data,'test-checkout-0002');assert.equal(anotherKey.order.id,first.order.id);assert.equal(anotherKey.create,false);
});
test('changed bag cannot reuse an earlier checkout request ID',()=>{
 const first=prepare();first.data.carts[shopper].items[0].quantity=1;assert.throws(()=>prepare(first.data),{status:409});
});
test('different shoppers can prepare active products without inventory reservations',()=>{
 const first=prepare(workspace(0));const data={...first.data,carts:{...first.data.carts,[other]:{...first.data.carts[shopper]}}};
 const next=preparePayment(data,other,{...customer,uid:'another'},{requestId:'other-checkout-0001',checkoutDetails:address},now);
 assert.equal(next.create,true);assert.notEqual(next.order.id,first.order.id);assert.equal(next.order.payment.reservedUntil,0);
});
test('only a captured payment on a fully paid matching gateway order finalizes and clears purchased items',()=>{
 const first=prepare();const authorized=applyGatewayPayment(first.data,first.order.id,remote(first.order,'attempted'),payment(first.order,'authorized'),'evt-auth',now);
 assert.equal(authorized.order.payment.status,'authorized');assert.equal(authorized.data.products[0].variants[0].stock,undefined);assert.equal(authorized.data.carts[shopper].items.length,1);
 const captured=applyGatewayPayment(authorized.data,first.order.id,remote(first.order,'paid'),payment(first.order),'evt-paid',now);
 assert.equal(captured.order.payment.status,'captured');assert.equal(captured.order.payment.cartFinalized,true);assert.equal(captured.data.products[0].variants[0].stock,undefined);assert.equal(captured.data.carts[shopper].items.length,0);assert.ok(validOrder(captured.order));
});
test('wrong amount, INR currency, order association, or unconfirmed capture is rejected without finalizing the cart',()=>{
 const {data,order}=prepare();
 for(const patch of [{amount:1},{currency:'USD'},{order_id:'order_Attacker'},{captured:false}])assert.throws(()=>applyGatewayPayment(data,order.id,remote(order,'paid'),{...payment(order),...patch}));
 assert.throws(()=>applyGatewayPayment(data,order.id,remote(order),payment(order)));
 assert.throws(()=>attachGatewayOrder(data,order.id,{...remote(order),amount:1}));assert.equal(data.products[0].variants[0].stock,undefined);
});
test('repeated capture callbacks and older failed or authorized events cannot clear the bag twice or downgrade paid',()=>{
 const first=prepare();let changed=applyGatewayPayment(first.data,first.order.id,remote(first.order,'paid'),payment(first.order),'evt-paid',now);
 for(const status of ['captured','failed','authorized'])changed=applyGatewayPayment(changed.data,first.order.id,remote(first.order,'paid'),payment(first.order,status),'evt-'+status,now);
 assert.equal(changed.data.products[0].variants[0].stock,undefined);assert.equal(changed.order.payment.status,'captured');assert.equal(changed.order.payment.razorpayPaymentId,'pay_Test123');
});
test('late capture ignores legacy inventory values and finalizes only after verification',()=>{
 const first=prepare(workspace(0));first.data.products[0].variants[0].stock=0;
 const changed=applyGatewayPayment(first.data,first.order.id,remote(first.order,'paid'),payment(first.order),'evt-late',now+3600000);
 assert.equal(changed.order.payment.status,'captured');assert.equal(changed.order.payment.issue,undefined);assert.equal(changed.order.payment.cartFinalized,true);assert.equal(changed.data.carts[shopper].items.length,0);
 assert.equal(changed.data.products[0].variants[0].stock,0);assert.doesNotThrow(()=>adminChange(changed.data,{action:'orderStatus',id:first.order.id,status:'Shipped'}));
});
test('capturing an order preserves quantities added to the cart after opening Checkout',()=>{
 const first=prepare();first.data.carts[shopper].items[0].quantity=4;
 const changed=applyGatewayPayment(first.data,first.order.id,remote(first.order,'paid'),payment(first.order),'evt-paid',now);
 assert.equal(changed.data.carts[shopper].items[0].quantity,2);
});
test('payment lookup is scoped to shopper AND authenticated customer',()=>{
 const first=prepare();assert.throws(()=>ownedPayment(first.data,other,customer,first.order.id),{status:404});assert.throws(()=>ownedPayment(first.data,shopper,{...customer,uid:'different'},first.order.id),{status:404});
});
test('signatures verify exact raw bodies; invalid length, signature, modified bytes and wrong secret fail',()=>{
 const raw='{"test": true}',secret='test-signing-secret';const signature=createHmac('sha256',secret).update(raw).digest('hex');
 assert.equal(validRazorpaySignature(raw,signature,secret),true);assert.equal(validRazorpaySignature('{"test":true}',signature,secret),false);assert.equal(validRazorpaySignature(raw,'bad',secret),false);assert.equal(validRazorpaySignature(raw,signature,'wrong'),false);assert.equal(validRazorpaySignature(raw,undefined,secret),false);
});
test('order creation and refresh retries reuse the same Razorpay order',async()=>{
 const f=serviceFixture();const first=await f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address});const second=await f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address});assert.equal(first.id,second.id);assert.equal(f.calls,1);assert.equal(f.state.orders.length,1);
});
test('uncertain network response recovers by receipt without a second create POST',async()=>{
 const f=serviceFixture();const create=f.gateway.createOrder;f.gateway.createOrder=async input=>{await create(input);throw new Error('network timeout');};
 await assert.rejects(f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address}),{status:503});
 assert.equal(f.state.orders[0].payment.creation,'unknown');
 const recovered=await f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address});assert.equal(recovered.payment.razorpayOrderId,'order_Test123');assert.equal(f.calls,1);
});
test('concurrent duplicate submissions create one external order',async()=>{
 const f=serviceFixture();await Promise.allSettled([f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address}),f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address})]);assert.equal(f.calls,1);assert.equal(f.state.orders.length,1);
});
test('callback requires the server order ID and signature and confirms real capture through gateway',async()=>{
 const f=serviceFixture();const order=await f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address});f.setPayment('captured');
 const secret='test-secret',signature=createHmac('sha256',secret).update('order_Test123|pay_Test123').digest('hex');
 await assert.rejects(f.service.verify(shopper,customer,{internalOrderId:order.id,razorpay_order_id:'order_Test123',razorpay_payment_id:'pay_Test123',razorpay_signature:'0'.repeat(64)},secret));
 assert.equal(f.state.products[0].variants[0].stock,undefined);
 const verified=await f.service.verify(shopper,customer,{internalOrderId:order.id,razorpay_order_id:'order_Test123',razorpay_payment_id:'pay_Test123',razorpay_signature:signature},secret);assert.equal(verified.payment.status,'captured');assert.equal(f.state.products[0].variants[0].stock,undefined);
 const refreshed=await f.service.status(shopper,customer,order.id);assert.equal(refreshed.payment.status,'captured');assert.equal(f.state.products[0].variants[0].stock,undefined);
});
test('failed payments and closing Checkout preserve cart, customer details and the order for retry',async()=>{
 const f=serviceFixture();const order=await f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address});f.setPayment('failed');
 assert.equal((await f.service.status(shopper,customer,order.id)).payment.status,'failed');
 const cancelled=await f.service.cancel(shopper,customer,order.id);assert.equal(cancelled.payment.status,'failed');assert.deepEqual(cancelled.checkoutDetails,address);assert.equal(f.state.products[0].variants[0].stock,undefined);assert.equal(f.state.carts[shopper].items.length,1);
 await f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address});assert.equal(f.calls,1);
});
test('webhooks process duplicate and delayed events safely, and recover an abandoned browser checkout',async()=>{
 const f=serviceFixture();const order=await f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address});f.setPayment('captured');
 const event={event:'payment.captured',payload:{payment:{entity:{id:'pay_Test123',order_id:'order_Test123'}}}};
 assert.deepEqual(await f.service.webhook(event,'evt-capture'),{processed:true});assert.deepEqual(await f.service.webhook(event,'evt-capture'),{duplicate:true});
 await f.service.webhook({...event,event:'payment.failed'},'evt-late-failure');await f.service.webhook({event:'order.paid',payload:{order:{entity:{id:'order_Test123'}}}},'evt-order-paid');
 assert.equal(f.state.orders.find(o=>o.id===order.id).payment.status,'captured');assert.equal(f.state.products[0].variants[0].stock,undefined);
});
test('webhook processing failures propagate for retry instead of acknowledging lost work',async()=>{
 const f=serviceFixture();await f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address});f.gateway.fetchOrder=async()=>{throw new Error('temporary failure');};await assert.rejects(f.service.webhook({event:'order.paid',payload:{order:{entity:{id:'order_Test123'}}}},'evt-retry'));
});
test('test, pending, failed, cancelled and imported legacy orders contribute no business revenue',()=>{
 const first=prepare();for(const status of ['pending','failed','authorized','captured','cancelled'])assert.equal(paidRevenue([{...first.order,payment:{...first.order.payment,status}}]),0);
 assert.equal(paidRevenue([{...first.order,payment:undefined}]),0);
});
test('untrusted legacy imports cannot manufacture captured payment records',()=>{
 const first=prepare();const order=applyGatewayPayment(first.data,first.order.id,remote(first.order,'paid'),payment(first.order),'evt-forged',now).order;const changed=adminChange(workspace(),{action:'importWorkspace',orders:[order],coupons:[],banner:{heading:'Legacy',description:'Legacy copy',cta:'Shop',destination:'/products'}});assert.equal(changed.orders[0].payment,undefined);
});

test('retry after a lost callback reconciles capture instead of opening another paid order',async()=>{
 const f=serviceFixture();await f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address});f.setPayment('captured');
 const result=await f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address});assert.equal(result.payment.status,'captured');assert.equal(f.calls,1);assert.equal(f.state.products[0].variants[0].stock,undefined);
});
test('a capture webhook retries when the gateway has not exposed its final capture state yet',async()=>{
 const f=serviceFixture();await f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address});f.setPayment('authorized');
 await assert.rejects(f.service.webhook({event:'order.paid',payload:{order:{entity:{id:'order_Test123'}}}},'evt-too-early'),{status:503});
 f.setPayment('captured');await f.service.webhook({event:'order.paid',payload:{order:{entity:{id:'order_Test123'}}}},'evt-too-early');assert.equal(f.state.orders[0].payment.status,'captured');assert.equal(f.state.products[0].variants[0].stock,undefined);
});

const {readPaymentReference}=require('/tmp/aerovate-payment-tests/lib/payment-recovery.js');
test('receipts cannot reappear for a new bag; current capture preserves items added during payment',()=>{
 const {visiblePaymentOrder}=require('/tmp/aerovate-payment-tests/lib/payment-recovery.js');
 const first=prepare();
 const paid=applyGatewayPayment(first.data,first.order.id,remote(first.order,'paid'),payment(first.order),'evt-receipt',now).order;
 const cart=[{slug:source.slug,variantId:source.variants[0].id,quantity:1}];
 assert.equal(visiblePaymentOrder(paid,customer.uid,cart,null),null);
 assert.equal(visiblePaymentOrder(paid,customer.uid,cart,{orderId:paid.id,cartKey:'[]'}),null);
 assert.equal(visiblePaymentOrder(paid,customer.uid,cart,{orderId:'SW999999',cartKey:JSON.stringify(cart)}),null);
 assert.equal(visiblePaymentOrder(paid,customer.uid,[],null),paid);
 assert.equal(visiblePaymentOrder(paid,customer.uid,cart,{orderId:paid.id,cartKey:JSON.stringify(cart)}),paid);
 assert.equal(visiblePaymentOrder(paid,'another-user',[],null),null);
 assert.equal(visiblePaymentOrder(first.order,customer.uid,cart,null),first.order);
});
test('refresh resumes pending payments; a new bag does not reopen an old paid receipt',()=>{
 const pending=JSON.stringify({uid:customer.uid,requestId:'test-checkout-0001',internalOrderId:'SW000001'});
 assert.ok(readPaymentReference(pending,customer.uid,true));
 const completed=JSON.stringify({...JSON.parse(pending),completed:true});
 assert.ok(readPaymentReference(completed,customer.uid,false));assert.equal(readPaymentReference(completed,customer.uid,true),null);
 assert.equal(readPaymentReference(pending,'another-customer'),null);assert.equal(readPaymentReference('{',customer.uid),null);
});

test('closing Checkout without a payment attempt records cancellation and retains its cart',async()=>{
 const f=serviceFixture();const order=await f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address});
 const cancelled=await f.service.cancel(shopper,customer,order.id);assert.equal(cancelled.payment.status,'cancelled');assert.equal(cancelled.payment.reservedUntil,0);assert.equal(f.state.products[0].variants[0].stock,undefined);assert.equal(f.state.carts[shopper].items.length,1);
});

test('a second purchase of the exact same items creates a fresh unpaid order',()=>{
 const first=prepare();
 const paid=applyGatewayPayment(first.data,first.order.id,remote(first.order,'paid'),payment(first.order),'evt-paid',now);
 const product=paid.data.products[0];
 const refilled=cartChange(paid.data,shopper,{action:'set',slug:product.slug,variantId:product.variants[0].id,quantity:2,requestId:'second-cart-0001'},now+1000).data;
 const next=preparePayment(refilled,shopper,customer,{requestId:'second-payment-0001',checkoutDetails:address},now+2000);
 assert.notEqual(next.order.id,first.order.id);assert.equal(next.order.payment.status,'pending');assert.equal(next.create,true);assert.equal(next.data.carts[shopper].items[0].quantity,2);
});
test('checkout rotates completed request IDs even when products and address match, and safely reuses pending retries',()=>{
 const {checkoutRequest}=require('/tmp/aerovate-payment-tests/lib/payment-recovery.js');
 const prior={key:'same-cart-and-address',id:'old-payment-id'};
 assert.equal(checkoutRequest(prior,prior.key,true,()=> 'new-payment-id').id,'new-payment-id');
 assert.equal(checkoutRequest(prior,prior.key,false,()=> 'new-payment-id').id,'old-payment-id');
 assert.equal(checkoutRequest(prior,'changed-address',false,()=> 'new-payment-id').id,'new-payment-id');
 assert.equal(checkoutRequest({key:'',id:'recovered-id'},prior.key,false,()=> 'new-id').id,'recovered-id');
});

test('a fresh request replaces an outdated price quote instead of repeatedly reusing it',()=>{
 const first=prepare();
 const changed={...first.data,products:first.data.products.map(p=>({...p,price:150}))};
 assert.throws(()=>preparePayment(changed,shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address},now+1000),{status:409});
 const fresh=preparePayment(changed,shopper,customer,{requestId:'new-price-checkout',checkoutDetails:address},now+1000);
 assert.equal(fresh.create,true);assert.notEqual(fresh.order.id,first.order.id);assert.equal(fresh.order.lines[0].unitPrice,150);
 assert.equal(fresh.order.payment.amount,34900);
 const retry=preparePayment(fresh.data,shopper,customer,{requestId:'another-retry-key',checkoutDetails:address},now+2000);
 assert.equal(retry.create,false);assert.equal(retry.order.id,fresh.order.id);
});
const {changeAddresses,readAddressBooks}=require('/tmp/aerovate-payment-tests/lib/customer-addresses.js');
test('addresses can be saved, edited, deleted, deduplicated and preserved across database reads',()=>{
 const key='a'.repeat(64);let books=changeAddresses({},key,{action:'save',details:address},'address-0001');
 books=changeAddresses(books,key,{action:'save',details:address},'address-0002');assert.equal(books[key].entries.length,1);
 books=changeAddresses(books,key,{action:'save',id:'address-0001',details:{...address,address:'New street 2'}},'unused-id');assert.equal(books[key].entries[0].details.address,'New street 2');
 const data=readCommerce({...workspace(),customerAddresses:books});assert.deepEqual(data.customerAddresses,books);
 assert.equal('customerAddresses' in require('/tmp/aerovate-payment-tests/lib/cloud-commerce.js').shopperState(data,shopper),false);
 books=changeAddresses(books,key,{action:'delete',id:'address-0001'},'unused-id');assert.deepEqual(books[key].entries,[]);
 // Firebase removes empty arrays; the initialization marker prevents deleted legacy addresses reappearing.
 assert.deepEqual(readAddressBooks({[key]:{initialized:true}}),books);
});
test('address mutation is isolated to the authenticated account and rejects invalid input',()=>{
 const key='a'.repeat(64),otherKey='b'.repeat(64);
 const books=changeAddresses({},key,{action:'save',details:address},'address-0001');
 assert.throws(()=>changeAddresses(books,otherKey,{action:'save',id:'address-0001',details:address},'unused-id'),{status:404});
 assert.throws(()=>changeAddresses(books,otherKey,{action:'delete',id:'address-0001'},'unused-id'),{status:404});
 assert.throws(()=>changeAddresses(books,key,{action:'save',details:{...address,postalCode:'123'}},'address-0002'));
 assert.deepEqual(books[key].entries[0].details,address);
 assert.throws(()=>readAddressBooks({badKey:[]}));
});

test('signed capture verification fetches order and payment in parallel without redundant gateway requests',async()=>{
 const f=serviceFixture();const order=await f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address});f.setPayment('captured');
 const fetchOrder=f.gateway.fetchOrder,fetchPayment=f.gateway.fetchPayment;
 let started=0,orderReads=0,paymentReads=0,listReads=0,release;
 const bothStarted=new Promise(resolve=>{release=resolve;});
 const rendezvous=async()=>{if(++started===2)release();await bothStarted;};
 f.gateway.fetchOrder=async id=>{orderReads++;await rendezvous();return fetchOrder(id);};
 f.gateway.fetchPayment=async id=>{paymentReads++;await rendezvous();return fetchPayment(id);};
 f.gateway.orderPayments=async()=>{listReads++;throw new Error('A signed capture should not need a payment listing.');};
 const secret='test-secret',signature=createHmac('sha256',secret).update('order_Test123|pay_Test123').digest('hex');
 const verified=await f.service.verify(shopper,customer,{internalOrderId:order.id,razorpay_order_id:'order_Test123',razorpay_payment_id:'pay_Test123',razorpay_signature:signature},secret);
 assert.equal(verified.payment.status,'captured');assert.equal(orderReads,1);assert.equal(paymentReads,1);assert.equal(listReads,0);assert.equal(f.state.products[0].variants[0].stock,undefined);
});
test('fast capture verification refreshes a lagging order response and keeps amount validation',async()=>{
 const f=serviceFixture();const order=await f.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address});f.setPayment('captured');
 const fetchOrder=f.gateway.fetchOrder;let orderReads=0;
 f.gateway.fetchOrder=async id=>++orderReads===1?{...await fetchOrder(id),status:'attempted',amount_paid:0}:fetchOrder(id);
 const secret='test-secret',input={internalOrderId:order.id,razorpay_order_id:'order_Test123',razorpay_payment_id:'pay_Test123',razorpay_signature:createHmac('sha256',secret).update('order_Test123|pay_Test123').digest('hex')};
 assert.equal((await f.service.verify(shopper,customer,input,secret)).payment.status,'captured');assert.equal(orderReads,2);
 const wrong=serviceFixture();const otherOrder=await wrong.service.create(shopper,customer,{requestId:'test-checkout-0001',checkoutDetails:address});wrong.setPayment('captured');
 const fetchPayment=wrong.gateway.fetchPayment;wrong.gateway.fetchPayment=async id=>({...await fetchPayment(id),amount:1});
 await assert.rejects(wrong.service.verify(shopper,customer,{...input,internalOrderId:otherOrder.id},secret));assert.equal(wrong.state.products[0].variants[0].stock,undefined);assert.equal(wrong.state.carts[shopper].items.length,1);
});

test('legacy captured receipts remain finalized after the inventory migration',()=>{
 const first=prepare(workspace(0));const paid=applyGatewayPayment(first.data,first.order.id,remote(first.order,'paid'),payment(first.order));
 const legacy=structuredClone(paid.data);const p=legacy.orders[0].payment;p.stockDeducted=p.cartFinalized;delete p.cartFinalized;
 const restored=readCommerce(legacy);assert.equal(restored.orders[0].payment.cartFinalized,true);assert.equal(restored.orders[0].payment.stockDeducted,undefined);assert.ok(validOrder(restored.orders[0]));
 const product=restored.products[0];const added=cartChange(restored,shopper,{action:'set',slug:product.slug,variantId:product.variants[0].id,quantity:3,requestId:'after-legacy-payment'},now).data;
 const replay=applyGatewayPayment(added,first.order.id,remote(first.order,'paid'),payment(first.order));assert.equal(replay.data.carts[shopper].items[0].quantity,3);
});
test('zero-stock legacy products can be purchased but archived products and missing colour IDs are rejected',()=>{
 const data=workspace(0);assert.equal(prepare(data).order.payment.status,'pending');
 const archived=structuredClone(data);archived.products[0].status='archived';assert.throws(()=>prepare(archived));
 const missing=structuredClone(data);missing.carts[shopper].items[0].variantId='not-a-saved-color';assert.throws(()=>prepare(missing));
});

test('captured payments queue durable email status and observer failures cannot fail payment',async()=>{
 const observed=[];const f=serviceFixture(workspace(),order=>{observed.push(order.id);throw new Error('Email scheduler unavailable');});
 const pending=await f.service.create(shopper,customer,{requestId:'test-email-0001',checkoutDetails:address});assert.equal(pending.notification,undefined);
 f.setPayment('captured');const paid=await f.service.status(shopper,customer,pending.id);assert.equal(paid.notification.status,'pending');assert.equal(paid.payment.status,'captured');
 const event={event:'payment.captured',payload:{payment:{entity:{id:'pay_Test123',order_id:'order_Test123'}}}};
 await f.service.webhook(event,'evt-email');const count=observed.length;assert.deepEqual(await f.service.webhook(event,'evt-email'),{duplicate:true});assert.equal(observed.length,count+1);
});
