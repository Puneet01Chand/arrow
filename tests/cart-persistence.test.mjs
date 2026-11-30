import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {persistCart}=require('/tmp/aerovate-firebase-tests/lib/cart-persistence.js');
const {previewCartAdds}=require('/tmp/aerovate-firebase-tests/lib/cart-preview.js');
const shopper='a'.repeat(32);
const product={slug:'test-paddle',name:'Test paddle',description:'A test product',category:'pickleball',price:500,image:'https://ik.imagekit.io/h7hysjvds/paddle.png',featured:false,popular:false,status:'active',addedAt:'2026-10-01T00:00:00.000Z',variants:[{id:'blue',label:'Blue',stock:5}]};
const add={action:'add',requestId:'request-12345',slug:product.slug,variantId:'blue',quantity:1};
function fixture({conflict=false,writeError=false,missingEtag=false}={}) {
 let cart=null,version=1;
 const calls=[];
 const root={orders:[{private:'order history must not be fetched or changed'}],otherCart:{items:['other shopper']}};
 const request=async(init={},path)=>{
  calls.push({init,path});
  if(!path)return Response.json({version:1,products:[product],coupons:[],...root});
  assert.equal(path,`carts/${shopper}`);
  if(init.method==='PUT'){
   if(writeError)return Response.json({error:'unavailable'},{status:503});
   if(conflict){
    conflict=false;version++;
    cart={items:[{slug:product.slug,variantId:'blue',quantity:1}],couponCode:'',updatedAt:Date.now(),requests:['another-request']};
    return Response.json(cart,{status:412,headers:{etag:String(version)}});
   }
   assert.equal(init.headers['if-match'],String(version));
   cart=JSON.parse(init.body);version++;
   return Response.json(cart);
  }
  return Response.json(cart,{headers:missingEtag?{}:{etag:String(version)}});
 };
 return {request,calls,root,get cart(){return cart;}};
}
test('ordinary add writes only the shopper cart and sends a small cart-only response',async()=>{
 const f=fixture();const before=structuredClone(f.root);
 const result=await persistCart(f.request,shopper,add);
 assert.equal(result.cart[0].quantity,1);
 assert.deepEqual(Object.keys(result).sort(),['cart','couponCode','coupons']);
 assert.deepEqual(f.root,before);
 assert.equal(f.calls.length,3);
 assert.equal(f.calls.filter(c=>c.init.method==='PUT').length,1);
 assert.ok(!f.calls.some(c=>c.path==='orders'));
 assert.ok(!f.calls.find(c=>c.init.method==='PUT').init.body.includes('products'));
});
test('conflicting adds retry against the latest cart without losing another update',async()=>{
 const f=fixture({conflict:true});
 const result=await persistCart(f.request,shopper,add);
 assert.equal(result.cart[0].quantity,2);
 assert.equal(f.calls.filter(c=>c.init.method==='PUT').length,2);
 const retried=await persistCart(f.request,shopper,add);
 assert.equal(retried.cart[0].quantity,2);
});
test('quantity checks, invalid sessions, and checkout cannot bypass validation through the fast path',async()=>{
 const f=fixture();
 await assert.rejects(()=>persistCart(f.request,shopper,{...add,quantity:100}),{status:400});
 assert.equal(f.calls.filter(c=>c.init.method==='PUT').length,0);
 await assert.rejects(()=>persistCart(f.request,'invalid',add),{status:400});
 await assert.rejects(()=>persistCart(f.request,shopper,{...add,action:'checkout'}),{status:400});
});
test('failed writes or missing version information never confirm an addition',async()=>{
 for(const options of [{writeError:true},{missingEtag:true}]){
  const f=fixture(options);
  await assert.rejects(()=>persistCart(f.request,shopper,add),{status:502});
  assert.equal(f.cart,null);
 }
});
test('pending additions appear immediately and failure rolls back to the confirmed cart',()=>{
 const confirmed=[{slug:'test-paddle',variantId:'blue',quantity:1}];
 const pending=[{slug:'test-paddle',variantId:'blue',quantity:2},{slug:'test-paddle',variantId:'white',quantity:1}];
 assert.deepEqual(previewCartAdds(confirmed,pending),[{...confirmed[0],quantity:3},pending[1]]);
 assert.equal(confirmed[0].quantity,1);
 assert.deepEqual(previewCartAdds(confirmed,[]),confirmed);
});
test('a confirmed addition is reconciled without counting it twice while another add is pending',()=>{
 const first={slug:'test-paddle',variantId:'blue',quantity:1};
 const second={slug:'another-product',variantId:'white',quantity:2};
 assert.deepEqual(previewCartAdds([], [first,second]),[first,second]);
 assert.deepEqual(previewCartAdds([first], [second]),[first,second]);
 assert.deepEqual(previewCartAdds([first,second], []),[first,second]);
});
