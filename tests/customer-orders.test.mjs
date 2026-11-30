import test from 'node:test';
import assert from 'node:assert/strict';
import Module, {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const original=Module._load;
const root='/tmp/aerovate-auth-tests';
const claims={uid:'google-user',name:'Court Player',email:'player@example.test',email_verified:true,firebase:{sign_in_provider:'google.com'}};
const other={...claims,uid:'other-user',email:'other@example.test'};
let identity=claims,workspaceReads=0,pdfOrders=[];
const sdk={verifySessionCookie:async(cookie,revoked)=>{assert.equal(revoked,true);if(cookie!=='firebase-signed-customer-cookie')throw Error('invalid session');return identity;}};
const details={firstName:'Court',lastName:'Player',phone:'+919876543210',country:'India',address:'1 Test street',city:'Delhi',region:'Delhi',postalCode:'110001'};
const payment=(status,extra={})=>({provider:'razorpay',mode:'test',status,amount:22800,currency:'INR',requestId:'request-0001',fingerprint:'f'.repeat(64),items:[{slug:'ar-no-3',variantId:'speed-77',quantity:1}],creation:'ready',razorpayOrderId:'order_Secret1',razorpayPaymentId:'pay_Secret1',updatedAt:'2026-11-20T10:00:00.000Z',reservedUntil:0,cartFinalized:status==='captured',...(status==='captured'?{capturedAt:'2026-11-20T10:01:00.000Z'}:{}),events:['payment.captured'],...extra});
const order=(id,uid,status,createdAt,extra={})=>({id,customer:'Court Player',customerAccount:{uid,name:'Court Player',email:`${uid}@example.test`},checkoutDetails:details,createdAt,status:'Processing',lines:[{name:'AR No. 3 · 12 pcs',variant:'Speed 77',quantity:1,unitPrice:179}],subtotal:179,discount:0,deliveryFee:49,total:228,payment:payment(status),notification:{status:'sent',attempts:1},...extra});
const orders=[
  order('AR000001','google-user','captured','2026-11-20T10:00:00.000Z'),
  order('AR000002','google-user','captured','2026-11-22T10:00:00.000Z',{status:'Shipped',tracking:{number:'TRACK1',carrier:'Delhivery',version:1,updatedAt:'2026-11-23T09:00:00.000Z',notification:{status:'sent'}}}),
  order('AR000003','google-user','pending','2026-11-24T10:00:00.000Z'),
  order('AR000004','google-user','failed','2026-11-24T11:00:00.000Z'),
  order('AR000005','other-user','captured','2026-11-25T10:00:00.000Z'),
  order('AR000006','google-user','authorized','2026-11-26T10:00:00.000Z'),
  {...order('AR000007','google-user','captured','2026-11-19T10:00:00.000Z'),payment:payment('captured',{issue:'duplicate_payment'})},
];
class MockResponse extends Response {
  constructor(body,options){super(JSON.stringify(body),options);}
  static json(body,options){return new MockResponse(body,options);}
}
Module._load=function(name,parent,isMain){
  if(name==='server-only')return {};
  if(name==='next/server')return {NextResponse:MockResponse};
  if(name==='firebase-admin/auth')return {getAuth:()=>sdk};
  if(name==='./firebase-admin'||name==='@/lib/firebase-admin')return {firebaseAdminApp:()=>({})};
  if(name==='@/lib/firebase-workspace')return {getWorkspace:async()=>{workspaceReads++;return {orders};}};
  if(name==='@/lib/order-receipt-pdf')return {receiptPdf:async value=>{pdfOrders.push(value.id);return new Uint8Array([37,80,68,70]);}};
  if(name.startsWith('@/'))return original.call(this,`${root}/${name.slice(2)}.js`,parent,isMain);
  return original.call(this,name,parent,isMain);
};
const {GET}=require(`${root}/app/api/customer/orders/route.js`);
const {GET:receipt}=require(`${root}/app/api/customer/orders/receipt/route.js`);
const request=(cookie,search='')=>({
  nextUrl:new URL(`https://store.example.test/api/customer/orders${search}`),
  cookies:{get:name=>name==='aerovate_customer'&&cookie?{value:cookie}:undefined},
  headers:new Headers(),
});
const signedIn='firebase-signed-customer-cookie';
test.after(()=>{Module._load=original;});

test('orders require a verified Google customer session and never read Firebase without one',async()=>{
  workspaceReads=0;
  for(const cookie of [undefined,'forged','admin-cookie']){
    const response=await GET(request(cookie));
    assert.equal(response.status,401);
    assert.equal((await response.json()).orders,undefined);
  }
  identity={...claims,firebase:{sign_in_provider:'password'}};
  assert.equal((await GET(request(signedIn))).status,401);
  identity={...claims,email_verified:false};
  assert.equal((await GET(request(signedIn))).status,401);
  identity=claims;
  assert.equal(workspaceReads,0);
});

test('a customer sees only their own paid or confirming orders, newest first',async()=>{
  identity=claims;
  const response=await GET(request(signedIn));
  assert.equal(response.status,200);
  assert.equal(response.headers.get('Cache-Control'),'private, no-store');
  const body=await response.json();
  assert.deepEqual(body.orders.map(o=>o.id),['AR000006','AR000002','AR000001','AR000007']);
  identity=other;
  const theirs=await (await GET(request(signedIn))).json();
  assert.deepEqual(theirs.orders.map(o=>o.id),['AR000005']);
  identity=claims;
});

test('orders leave out payment internals, notification logs and the account record',async()=>{
  identity=claims;
  const body=await (await GET(request(signedIn))).json();
  const text=JSON.stringify(body);
  for(const secret of ['order_Secret1','pay_Secret1','fingerprint','request-0001','reservedUntil','notification','customerAccount','events','other-user'])assert.doesNotMatch(text,new RegExp(secret));
  const shipped=body.orders.find(o=>o.id==='AR000002');
  assert.deepEqual(shipped.tracking,{number:'TRACK1',carrier:'Delhivery'});
  assert.equal(shipped.payment,'Paid');
  assert.equal(shipped.lines[0].slug,'ar-no-3');
  assert.deepEqual(shipped.timeline.map(step=>[step.key,step.done]),[['placed',true],['paid',true],['shipped',true],['delivered',false]]);
  const confirming=body.orders.find(o=>o.id==='AR000006');
  assert.equal(confirming.payment,'Awaiting confirmation');
  assert.equal(confirming.receipt,false);
  assert.equal(body.orders.find(o=>o.id==='AR000007').payment,'Needs review');
  assert.equal(body.orders.find(o=>o.id==='AR000007').receipt,false);
});

test('receipts download only for the customer’s own settled orders',async()=>{
  identity=claims;pdfOrders=[];
  const response=await receipt(request(signedIn,'?order=AR000001'));
  assert.equal(response.status,200);
  assert.equal(response.headers.get('Content-Type'),'application/pdf');
  assert.match(response.headers.get('Content-Disposition'),/Receipt-AR000001\.pdf/);
  assert.equal(response.headers.get('Cache-Control'),'private, no-store');
  assert.deepEqual(pdfOrders,['AR000001']);
  // Someone else's order number reads as missing; unpaid and disputed orders have no receipt yet.
  assert.equal((await receipt(request(signedIn,'?order=AR000005'))).status,404);
  assert.equal((await receipt(request(signedIn,'?order=AR000003'))).status,404);
  assert.equal((await receipt(request(signedIn,'?order=AR000006'))).status,409);
  assert.equal((await receipt(request(signedIn,'?order=AR000007'))).status,409);
  assert.equal((await receipt(request(signedIn,'?order=../secrets'))).status,400);
  assert.equal((await receipt(request(undefined,'?order=AR000001'))).status,401);
  assert.deepEqual(pdfOrders,['AR000001']);
});
