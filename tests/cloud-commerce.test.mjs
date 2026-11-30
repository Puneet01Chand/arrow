import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const {readCommerce,shopperState,cartChange,adminChange}=require('/tmp/aerovate-firebase-tests/lib/cloud-commerce.js');
const {createShopper,readShopper}=require('/tmp/aerovate-firebase-tests/lib/shopper-session.js');
const shopper='a'.repeat(32),other='b'.repeat(32);
const product={slug:'test-paddle',name:'Test paddle',description:'A test product',category:'pickleball',price:500,compareAtPrice:800,image:'https://ik.imagekit.io/h7hysjvds/paddle.png',featured:true,popular:false,status:'active',addedAt:'2026-10-01T00:00:00.000Z',variants:[{id:'blue',label:'Blue',stock:5}]};
const coupon={id:'court10',code:'COURT10',name:'Court discount',kind:'percent',amount:10,minimum:500,startsAt:'2020-01-01',endsAt:'2099-12-31',enabled:true};
const base=()=>readCommerce({version:1,products:[structuredClone(product)],coupons:[coupon]});
test('missing or short session secrets report configuration errors without exposing their values',()=>{
  const original=process.env.ADMIN_SESSION_SECRET;
  try {
    for(const secret of [undefined,'short-test-secret']) {
      if(secret===undefined)delete process.env.ADMIN_SESSION_SECRET;else process.env.ADMIN_SESSION_SECRET=secret;
      assert.throws(()=>createShopper(),error=>error.status===503&&error.message.includes('ADMIN_SESSION_SECRET')&&error.message.includes('32 characters')&&(!secret||!error.message.includes(secret)));
    }
    process.env.ADMIN_SESSION_SECRET='test-only-'.repeat(5);
    const session=createShopper();
    process.env.ADMIN_SESSION_SECRET='short';
    assert.equal(readShopper(session.token),null);
  }finally{
    if(original===undefined)delete process.env.ADMIN_SESSION_SECRET;else process.env.ADMIN_SESSION_SECRET=original;
  }
});
const apply=(data,owner,action,extra={})=>cartChange(data,owner,{action,requestId:crypto.randomUUID(),...extra});
test('signed shopper sessions reject tampering and admin cookies',()=>{process.env.ADMIN_SESSION_SECRET='test-secret-'.repeat(5);const session=createShopper();assert.equal(readShopper(session.token),session.id);assert.equal(readShopper(session.token+'bad'),null);assert.equal(readShopper('admin-cookie'),null);const old=process.env.ADMIN_SESSION_SECRET;process.env.ADMIN_SESSION_SECRET='rotated-secret-'.repeat(5);assert.equal(readShopper(session.token),null);process.env.ADMIN_SESSION_SECRET=old;});
test('carts and order history are private and disabled coupon lists are not published',()=>{let d=apply(base(),shopper,'add',{slug:product.slug,variantId:'blue',quantity:2}).data;assert.equal(shopperState(d,shopper).cart[0].quantity,2);assert.equal(shopperState(d,other).cart.length,0);assert.equal(shopperState(d,other).coupons.length,0);assert.equal(shopperState(d,shopper,true).coupons.length,1);});
test('cart retry ids prevent double add and migration cannot resurrect a cleared bag',()=>{const requestId=crypto.randomUUID();const command={action:'add',requestId,slug:product.slug,variantId:'blue',quantity:2};let d=cartChange(base(),shopper,command).data;d=cartChange(d,shopper,command).data;assert.equal(d.carts[shopper].items[0].quantity,2);d=apply(d,shopper,'importCart',{cart:[{slug:product.slug,variantId:'blue',quantity:1}],couponCode:''}).data;d=apply(d,shopper,'clear').data;d=apply(d,shopper,'importCart',{cart:[{slug:product.slug,variantId:'blue',quantity:1}],couponCode:''}).data;assert.equal(d.carts[shopper].items.length,0);});
test('checkout uses current server prices and coupons, preserves the catalogue and owns the order',()=>{let d=apply(base(),shopper,'add',{slug:product.slug,variantId:'blue',quantity:2}).data;d=apply(d,shopper,'coupon',{code:'court10'}).data;d.products[0].price=600;const result=apply(d,shopper,'checkout',{total:1,discount:999999,price:1});assert.equal(result.order.subtotal,1200);assert.equal(result.order.discount,120);assert.equal(result.order.total,1080);assert.equal(result.data.products[0].variants[0].stock,undefined);assert.equal(result.data.carts[shopper].items.length,0);assert.equal(shopperState(result.data,other).orders.length,0);assert.equal(shopperState(result.data,shopper).orders.length,1);});
test('checkout retries create one order and finalize the cart once',()=>{let d=apply(base(),shopper,'add',{slug:product.slug,variantId:'blue',quantity:2}).data;const command={action:'checkout',requestId:crypto.randomUUID()};const first=cartChange(d,shopper,command);const retry=cartChange(first.data,shopper,command);assert.equal(first.order.id,retry.order.id);assert.equal(retry.data.orders.length,1);assert.equal(retry.data.products[0].variants[0].stock,undefined);});
test('order IDs use SW and six digits, persist the sequence, and remain stable on retries',()=>{
 let d=apply(base(),shopper,'add',{slug:product.slug,variantId:'blue',quantity:1}).data;
 const command={action:'checkout',requestId:crypto.randomUUID()};
 const first=cartChange(d,shopper,command);
 assert.equal(first.order.id,'SW000001');
 const saved=readCommerce(JSON.parse(JSON.stringify(first.data)));
 const retry=cartChange(saved,shopper,command);
 assert.equal(retry.order.id,'SW000001');
 assert.equal(retry.data.orderSequence,1);
 d=apply(retry.data,other,'add',{slug:product.slug,variantId:'blue',quantity:1}).data;
 const second=apply(d,other,'checkout');
 assert.equal(second.order.id,'SW000002');
 assert.equal(second.data.owners.SW000002,other);
 assert.equal(second.data.products[0].variants[0].stock,undefined);
});
test('order numbering respects existing IDs and does not reuse numbers after history removal',()=>{
 let d=apply(base(),shopper,'add',{slug:product.slug,variantId:'blue',quantity:1}).data;
 const old=apply(d,shopper,'checkout').order;
 d={...base(),orders:[{...old,id:'SW123456'},{...old,id:'SW-legacy-order'}]};
 d=apply(d,shopper,'add',{slug:product.slug,variantId:'blue',quantity:1}).data;
 const next=apply(d,shopper,'checkout');
 assert.equal(next.order.id,'SW123457');
 d=readCommerce({...next.data,orders:[]});
 d=apply(d,shopper,'add',{slug:product.slug,variantId:'blue',quantity:1}).data;
 assert.equal(apply(d,shopper,'checkout').order.id,'SW123458');
});
test('six-digit order range cannot wrap around or change the catalogue on exhaustion',()=>{
 let d=apply({...base(),orderSequence:999999},shopper,'add',{slug:product.slug,variantId:'blue',quantity:1}).data;
 assert.throws(()=>apply(d,shopper,'checkout'),{status:503});
 assert.equal(d.products[0].variants[0].stock,undefined);
 assert.equal(d.carts[shopper].items.length,1);
});
test('independent shoppers can order active products without inventory limits',()=>{let d=apply(base(),shopper,'add',{slug:product.slug,variantId:'blue',quantity:4}).data;d=apply(d,other,'add',{slug:product.slug,variantId:'blue',quantity:4}).data;d=apply(d,shopper,'checkout').data;const second=apply(d,other,'checkout');assert.ok(second.order);assert.equal(second.data.carts[other].items.length,0);assert.equal(d.products[0].variants[0].stock,undefined);assert.equal(d.carts[other].items[0].quantity,4);});
test('coupon disable and archive are revalidated at checkout',()=>{let d=apply(base(),shopper,'add',{slug:product.slug,variantId:'blue',quantity:2}).data;d=apply(d,shopper,'coupon',{code:coupon.code}).data;d=adminChange(d,{action:'toggleCoupon',id:coupon.id});assert.throws(()=>apply(d,shopper,'checkout'));d=apply(d,shopper,'removeCoupon').data;d.products[0].status='archived';assert.throws(()=>apply(d,shopper,'checkout'),{status:409});});
test('workspace import is idempotent and preserves shared banner, coupons, orders and products',()=>{const banner={heading:'Campaign',description:'Court essentials',cta:'Shop',destination:'/products'};let d=adminChange(base(),{action:'importWorkspace',banner,coupons:[{...coupon,amount:99}],orders:[]});assert.equal(d.coupons[0].amount,10);d=adminChange(d,{action:'importWorkspace',banner:{...banner,heading:'Old'},coupons:[coupon],orders:[]});assert.equal(d.banner.heading,'Campaign');assert.equal(d.products.length,1);});
test('invalid coupon, banner, quantities, action, and status are rejected',()=>{const d=base();assert.throws(()=>adminChange(d,{action:'banner',banner:{heading:'No'}}));assert.throws(()=>adminChange(d,{action:'coupon',coupon:{...coupon,amount:120}}));assert.throws(()=>adminChange(d,{action:'orderStatus',id:'order',status:'Paid'}));assert.throws(()=>apply(d,shopper,'add',{slug:product.slug,variantId:'blue',quantity:1.5}));assert.throws(()=>apply(d,shopper,'inventedAction'));});

test('coupon deletion requires confirmation, removes only the chosen coupon, and invalidates already-applied codes',()=>{
  let d=apply(base(),shopper,'add',{slug:product.slug,variantId:'blue',quantity:2}).data;
  d=apply(d,shopper,'coupon',{code:coupon.code}).data;
  d=adminChange(d,{action:'coupon',coupon:{...coupon,id:'other-coupon',code:'OTHER10'}});
  assert.throws(()=>adminChange(d,{action:'deleteCoupon',id:coupon.id}),{status:400});
  assert.throws(()=>adminChange(d,{action:'deleteCoupon',id:'missing',confirmed:true}),{status:404});
  const before=structuredClone(d);
  const deleted=adminChange(d,{action:'deleteCoupon',id:coupon.id,confirmed:true});
  assert.deepEqual(deleted.coupons.map(c=>c.code),['OTHER10']);
  for(const key of ['products','orders','owners','carts','categories'])assert.deepEqual(deleted[key],before[key]);
  assert.throws(()=>apply(deleted,shopper,'coupon',{code:coupon.code}),/Coupon not found/);
  assert.throws(()=>apply(deleted,shopper,'checkout'),/Coupon not found/);
  assert.equal(shopperState(deleted,shopper).coupons.length,0);
  const removed=apply(deleted,shopper,'removeCoupon').data;
  assert.equal(apply(removed,shopper,'checkout').order.discount,0);
  const empty=adminChange(deleted,{action:'deleteCoupon',id:'other-coupon',confirmed:true});
  assert.deepEqual(readCommerce({...empty,coupons:null}).coupons,[]);
});
test('deleting a coupon preserves the discount and code on historical orders',()=>{
  let d=apply(base(),shopper,'add',{slug:product.slug,variantId:'blue',quantity:2}).data;
  d=apply(d,shopper,'coupon',{code:coupon.code}).data;
  d=apply(d,shopper,'checkout').data;const orders=structuredClone(d.orders);
  d=adminChange(d,{action:'deleteCoupon',id:coupon.id,confirmed:true});
  assert.deepEqual(d.orders,orders);assert.equal(d.orders[0].discount,100);assert.equal(d.orders[0].coupon,coupon.code);
});
test('coupon activation and checkout enforce inclusive UTC start/end dates and disabled status on the server',()=>{
  const d=apply(base(),shopper,'add',{slug:product.slug,variantId:'blue',quantity:2}).data;
  d.coupons=[{...coupon,startsAt:'2026-10-20',endsAt:'2026-10-21'}];
  const request=(state,action,time)=>cartChange(state,shopper,{action,code:coupon.code,requestId:crypto.randomUUID()},Date.parse(time));
  assert.throws(()=>request(d,'coupon','2026-10-19T23:59:59.999Z'),/not active yet/);
  for(const time of ['2026-10-20T00:00:00.000Z','2026-10-21T23:59:59.999Z']){
    const applied=request(d,'coupon',time).data;
    assert.equal(request(applied,'checkout',time).order.discount,100);
  }
  const applied=request(d,'coupon','2026-10-20T12:00:00.000Z').data;
  assert.throws(()=>request(d,'coupon','2026-10-22T00:00:00.000Z'),/expired/);
  assert.throws(()=>request(applied,'checkout','2026-10-22T00:00:00.000Z'),/expired/);
  const disabled=adminChange(applied,{action:'toggleCoupon',id:coupon.id});
  assert.throws(()=>request(disabled,'coupon','2026-10-20T12:00:00.000Z'),/disabled/);
  assert.throws(()=>request(disabled,'checkout','2026-10-20T12:00:00.000Z'),/disabled/);
});

test('checkout uses only the server-verified customer, preserves the cart before checkout, and persists identity',()=>{
  const customer={uid:'google-customer-1',name:'Test Customer',email:'customer@example.test'};
  const cart=apply(base(),shopper,'add',{slug:product.slug,variantId:'blue',quantity:2}).data;
  const before=structuredClone(cart);
  const command={action:'checkout',requestId:crypto.randomUUID(),customerAccount:{uid:'attacker',email:'fake@example.test'},customer:'Fake name',checkoutDetails:{firstName:'Test',lastName:'Customer',phone:'9876543210',country:'India',address:'Example street 42',city:'New Delhi',region:'Delhi',postalCode:'110001'}};
  const result=cartChange(cart,shopper,command,Date.now(),customer);
  assert.deepEqual(cart,before);
  assert.equal(result.order.customer,'Test Customer');
  assert.deepEqual(result.order.customerAccount,customer);
  assert.deepEqual(readCommerce(JSON.parse(JSON.stringify(result.data))).orders[0].customerAccount,customer);
  assert.equal(shopperState(result.data,shopper).orders[0].customerAccount,undefined);
  assert.equal(shopperState(result.data,shopper).orders[0].customer,'Signed-in customer');
  assert.deepEqual(shopperState(result.data,shopper,true).orders[0].customerAccount,customer);
  const retry=cartChange(result.data,shopper,command,Date.now(),customer);
  assert.equal(retry.order.id,result.order.id);
  assert.equal(retry.data.products[0].variants[0].stock,undefined);
  assert.throws(()=>cartChange(result.data,shopper,command,Date.now(),{...customer,uid:'different'}),{status:403});
});

const {deliveryFee,checkoutDetailsError,cleanCheckoutDetails}=require('/tmp/aerovate-firebase-tests/lib/checkout-details.js');
const address={firstName:'Test',lastName:'Customer',phone:'+91 98765 43210',country:'India',address:'42 Example street',city:'New Delhi',region:'Delhi',postalCode:'110001'};
const account={uid:'customer-for-delivery',name:'Google Account Name',email:'checkout@example.test'};
test('delivery pricing applies the exact post-discount threshold',()=>{
 assert.equal(deliveryFee(1998.99),49);assert.equal(deliveryFee(1999),0);assert.equal(deliveryFee(2200),0);assert.equal(deliveryFee(0),49);
});
test('authenticated checkout requires valid address/contact details and preserves the bag on validation failure',()=>{
 const data=apply(base(),shopper,'add',{slug:product.slug,variantId:'blue',quantity:1}).data;
 const before=structuredClone(data);
 const invalid=[undefined,{...address,phone:'123'},{...address,postalCode:'000000'},{...address,region:'Unknown'},{...address,country:'US'},{...address,firstName:' '},{...address,address:'abc\nunsafe'}];
 for(const checkoutDetails of invalid){
   assert.ok(checkoutDetailsError(checkoutDetails));
   assert.throws(()=>cartChange(data,shopper,{action:'checkout',requestId:crypto.randomUUID(),checkoutDetails},Date.now(),account),{status:400});
   assert.deepEqual(data,before);
 }
 assert.equal(checkoutDetailsError(address),'');
 assert.equal(cleanCheckoutDetails(address).phone,'+919876543210');
});
test('delivery and totals are server-calculated; saved address remains private and visible to admin',()=>{
 let data=apply(base(),shopper,'add',{slug:product.slug,variantId:'blue',quantity:2}).data;
 const command={action:'checkout',requestId:crypto.randomUUID(),checkoutDetails:{...address,firstName:' Test ',extra:'ignore'},deliveryFee:0,total:1};
 const result=cartChange(data,shopper,command,Date.now(),account);
 assert.equal(result.order.total,1049);assert.equal(result.order.deliveryFee,49);
 assert.deepEqual(result.order.checkoutDetails,cleanCheckoutDetails(address));
 assert.equal(result.order.customer,account.name);assert.equal(result.order.customerAccount.email,account.email);
 const reread=readCommerce(JSON.parse(JSON.stringify(result.data)));
 assert.equal(reread.orders[0].deliveryFee,49);
 assert.equal(shopperState(reread,shopper).orders[0].checkoutDetails,undefined);
 assert.deepEqual(shopperState(reread,shopper,true).orders[0].checkoutDetails,cleanCheckoutDetails(address));
 const retry=cartChange(result.data,shopper,command,Date.now(),account);
 assert.equal(retry.order.total,1049);assert.equal(retry.data.orders.length,1);
 data=apply(base(),shopper,'add',{slug:product.slug,variantId:'blue',quantity:4}).data;
 assert.equal(cartChange(data,shopper,{...command,requestId:crypto.randomUUID()},Date.now(),account).order.deliveryFee,0);
 data=apply(data,shopper,'coupon',{code:coupon.code}).data;
 const discounted=cartChange(data,shopper,{...command,requestId:crypto.randomUUID()},Date.now(),account).order;
 assert.equal(discounted.total,1849);assert.equal(discounted.deliveryFee,49);
});

test('checkout reports every missing field and supports validated international phone numbers',()=>{
 const {checkoutFieldErrors}=require('/tmp/aerovate-firebase-tests/lib/checkout-details.js');
 const errors=checkoutFieldErrors({country:'India'});
 assert.deepEqual(Object.keys(errors),['firstName','lastName','address','city','phone','region','postalCode']);
 for(const message of Object.values(errors))assert.ok(message.length>10);
 assert.equal(checkoutFieldErrors({...address,postalCode:'14060'}).postalCode,'Enter a valid six-digit Indian PIN code.');
 assert.equal(checkoutDetailsError({...address,phone:'+1 213 373 4253'}),'');
 assert.equal(cleanCheckoutDetails({...address,phone:'+1 213 373 4253'}).phone,'+12133734253');
 assert.equal(cleanCheckoutDetails({...address,phone:'+44 20 7946 0018'}).phone,'+442079460018');
 assert.ok(checkoutFieldErrors({...address,phone:'call +1 213 373 4253'}).phone);
 assert.ok(checkoutFieldErrors({...address,phone:'+1 123'}).phone);
});
