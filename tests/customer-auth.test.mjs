import test from 'node:test';
import assert from 'node:assert/strict';
import Module, {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const original=Module._load;
const root='/tmp/aerovate-auth-tests';
const claims={uid:'google-user',name:'Court Player',email:'player@example.test',email_verified:true,firebase:{sign_in_provider:'google.com'},auth_time:Math.floor(Date.now()/1000)};
let identity=claims, mutationCalls=0, cartMutationCalls=0, sdkFailure=false, sdkShape='named', appFailure=null, authFailure=null;
const sdk={
  verifyIdToken:async(token,revoked)=>{assert.equal(revoked,true);if(token!=='valid-google-token')throw Error('bad token');return identity;},
  createSessionCookie:async(token,options)=>{assert.equal(token,'valid-google-token');assert.equal(options.expiresIn,8*60*60*1000);return 'firebase-signed-customer-cookie';},
  verifySessionCookie:async(cookie,revoked)=>{assert.equal(revoked,true);if(cookie!=='firebase-signed-customer-cookie')throw Error('invalid session');return identity;},
};
class MockResponse extends Response {
  constructor(body,options){super(JSON.stringify(body),options);this.savedCookies=new Map();this.cookies={set:(name,value,settings)=>this.savedCookies.set(name,{value,...settings})};}
  static json(body,options){return new MockResponse(body,options);}
}
Module._load=function(name,parent,isMain){
  if(name==='server-only')return {};
  if(name==='next/server')return {NextResponse:MockResponse};
  if(name==='firebase-admin/auth'){
    if(sdkFailure)throw sdkFailure instanceof Error?sdkFailure:Object.assign(new Error('SDK initialization failed'),{code:'MODULE_NOT_FOUND'});
    const getAuth=()=>{if(authFailure)throw authFailure;return sdk;};
    return sdkShape==='default'?{__esModule:true,default:{getAuth}}:sdkShape==='missing'?{__esModule:true}:{getAuth};
  }
  if(name==='./firebase-admin' || name==='@/lib/firebase-admin')return {firebaseAdminApp:()=>{if(appFailure)throw appFailure;return {};}};
  if(name==='@/lib/firebase-workspace')return {changeShopperCart:async()=>{mutationCalls++;return {data:{},result:undefined};}};
  if(name==='@/lib/cart-persistence')return {isCartOnlyCommand:command=>command?.action==='add',persistCart:async()=>{cartMutationCalls++;return {cart:[],couponCode:'',coupons:[]};}};
  if(name==='@/lib/cloud-commerce')return {shopperState:()=>({})};
  if(name.startsWith('@/'))return original.call(this,`${root}/${name.slice(2)}.js`,parent,isMain);
  return original.call(this,name,parent,isMain);
};
const {POST,GET,DELETE}=require(`${root}/app/api/auth/customer/route.js`);
const {POST:cartPost}=require(`${root}/app/api/cart/route.js`);
const {customerIdentity}=require(`${root}/lib/customer-identity.js`);
const request=(body={},cookie,origin='https://store.example.test')=>({
  nextUrl:new URL('https://store.example.test/api/auth/customer'),
  cookies:{get:name=>name==='aerovate_customer'&&cookie?{value:cookie}:undefined},
  headers:new Headers({'origin':origin,'content-type':'application/json'}),
  body:new Blob([JSON.stringify(body)]).stream(),
});
process.env.ADMIN_SESSION_SECRET='test-only-customer-auth-secret-32-characters-long';
test('Google identity requires Google provider and verified email',()=>{
 assert.equal(customerIdentity({...claims,email_verified:false}),null);
 assert.equal(customerIdentity({...claims,firebase:{sign_in_provider:'password'}}),null);
 assert.equal(customerIdentity({...claims,email:undefined}),null);
 assert.deepEqual(customerIdentity(claims),{uid:claims.uid,name:claims.name,email:claims.email});
});
test('login rejects bad tokens, old sign-in, other providers and cross-origin requests',async()=>{
 assert.equal((await POST(request({idToken:'forged'}))).status,401);
 for(const invalid of [{...claims,auth_time:claims.auth_time-600},{...claims,email_verified:false},{...claims,firebase:{sign_in_provider:'password'}}]){
   identity=invalid;assert.equal((await POST(request({idToken:'valid-google-token'}))).status,401);
 }
 identity=claims;
 assert.equal((await POST(request({idToken:'valid-google-token'},undefined,'https://attacker.example'))).status,403);
});
test('login sets only separate secure HTTP-only eight-hour customer cookie',async()=>{
 identity=claims;
 const response=await POST(request({idToken:'valid-google-token',customer:{email:'fake'}}));
 assert.equal(response.status,200);
 assert.equal(response.savedCookies.size,1);
 const cookie=response.savedCookies.get('aerovate_customer');
 assert.equal(cookie.httpOnly,true);assert.equal(cookie.secure,true);assert.equal(cookie.sameSite,'lax');assert.equal(cookie.maxAge,28800);
 assert.equal((await response.json()).customer.email,claims.email);
 assert.equal(response.headers.get('Cache-Control'),'private, no-store');
});
test('session rejects missing, forged and admin cookies; logout clears only customer cookie',async()=>{
 for(const cookie of [undefined,'forged','admin-cookie']) {
   const response=await GET(request({},cookie));
   assert.equal(response.status,200);assert.deepEqual(await response.json(),{customer:null});
 }
 assert.equal((await GET(request({},'firebase-signed-customer-cookie'))).status,200);
 const response=await DELETE(request({},'firebase-signed-customer-cookie'));
 assert.equal(response.savedCookies.size,1);assert.equal(response.savedCookies.get('aerovate_customer').maxAge,0);
 assert.equal((await DELETE(request({},undefined,'https://attacker.example'))).status,403);
});
test('legacy unpaid checkout cannot bypass Razorpay; anonymous cart operations still work',async()=>{
 mutationCalls=0;cartMutationCalls=0;
 const checkout={action:'checkout',requestId:'checkout-request-1',customerAccount:claims};
 for(const cookie of [undefined,'admin-cookie','firebase-signed-customer-cookie']){
   assert.equal((await cartPost(request(checkout,cookie))).status,409);
 }
 assert.equal(mutationCalls,0);assert.equal(cartMutationCalls,0);
 assert.equal((await cartPost(request({action:'add',requestId:'add-request-1'}))).status,200);
 assert.equal(cartMutationCalls,1);assert.equal(mutationCalls,0);
});

test.after(()=>{Module._load=original;});

const {readCustomerSession}=require(`${root}/lib/customer-session-response.js`);
test('session reader handles empty unauthorized responses without parsing JSON',async()=>{
 assert.equal(await readCustomerSession(new Response(null,{status:401}),'GET'),null);
 await assert.rejects(()=>readCustomerSession(new Response(null,{status:401}),'POST'),/sign in with Google again/);
});
test('session reader handles empty and non-JSON hosting failures with clear errors',async()=>{
 for(const body of [null,'<html>Server error</html>','{']) {
   await assert.rejects(()=>readCustomerSession(new Response(body,{status:502}),'POST'),/temporarily unavailable/);
 }
 await assert.rejects(()=>readCustomerSession(new Response(null,{status:404}),'POST'),/not available in this deployment/);
 await assert.rejects(()=>readCustomerSession(new Response(null,{status:200}),'POST'),/incomplete response/);
 await assert.rejects(()=>readCustomerSession(Response.json({customer:null}),'POST'),/incomplete response/);
 await assert.rejects(()=>readCustomerSession(Response.json({customer:{uid:'id'}}),'GET'),/incomplete response/);
});
test('session reader preserves server errors, signed-out states and valid customer profiles',async()=>{
 await assert.rejects(()=>readCustomerSession(Response.json({error:'Please sign in again.'},{status:401}),'POST'),/Please sign in again/);
 assert.equal(await readCustomerSession(Response.json({customer:null}),'GET'),null);
 assert.equal(await readCustomerSession(Response.json({customer:null}),'DELETE'),null);
 const customer={uid:claims.uid,name:claims.name,email:claims.email};
 assert.deepEqual(await readCustomerSession(Response.json({customer}),'POST'),customer);
});

test('SDK initialization failures remain structured errors and do not break signed-out checks',async()=>{
 sdkFailure=true;
 try {
   const signedOut=await GET(request());
   assert.equal(signedOut.status,200);assert.deepEqual(await signedOut.json(),{customer:null});
   const signIn=await POST(request({idToken:'valid-google-token'}));
   assert.equal(signIn.status,503);assert.match((await signIn.json()).error,/temporarily unavailable/);
   const session=await GET(request({},'firebase-signed-customer-cookie'));
   assert.equal(session.status,503);assert.match((await session.json()).error,/temporarily unavailable/);
 }finally{sdkFailure=false;}
});

const {GET:locationGet}=require(`${root}/app/api/checkout/location/route.js`);
test('checkout location uses the hosting country hint without storing or returning the IP address',async()=>{
 const located=locationGet({headers:new Headers({'x-vercel-ip-country':'GB'})});
 assert.deepEqual(await located.json(),{country:'GB',detected:true});
 assert.equal(located.headers.get('Cache-Control'),'private, no-store');
 for(const hint of ['', 'XX']){
  const response=locationGet({headers:new Headers({'x-vercel-ip-country':hint})});
  assert.deepEqual(await response.json(),{country:'IN',detected:false});
 }
});


test('Google session exchange accepts a default-only Firebase Admin module export',async()=>{
 sdkShape='default';
 try {
  const response=await POST(request({idToken:'valid-google-token'}));
  assert.equal(response.status,200);
  assert.equal((await response.json()).customer.uid,claims.uid);
  assert.equal(response.savedCookies.get('aerovate_customer').httpOnly,true);
 }finally{sdkShape='named';}
});

test('startup diagnostics identify the failing step without exposing secrets to logs or customers',async()=>{
 const logs=[];
 const originalError=console.error;
 const originalKey=process.env.FIREBASE_PRIVATE_KEY;
 const privateKey='-----BEGIN PRIVATE KEY-----\nprivate-key-test-only\n-----END PRIVATE KEY-----';
 const token='aaaaaaaaaaaa.bbbbbbbbbbbb.cccccccccccc';
 process.env.FIREBASE_PRIVATE_KEY=privateKey;
 console.error=(...args)=>logs.push(args);
 try {
  const cases=[
   ['sdk-import',()=>{sdkFailure=new TypeError('Module import failed');}],
   ['sdk-import',()=>{sdkShape='missing';}],
   ['app-initialization',()=>{appFailure=new Error(`Invalid credential ${privateKey} for private@example.test ${token}`);}],
   ['auth-initialization',()=>{authFailure=new TypeError('Admin app initialization failed');}],
  ];
  for(const [stage,fail] of cases){
   fail();
   const response=await POST(request({idToken:'valid-google-token'}));
   assert.equal(response.status,503);
   assert.deepEqual(await response.json(),{error:'Google sign-in is temporarily unavailable. Please contact the store.'});
   const [label,diagnostic]=logs.at(-1);
   assert.equal(label,'Customer authentication initialization failed.');
   assert.equal(diagnostic.stage,stage);
   assert.equal(diagnostic.code,'AUTH_INIT_FAILED');
   assert.equal(diagnostic.nodeVersion,process.version);
   assert.ok(diagnostic.message.length<=400);
   assert.doesNotMatch(JSON.stringify(diagnostic),/private-key-test-only|private@example|aaaaaaaaaaaa|valid-google-token/);
   if(stage==='app-initialization')assert.match(diagnostic.message,/redacted/);
   sdkFailure=false;sdkShape='named';appFailure=null;authFailure=null;
  }
 }finally{
  console.error=originalError;
  if(originalKey===undefined)delete process.env.FIREBASE_PRIVATE_KEY;else process.env.FIREBASE_PRIVATE_KEY=originalKey;
  sdkFailure=false;sdkShape='named';appFailure=null;authFailure=null;
 }
});
