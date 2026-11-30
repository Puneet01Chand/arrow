import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import {randomUUID} from 'node:crypto';

const require=createRequire(import.meta.url);
const ts=require('typescript');
const recovery=require('/tmp/aerovate-payment-tests/lib/payment-recovery.js');
const customer={uid:'customer-one',name:'Test Customer',email:'test@example.com'};
const details={firstName:'Test',lastName:'Customer',phone:'+919876543210',country:'India',address:'Test street',city:'Delhi',region:'Delhi',postalCode:'110001'};
const item={slug:'test-product',variantId:'blue',quantity:1};
const order=(id,status='pending')=>({id,customerAccount:customer,checkoutDetails:details,payment:{status,items:[item],cartFinalized:status==='captured'}});
const response=(id,status='pending',cart=[item])=>({error:'',order:order(id,status),cart,checkout:{internalOrderId:id,orderId:`order_${id}`,keyId:'rzp_test_fixture',amount:10000,currency:'INR',status,customer,phone:details.phone}});
function deferred(){let resolve;const promise=new Promise(done=>{resolve=done;});return {promise,resolve};}
async function flush(){for(let i=0;i<30;i++)await Promise.resolve();}

// Execute the actual hook with deterministic hook scheduling and a simulated
// gateway. No Firebase writes, real cards, or external payment calls are made.
function harness(saved,handler) {
 let cursor=0,queued=false,output;const slots=[],history=[],calls=[],instances=[];
 const store={ready:true,state:{cart:[item]},retryCart:async()=>({error:''}),paymentRequest:async(path,body)=>{
   calls.push({path,body});const result=await handler(path,body);
   if(result.cart){store.state.cart=result.cart;schedule();}return result;
 }};
 function schedule(){if(!queued){queued=true;queueMicrotask(()=>{queued=false;render();});}}
 const react={
  useState(initial){const index=cursor++;if(!slots[index])slots[index]={value:initial};return [slots[index].value,value=>{const next=typeof value==='function'?value(slots[index].value):value;if(!Object.is(next,slots[index].value)){slots[index].value=next;schedule();}}];},
  useRef(initial){const index=cursor++;return slots[index]??(slots[index]={current:initial});},
  useEffect(effect,deps){const index=cursor++,prior=slots[index];if(!prior||deps.some((value,i)=>!Object.is(value,prior.deps[i]))){prior?.cleanup?.();const slot=slots[index]={deps};queueMicrotask(()=>{slot.cleanup=effect();});}},
  useEffectEvent(callback){const index=cursor++;if(!slots[index]){const slot=slots[index]={callback};slot.event=(...args)=>slot.callback(...args);}slots[index].callback=callback;return slots[index].event;},
 };
 const storage=new Map(saved?[['aerovate-razorpay-checkout-v1',JSON.stringify(saved)]]:[]);
 const sandbox={exports:{},require(name){if(name==='react')return react;if(name==='@/components/local/local-store')return {useLocalStore:()=>store};if(name==='@/lib/payment-recovery')return recovery;if(name==='@/data/brand')return {brand:{name:'Aerovate',legalName:'Aerovate'}};throw new Error(name);},
  sessionStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)},crypto:{randomUUID},URL,setTimeout,clearTimeout,
  window:{location:{origin:'http://localhost:3000'},Razorpay:class{constructor(options){this.options=options;this.events={};instances.push(this);}open(){this.opened=true;}on(event,callback){this.events[event]=callback;}}},
 };
 const compiled=ts.transpileModule(readFileSync('src/components/storefront/use-razorpay-payment.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 runInNewContext(compiled,sandbox);
 function render(){cursor=0;output=sandbox.exports.useRazorpayPayment(customer,JSON.stringify({cart:store.state.cart,coupon:''}),()=>{});history.push(output);}
 render();
 return {get value(){return output;},store,history,calls,instances,storage,render};
}

test('Pay never flashes the old success screen, and a second identical purchase opens a fresh checkout',async()=>{
 const sync=deferred(),verify=deferred();let number=1;
 const h=harness({uid:customer.uid,requestId:'old-checkout-id',internalOrderId:'SW000001'},async(path)=>{
  if(path.endsWith('/status'))return response('SW000001','captured',[item]);
  if(path.endsWith('/order'))return response(`SW00000${++number}`);
  if(path.endsWith('/verify'))return verify.promise;
  if(path.endsWith('/cancel'))return response('SW000003','cancelled');
 });
 await flush();assert.equal(h.value.paid,null);
 h.store.retryCart=()=>sync.promise;h.render();
 const start=h.history.length;const paying=h.value.pay(details);await flush();
 assert.equal(h.value.busy,true);assert.equal(h.value.paid,null);assert.equal(h.value.order,null);
 sync.resolve({error:''});await flush();assert.equal(h.instances.length,1);assert.equal(h.instances[0].opened,true);
 h.instances[0].options.handler({razorpay_order_id:'order_SW000002',razorpay_payment_id:'pay_test',razorpay_signature:'test'});
 await flush();assert.equal(h.value.verifying,true);assert.equal(h.value.paid,null);
 assert.ok(h.history.slice(start).every(value=>!value.paid));
 verify.resolve(response('SW000002','captured',[]));await paying;await flush();assert.equal(h.value.paid.id,'SW000002');
 h.store.state.cart=[{...item}];h.render();assert.equal(h.value.paid,null);
 const secondStart=h.history.length;const second=h.value.pay(details);await flush();
 assert.equal(h.instances.length,2);assert.ok(h.history.slice(secondStart).every(value=>!value.paid));
 const creates=h.calls.filter(call=>call.path.endsWith('/order'));assert.notEqual(creates[0].body.requestId,creates[1].body.requestId);
 // Dismiss the simulated second checkout and leave its cart available.
 h.instances[1].options.modal.ondismiss();await second;await flush();
});

test('cancellation and gateway failure preserve the cart and retry the same payment attempt',async()=>{
 const h=harness(null,async path=>path.endsWith('/cancel')?response('SW000001','cancelled'):response('SW000001'));
 await flush();const first=h.value.pay(details);await flush();
 h.instances[0].events['payment.failed']();await flush();assert.match(h.value.error,/Payment failed/);assert.equal(h.value.paid,null);
 h.instances[0].options.modal.ondismiss();await first;await flush();assert.equal(h.value.order.payment.status,'cancelled');assert.equal(h.store.state.cart.length,1);
 const second=h.value.pay(details);await flush();assert.equal(h.instances.length,2);
 const creates=h.calls.filter(call=>call.path.endsWith('/order'));assert.equal(creates[0].body.requestId,creates[1].body.requestId);
 h.instances[1].options.modal.ondismiss();await second;
});

test('late recovery responses cannot replace a newer attempt',async()=>{
 const old=deferred();
 const h=harness({uid:customer.uid,requestId:'old-checkout-id',internalOrderId:'SW000001'},async path=>path.endsWith('/status')?old.promise:path.endsWith('/cancel')?response('SW000002','cancelled'):response('SW000002'));
 await flush();const paying=h.value.pay(details);await flush();assert.equal(h.value.order.id,'SW000002');
 old.resolve(response('SW000001','captured',[item]));await flush();assert.equal(h.value.order.id,'SW000002');assert.equal(h.value.paid,null);
 h.instances[0].options.modal.ondismiss();await paying;
});

test('verification failure can recover by status without showing success before capture',async()=>{
 const h=harness(null,async path=>path.endsWith('/verify')?{error:'Network interrupted'}:path.endsWith('/status')?response('SW000001','captured',[]):response('SW000001'));
 await flush();const paying=h.value.pay(details);await flush();h.instances[0].options.handler({});await paying;await flush();
 assert.equal(h.value.paid,null);assert.match(h.value.error,/Network interrupted/);assert.equal(h.store.state.cart.length,1);
 await h.value.checkStatus();await flush();assert.equal(h.value.paid.id,'SW000001');assert.equal(h.store.state.cart.length,0);
});

test('current capture shows its receipt even when additional items remain, but a changed bag hides it',async()=>{
 const remaining=[{...item,quantity:2}];
 const h=harness(null,async path=>path.endsWith('/verify')?response('SW000001','captured',remaining):response('SW000001'));
 await flush();const paying=h.value.pay(details);await flush();h.instances[0].options.handler({});await paying;await flush();
 assert.equal(h.value.paid.id,'SW000001');assert.equal(h.store.state.cart[0].quantity,2);
 h.store.state.cart=[{...item,quantity:3}];h.render();assert.equal(h.value.paid,null);
});

test('rapid repeated Pay clicks open only one checkout',async()=>{
 const h=harness(null,async path=>path.endsWith('/cancel')?response('SW000001','cancelled'):response('SW000001'));
 await flush();const first=h.value.pay(details),duplicate=h.value.pay(details);await flush();
 assert.equal(h.instances.length,1);assert.equal(h.calls.filter(call=>call.path.endsWith('/order')).length,1);
 h.instances[0].options.modal.ondismiss();await Promise.all([first,duplicate]);
});

test('authorization alone never shows success; a later confirmed capture does',async()=>{
 let captured=false;
 const h=harness(null,async path=>path.endsWith('/verify')?response('SW000001','authorized'):path.endsWith('/status')?response('SW000001',captured?'captured':'authorized',captured?[]:[item]):response('SW000001'));
 await flush();const paying=h.value.pay(details);await flush();h.instances[0].options.handler({});await paying;await flush();
 assert.equal(h.value.order.payment.status,'authorized');assert.equal(h.value.paid,null);
 await h.value.checkStatus();await flush();assert.equal(h.value.paid,null);
 captured=true;await h.value.checkStatus();await flush();assert.equal(h.value.paid.id,'SW000001');
});

test('recovery network exceptions leave checkout usable and display an error',async()=>{
 const h=harness({uid:customer.uid,requestId:'old-checkout-id',internalOrderId:'SW000001'},async()=>{throw new Error('Network down');});
 await flush();assert.equal(h.value.recovering,false);assert.equal(h.value.paid,null);assert.match(h.value.error,/Unable to check/);
});

test('recovered payments reuse their ID only when the bag and address still match',async()=>{
 for(const changed of ['none','address','cart']){
  const h=harness({uid:customer.uid,requestId:'old-checkout-id',internalOrderId:'SW000001'},async path=>path.endsWith('/cancel')?response('SW000002','cancelled'):response(path.endsWith('/status')?'SW000001':'SW000002'));
  await flush();
  if(changed==='cart'){h.store.state.cart=[{...item,quantity:2}];h.render();}
  const paying=h.value.pay(changed==='address'?{...details,address:'New delivery street'}:details);await flush();
  const create=h.calls.find(call=>call.path.endsWith('/order'));
  assert.equal(create.body.requestId==='old-checkout-id',changed==='none');
  assert.equal(h.instances.length,1);h.instances[0].options.modal.ondismiss();await paying;
 }
});

test('an explicit stale-quote conflict refreshes once and opens the current checkout',async()=>{
 let creates=0;
 const h=harness(null,async path=>path.endsWith('/order')&&++creates===1?{error:'Your bag or delivery details changed. Start a new payment.'}:path.endsWith('/cancel')?response('SW000002','cancelled'):response('SW000002'));
 await flush();const paying=h.value.pay(details);await flush();
 const calls=h.calls.filter(call=>call.path.endsWith('/order'));
 assert.equal(calls.length,2);assert.notEqual(calls[0].body.requestId,calls[1].body.requestId);assert.equal(h.instances.length,1);assert.equal(h.value.error,'');
 h.instances[0].options.modal.ondismiss();await paying;
});

test('conflict refresh is bounded and uncertain network failures never create a second attempt',async()=>{
 for(const error of ['Your bag or delivery details changed, including prices or discounts. Start a new payment.','The database could not be reached.']){
  const h=harness(null,async()=>({error}));await flush();await h.value.pay(details);await flush();
  assert.equal(h.calls.length,error.startsWith('Your bag')?2:1);assert.equal(h.instances.length,0);assert.equal(h.value.error,error);
 }
});

test('an already authorized attempt waits for capture without reopening Razorpay',async()=>{
 const h=harness(null,async()=>response('SW000001','authorized'));await flush();await h.value.pay(details);await flush();
 assert.equal(h.instances.length,0);assert.equal(h.value.order.payment.status,'authorized');assert.equal(h.value.paid,null);
});
