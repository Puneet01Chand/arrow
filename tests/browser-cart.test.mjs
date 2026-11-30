import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {BrowserCart,BROWSER_CART_KEY,parseBrowserCart,applyCartEdits}=require('/tmp/aerovate-firebase-tests/lib/browser-cart.js');
const item={slug:'test-paddle',variantId:'blue',quantity:1};
const edit=(quantity,id='request-12345')=>({action:'set',...item,quantity,requestId:id});
const remove={action:'remove',slug:item.slug,variantId:item.variantId,requestId:'remove-request-1'};
const storage=()=>{const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};};
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};
test('local add and remove are saved and visible before any server response',async()=>{
 const disk=storage(),server=deferred();
 const cart=new BrowserCart(()=>server.promise);cart.connect(disk);cart.setReady(true);
 assert.equal(cart.change(edit(2)).error,'');
 assert.equal(cart.getSnapshot().cart[0].quantity,2);
 assert.equal(parseBrowserCart(disk.getItem(BROWSER_CART_KEY)).pending[0].quantity,2);
 cart.change(remove);
 assert.deepEqual(cart.getSnapshot().cart,[]);
 assert.equal(parseBrowserCart(disk.getItem(BROWSER_CART_KEY)).pending[0].action,'remove');
 server.resolve({error:'',cart:[]});await cart.flush();
 assert.equal(cart.getSnapshot().pending,false);
});
test('refresh restores unsynced changes and retries absolute quantities without duplicate adds',async()=>{
 const disk=storage();const first=new BrowserCart(async()=>({error:'offline'}));first.connect(disk);first.setReady(true);
 first.change(edit(3));await first.flush();
 assert.match(first.getSnapshot().error,/saved on this device/);
 const sent=[];const restored=new BrowserCart(async command=>{sent.push(command);return {error:'',cart:[{...item,quantity:command.quantity}]};});
 restored.connect(disk);
 assert.equal(restored.getSnapshot().cart[0].quantity,3);
 // The first request may have committed before the page was closed: do not add 3 again.
 restored.acceptServer([{...item,quantity:3}]);restored.setReady(true);await restored.flush();
 assert.equal(sent[0].action,'set');assert.equal(sent[0].quantity,3);
 assert.equal(restored.getSnapshot().cart[0].quantity,3);
 assert.equal(restored.getSnapshot().pending,false);
});
test('an old in-flight response cannot resurrect a removed product or overwrite a newer quantity',async()=>{
 const disk=storage(),first=deferred();let calls=0;
 const cart=new BrowserCart(async command=>{if(++calls===1)return first.promise;return {error:'',cart:command.action==='remove'?[]:[{...item,quantity:command.quantity}]};});
 cart.connect(disk);cart.setReady(true);cart.change(edit(1));
 const syncing=cart.flush();
 cart.change(edit(4,'newer-request'));cart.change(remove);
 first.resolve({error:'',cart:[item]});await syncing;
 assert.deepEqual(cart.getSnapshot().cart,[]);assert.equal(calls,2);
});
test('rapid quantity changes publish immediately but debounce into one final server save',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const sent=[];
 const cart=new BrowserCart(async command=>{sent.push(command);return {error:'',cart:[{...item,quantity:command.quantity}]};});
 cart.connect(storage());cart.setReady(true);
 for(let quantity=1;quantity<=8;quantity++){
  const result=cart.change(edit(quantity,`request-${quantity}`));
  assert.equal(typeof result.then,'undefined');
  assert.equal(cart.getSnapshot().cart[0].quantity,quantity);
 }
 assert.equal(sent.length,0);t.mock.timers.tick(249);assert.equal(sent.length,0);
 t.mock.timers.tick(1);await cart.flush();
 assert.equal(sent.length,1);assert.equal(sent[0].quantity,8);
});
test('stale refreshes cannot undo a local change, its successful sync, or removal',async()=>{
 const cart=new BrowserCart(async command=>({error:'',cart:command.action==='remove'?[]:[{...item,quantity:command.quantity}]}));
 cart.connect(storage());cart.acceptServer([]);cart.setReady(true);
 const beforeAdd=cart.getRevision();cart.change(edit(2));
 assert.equal(cart.acceptServer([],beforeAdd),false);
 assert.equal(cart.getSnapshot().cart[0].quantity,2);
 const beforeAck=cart.getRevision();await cart.flush();
 assert.equal(cart.acceptServer([],beforeAck),false);
 assert.equal(cart.getSnapshot().cart[0].quantity,2);
 const beforeRemove=cart.getRevision();cart.change(remove);await cart.flush();
 assert.equal(cart.acceptServer([item],beforeRemove),false);
 assert.deepEqual(cart.getSnapshot().cart,[]);
});
test('cart totals recalculate locally while the server is still unavailable',async()=>{
 const {orderTotals}=require('/tmp/aerovate-firebase-tests/lib/local-commerce.js');
 const server=deferred(),cart=new BrowserCart(()=>server.promise);
 cart.connect(storage());cart.setReady(true);
 const totals=()=>orderTotals({cart:cart.getSnapshot().cart,products:[{slug:item.slug,price:500}],couponCode:'',coupons:[]},'2026-10-21').total;
 cart.change(edit(1));assert.equal(totals(),500);
 cart.change(edit(4,'quantity-request'));assert.equal(totals(),2000);
 cart.change(remove);assert.equal(totals(),0);
 server.resolve({error:'',cart:[]});await cart.flush();
});
test('readable but unwritable storage cannot replace newer in-memory changes with its old value',async()=>{
 const old=JSON.stringify({version:1,cart:[item],pending:[]});
 const cart=new BrowserCart(async command=>({error:'',cart:[{...item,quantity:command.quantity}]}));
 cart.connect({getItem:()=>old,setItem:()=>{throw Error('quota');}});cart.setReady(true);
 cart.change(edit(2));cart.change(edit(3,'next-request'));await cart.flush();
 assert.equal(cart.getSnapshot().cart[0].quantity,3);
 assert.equal(cart.getSnapshot().pending,false);
});
test('checkout waits for all queued saves and reports failure while preserving the local cart',async()=>{
 const server=deferred(),cart=new BrowserCart(()=>server.promise);cart.connect(storage());cart.setReady(true);cart.change(edit(2));
 let finished=false;const checkout=cart.flush().then(result=>{finished=true;return result;});
 await Promise.resolve();assert.equal(finished,false);
 server.resolve({error:'Stock changed.'});assert.match((await checkout).error,/Stock changed/);
 assert.equal(cart.getSnapshot().cart[0].quantity,2);assert.equal(cart.getSnapshot().pending,true);
});
test('clearing and re-adding while offline keeps only the latest desired cart',()=>{
 const cart=new BrowserCart(async()=>({error:''}));cart.connect(storage());cart.acceptServer([item]);
 cart.change(edit(4));cart.change({action:'clear',requestId:'clear-request'});cart.change(edit(2,'new-request'));
 assert.deepEqual(cart.getSnapshot().cart,[{...item,quantity:2}]);
});
test('another tab receives local edits and server acknowledgement through the shared journal',async()=>{
 const disk=storage();const a=new BrowserCart(async()=>({error:''})),b=new BrowserCart(async command=>({error:'',cart:[{...item,quantity:command.quantity}]}));
 a.connect(disk);b.connect(disk);a.change(edit(2));b.reload();
 assert.equal(b.getSnapshot().cart[0].quantity,2);
 b.setReady(true);await b.flush();a.reload();
 assert.equal(a.getSnapshot().cart[0].quantity,2);assert.equal(a.getSnapshot().pending,false);
});
test('blocked storage preserves instant in-memory edits and successful synchronization',async()=>{
 const cart=new BrowserCart(async()=>({error:'',cart:[item]}));
 cart.connect({getItem:()=>{throw Error('blocked');},setItem:()=>{throw Error('blocked');}});cart.setReady(true);cart.change(edit(1));
 assert.equal(cart.getSnapshot().cart[0].quantity,1);assert.match(cart.getSnapshot().storageError,/device|storage/);
 await cart.flush();assert.equal(cart.getSnapshot().pending,false);
});
test('malformed or oversized browser cart data is ignored and sensitive extra fields are discarded',()=>{
 for(const raw of ['bad-json','null',JSON.stringify({version:1,cart:[{...item,quantity:0}],pending:[]}),JSON.stringify({version:1,cart:[],pending:[{...edit(1),action:'checkout'}]})])assert.equal(parseBrowserCart(raw),null);
 const clean=parseBrowserCart(JSON.stringify({version:1,cart:[{...item,email:'private'}],pending:[{...edit(2),password:'private'}],token:'private'}));
 assert.ok(clean);assert.ok(!JSON.stringify(clean).includes('private'));
 assert.deepEqual(applyCartEdits([item],[remove]),[]);
});
