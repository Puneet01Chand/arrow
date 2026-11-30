import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {orderNotifications,NotificationFailure}=require('/tmp/aerovate-payment-tests/lib/order-notifications.js');
const {orderEmail}=require('/tmp/aerovate-payment-tests/lib/order-email-template.js');
const {readCommerce,shopperState}=require('/tmp/aerovate-payment-tests/lib/cloud-commerce.js');
function fixture(){
 let time=1770000000000,token=0,state=readCommerce({version:1,products:[]});
 const order={id:'SW000001',customer:'Test Customer',customerAccount:{uid:'test-user',name:'Test Customer',email:'customer@example.com'},checkoutDetails:{firstName:'Test',lastName:'Customer',phone:'+919876543210',country:'India',address:'Private test street',city:'Delhi',region:'Delhi',postalCode:'110001'},createdAt:'2026-11-20T10:00:00.000Z',status:'Processing',lines:[{name:'Tour Grips',variant:'Black',quantity:2,unitPrice:100}],subtotal:200,discount:0,deliveryFee:49,total:249,payment:{provider:'razorpay',mode:'test',status:'captured',amount:24900,currency:'INR',requestId:'notification-test',fingerprint:'a'.repeat(64),creation:'ready',updatedAt:'2026-11-20T10:00:00.000Z',reservedUntil:0,cartFinalized:true,capturedAt:'2026-11-20T10:00:00.000Z',razorpayOrderId:'order_Test1',razorpayPaymentId:'pay_Test1',items:[{slug:'test-product',variantId:'black',quantity:2}]},notification:{status:'pending',attempts:0}};
 state.orders=[order];state.owners[order.id]='a'.repeat(32);
 const messages=[],accepted=new Map(),logs=[];
 let failSave=false,failSend,config=true;
 const store={read:async()=>structuredClone(state),transact:async change=>{const changed=change(structuredClone(state));if(failSave&&changed.data.orders[0]?.notification?.status==='sent'){failSave=false;throw new Error('Write interrupted');}state=structuredClone(changed.data);return changed;}};
 const sender={envelope:()=>{if(!config)throw new Error('Missing config');return {from:'SKYWARRIOR <onboarding@resend.dev>',to:'skywarriorssports@gmail.com',siteUrl:'https://skywarriors.vercel.app'};},send:async(message,key)=>{
  messages.push({message,key});if(failSend)await failSend(message,key);
  if(!accepted.has(key))accepted.set(key,`email-${accepted.size+1}`);
  return accepted.get(key);
 }};
 const notify=orderNotifications(store,sender,{now:()=>time,token:()=>`token-${++token}`,log:code=>logs.push(code)});
 return {notify,store,messages,accepted,logs,get order(){return state.orders[0];},get state(){return state;},advance:ms=>{time+=ms;},setFailure:value=>{failSend=value;},setConfig:value=>{config=value;},failSave:()=>{failSave=true;}};
}
test('one captured order sends correct branded content and persists accepted email metadata',async()=>{
 const f=fixture();assert.equal((await f.notify('SW000001')).status,'sent');assert.equal(f.messages.length,1);
 const {message,key}=f.messages[0];assert.equal(message.to,'skywarriorssports@gmail.com');assert.equal(key,'aerovate/order-v1/SW000001');
 for(const text of ['SW000001','TEST MODE','Test Customer','customer@example.com','Tour Grips','Quantity: 2','249.00','Razorpay','captured','IST'])assert.ok(message.text.includes(text),text);
 assert.ok(message.text.includes('Private test street'));assert.ok(message.text.includes('+91 9876543210'));assert.match(message.html,/https:\/\/skywarriors.vercel.app\/admin\/orders\?order=SW000001/);assert.equal(message.subject,'[TEST MODE] New order received (#SW000001)');
 assert.match(message.html,/#0d0d0d/);assert.match(message.html,/#a6ce39/);assert.doesNotMatch(message.html,/#5397df|#2669b5/);assert.match(message.html,/max-width:640px/);
 assert.equal(f.order.notification.resendId,'email-1');assert.ok(f.order.notification.sentAt);assert.equal(f.order.notification.status,'sent');
 assert.equal(readCommerce(f.state).orders[0].notification.status,'sent');
 assert.equal(shopperState(f.state,'a'.repeat(32)).orders[0].notification,undefined);
});
test('concurrent callbacks and repeated webhooks cannot send a second notification',async()=>{
 const f=fixture();await Promise.all(Array.from({length:20},()=>f.notify('SW000001')));await f.notify('SW000001');assert.equal(f.accepted.size,1);assert.equal(f.messages.length,1);
});
test('abandoned, failed, authorized, unfinalized, legacy and flagged orders do not send',async()=>{
 for(const status of ['pending','failed','authorized','cancelled']){const f=fixture();f.order.payment.status=status;assert.equal((await f.notify('SW000001')).status,'skipped');assert.equal(f.messages.length,0);}
 for(const change of [order=>{delete order.payment;},order=>{order.payment.cartFinalized=false;},order=>{order.payment.issue='duplicate_payment';}]){const f=fixture();change(f.order);await f.notify('SW000001');assert.equal(f.messages.length,0);}
});
test('provider rejection persists failure, respects backoff and can safely retry',async()=>{
 const f=fixture();f.setFailure(()=>{throw new NotificationFailure('resend_403',true);});assert.equal((await f.notify('SW000001')).status,'failed');assert.equal(f.order.notification.status,'failed');assert.equal(f.order.notification.sentAt,undefined);
 assert.equal((await f.notify('SW000001')).status,'pending');assert.equal(f.messages.length,1);
 f.advance(61_000);f.setFailure(undefined);await f.notify('SW000001');assert.equal(f.order.notification.status,'sent');assert.equal(f.accepted.size,1);assert.equal(f.order.payment.status,'captured');
});
test('acceptance followed by a lost Firebase acknowledgement reuses the provider key',async()=>{
 const f=fixture();f.failSave();assert.equal((await f.notify('SW000001')).status,'failed');assert.equal(f.order.notification.status,'pending');assert.equal(f.accepted.size,1);
 f.advance(121_000);await f.notify('SW000001');assert.equal(f.order.notification.status,'sent');assert.equal(f.messages.length,2);assert.equal(f.accepted.size,1);
 assert.deepEqual(f.messages[0],f.messages[1]);
});
test('uncertain sends are not retried outside the safe idempotency window',async()=>{
 const f=fixture();f.setFailure(()=>{throw new Error('timeout');});await f.notify('SW000001');f.advance(23*60*60*1000+1);assert.equal((await f.notify('SW000001')).status,'review');assert.equal(f.messages.length,1);
});
test('missing config fails only email and can recover after configuration is fixed',async()=>{
 const f=fixture();f.setConfig(false);await f.notify('SW000001');assert.equal(f.order.notification.status,'failed');assert.equal(f.order.payment.status,'captured');assert.equal(f.messages.length,0);
 f.setConfig(true);f.advance(61_000);await f.notify('SW000001');assert.equal(f.order.notification.status,'sent');
});
test('HTML escapes customer and product names',()=>{
 const f=fixture();f.order.lines[0].name='<script>alert(1)</script>';f.order.checkoutDetails.firstName='<img src=x>';
 const message=orderEmail(f.order);assert.ok(!message.html.includes('<script>'));assert.ok(!message.html.includes('<img src=x>'));assert.match(message.html,/&lt;script&gt;/);
});
test('a later definite rejection cannot reset an earlier uncertain delivery window',async()=>{
 const f=fixture();f.setFailure(()=>{throw new Error('timeout');});await f.notify('SW000001');const first=f.order.notification.firstAttemptAt;
 f.advance(61_000);f.setFailure(()=>{throw new NotificationFailure('resend_403',true);});await f.notify('SW000001');assert.equal(f.order.notification.firstAttemptAt,first);
 f.advance(23*60*60*1000);assert.equal((await f.notify('SW000001')).status,'review');assert.equal(f.messages.length,2);
});

test('pre-redesign uncertain sends retain the exact legacy template on retry',async()=>{
 const f=fixture();f.order.notification={status:'pending',attempts:1,firstAttemptAt:1770000000000,leaseUntil:0,envelope:{from:'Sky Warriors Orders <onboarding@resend.dev>',to:'skywarriorssports@gmail.com'}};
 await f.notify('SW000001');assert.equal(f.order.notification.templateVersion,1);assert.match(f.messages[0].message.html,/#A6CE39/);assert.ok(!f.messages[0].message.text.includes('Private test street'));
});
test('new template includes actual subtotal, discount, shipping and tax wording',()=>{
 const f=fixture();f.order.discount=20;f.order.total=229;
 const message=orderEmail(f.order,{orderUrl:'https://skywarriors.vercel.app/admin/orders'});
 for(const value of ['Subtotal: ₹200.00','Discount: −₹20.00','Shipping: ₹49.00','Tax: Included in prices','Total: ₹229.00'])assert.ok(message.text.includes(value),value);
 assert.ok(!message.text.includes('2-4 Business Days'));
 assert.match(message.html,/max-width:480px/);
});

test('in-flight version 2 notifications keep their original admin URL',async()=>{
 const f=fixture();f.order.notification={status:'pending',attempts:1,templateVersion:2,firstAttemptAt:1770000000000,leaseUntil:0,envelope:{from:'SKYWARRIOR <onboarding@resend.dev>',to:'skywarriorssports@gmail.com',siteUrl:'https://skywarriors.vercel.app'}};
 await f.notify('SW000001');assert.equal(f.order.notification.templateVersion,2);assert.match(f.messages[0].message.html,/href="https:\/\/skywarriors.vercel.app\/admin\/orders"/);assert.ok(!f.messages[0].message.html.includes('?order='));
});

test('in-flight v3 email retries retain their original layout while new sends use v4 branding',async()=>{
 const f=fixture();f.order.notification={status:'pending',attempts:1,templateVersion:3,firstAttemptAt:1770000000000,leaseUntil:0,envelope:{from:'SKYWARRIOR <onboarding@resend.dev>',to:'skywarriorssports@gmail.com',siteUrl:'https://skywarriors.vercel.app'}};
 await f.notify('SW000001');assert.equal(f.order.notification.templateVersion,3);assert.match(f.messages[0].message.html,/#5397df/);assert.match(f.messages[0].message.html,/orders\?order=SW000001/);
 const fresh=fixture();await fresh.notify('SW000001');assert.equal(fresh.order.notification.templateVersion,4);assert.doesNotMatch(fresh.messages[0].message.html,/#5397df/);assert.match(fresh.messages[0].message.html,/#a6ce39/);
});

function customerFixture(){
 const f=fixture();let time=1770000000000,seq=0,reject,bodyVersion=1;const sent=[];
 const sender={envelope:recipient=>({from:'Orders <orders@example.com>',to:recipient}),send:async(message,key)=>{sent.push({message,key});if(reject)throw new Error('Uncertain transport');return 'customer-email-1';}};
 const notify=orderNotifications(f.store,sender,{now:()=>time,token:()=>`customer-${++seq}`,audience:'customer',message:async order=>({subject:`Receipt ${order.id}`,text:`${order.customer} ${order.status}`,html:`<p>Receipt ${bodyVersion}</p>`,attachments:[{filename:`Receipt-${order.id}.pdf`,content:Buffer.from('%PDF-1.7 receipt').toString('base64'),contentType:'application/pdf'}]})});
 return {f,notify,sent,advance:()=>time+=61000,fail:value=>reject=value,changeTemplate:()=>bodyVersion++};
}
test('customer receives one PDF email independently of the team notification',async()=>{
 const c=customerFixture();await c.f.notify('SW000001');assert.equal((await c.notify('SW000001')).status,'sent');assert.equal(c.sent[0].message.to,'customer@example.com');assert.equal(c.sent[0].key,'aerovate/customer-receipt-v1/SW000001');assert.equal(Buffer.from(c.sent[0].message.attachments[0].content,'base64').subarray(0,4).toString(),'%PDF');assert.equal(c.f.order.customerNotification.status,'sent');assert.equal(c.f.order.notification.status,'sent');await c.notify('SW000001');assert.equal(c.sent.length,1);assert.equal(c.f.messages.length,1);
 assert.equal(shopperState(c.f.state,'a'.repeat(32)).orders[0].customerNotification,undefined);
});
test('customer receipts require captured, finalized payments without issues',async()=>{
 for(const alter of [o=>o.payment.status='pending',o=>o.payment.status='authorized',o=>o.payment.cartFinalized=false,o=>o.payment.issue='duplicate_payment',o=>delete o.customerAccount,o=>o.status='Cancelled']){const c=customerFixture();alter(c.f.order);assert.equal((await c.notify('SW000001')).status,'skipped');assert.equal(c.sent.length,0);}
});
test('customer retry freezes recipient and receipt data after an uncertain send',async()=>{
 const c=customerFixture();c.fail(true);assert.equal((await c.notify('SW000001')).status,'failed');c.f.order.status='Delivered';c.f.order.customerAccount.email='changed@example.com';c.f.order.customer='Changed name';c.advance();c.fail(false);assert.equal((await c.notify('SW000001')).status,'sent');assert.deepEqual(c.sent[0],c.sent[1]);assert.equal(c.sent[1].message.to,'customer@example.com');
});
test('changed receipt bytes block uncertain retries instead of sending a different payload',async()=>{
 const c=customerFixture();c.fail(true);await c.notify('SW000001');c.advance();c.fail(false);c.changeTemplate();assert.equal((await c.notify('SW000001')).code,'receipt_changed');assert.equal(c.sent.length,1);c.advance();assert.equal((await c.notify('SW000001')).status,'review');
});
test('the background scheduler runs both channels even after the team email was sent',async()=>{
 const {readFileSync}=await import('node:fs');const {runInNewContext}=await import('node:vm');const ts=require('typescript');let callback;const audiences=[];
 const sandbox={exports:{},console,require:key=>key==='server-only'?{}:key==='next/server'?{after:fn=>callback=fn}:key==='node:crypto'?{randomUUID:()=>''}:key==='./firebase-workspace'?{getWorkspace(){},transactWorkspace(){}}:key==='./order-notifications'?{notificationEligible:()=>true,orderNotifications:(_store,_sender,opts)=>async()=>{audiences.push(opts.audience??'team');return {status:'sent'};}}:key==='./customer-receipt-message'?{customerReceiptMessage(){}}:{resendOrderSender:{}}};
 runInNewContext(ts.transpileModule(readFileSync('src/lib/firebase-order-notifications.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,sandbox);sandbox.exports.scheduleOrderNotification({id:'SW000001',notification:{status:'sent'}});await callback();assert.deepEqual(audiences.sort(),['customer','team']);
});
