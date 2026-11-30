import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
const require=createRequire(import.meta.url);
const ts=require('typescript');
const carts=require('/tmp/aerovate-firebase-tests/lib/browser-cart.js');
async function flush(){for(let i=0;i<40;i++)await Promise.resolve();}

// Exercise the actual provider's mount, route changes, focus listeners and timers.
function mount(initialPath,initialCart=[],fetchReply) {
 let pathname=initialPath,cursor=0,queued=false,value;const slots=[],listeners=new Map(),timers=new Map(),requests=[],history=[];
 const data={products:[],cart:initialCart,coupons:[],couponCode:'',orders:[],banner:{}};
 const saved=new Map(),storage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)};
 function schedule(){if(!queued){queued=true;queueMicrotask(()=>{queued=false;render();});}}
 const react={
  createContext:()=>({Provider:'Provider'}),
  useState(initial){const index=cursor++;if(!slots[index])slots[index]={value:typeof initial==='function'?initial():initial};return [slots[index].value,next=>{next=typeof next==='function'?next(slots[index].value):next;if(!Object.is(next,slots[index].value)){slots[index].value=next;schedule();}}];},
  useReducer(reducer,initial){const index=cursor++;if(!slots[index])slots[index]={value:initial};return [slots[index].value,action=>{slots[index].value=reducer(slots[index].value,action);schedule();}];},
  useRef(initial){const index=cursor++;return slots[index]??(slots[index]={current:initial});},
  useSyncExternalStore(subscribe,get){const index=cursor++;if(!slots[index])slots[index]={unsubscribe:subscribe(schedule)};return get();},
  useEffect(effect,deps){const index=cursor++,prior=slots[index];if(!prior||!deps||deps.some((value,i)=>!Object.is(value,prior.deps[i]))){prior?.cleanup?.();const slot=slots[index]={deps};queueMicrotask(()=>{slot.cleanup=effect();});}},
 };
 const sandbox={exports:{},require(name){if(name==='react')return react;if(name==='react/jsx-runtime')return {jsx:(_type,props)=>{value=props.value;return props;}};if(name==='next/navigation')return {usePathname:()=>pathname};if(name==='@/data/local-seed')return {initialState:{...data,cart:[]}};if(name==='@/lib/local-validation')return {parseSnapshot:()=>null,validProduct:()=>true};if(name==='@/lib/product-persistence')return {CATALOGUE_STORAGE_KEY:'legacy'};if(name==='@/lib/browser-cart')return carts;if(name==='@/lib/local-commerce')return {cartError:()=>''};throw new Error(name);},
  localStorage:storage,window:{localStorage:storage,addEventListener(name,callback){if(!listeners.has(name))listeners.set(name,new Set());listeners.get(name).add(callback);},removeEventListener(name,callback){listeners.get(name)?.delete(callback);}},document:{hidden:false},navigator:{},AbortController,
  setInterval(callback,delay){const id={callback,delay};timers.set(id,id);return id;},clearInterval:id=>timers.delete(id),setTimeout:()=>0,clearTimeout(){},
  fetch:async(url)=>{requests.push(url);return fetchReply?fetchReply(url,data):{ok:true,json:async()=>({state:structuredClone(data)})};},
 };
 const compiled=ts.transpileModule(readFileSync('src/components/local/local-store.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 runInNewContext(compiled,sandbox);
 function render(){cursor=0;sandbox.exports.LocalStoreProvider({children:null});history.push(value.ready);}
 render();return {get value(){return value;},requests,history,navigate(path){pathname=path;render();},focus(){for(const callback of listeners.get('focus')??[])callback();},tick(){for(const timer of timers.values())if(timer.delay===30_000)timer.callback();},cleanup(){for(const slot of slots){slot?.cleanup?.();slot?.unsubscribe?.();}}};
}

test('checkout loads once and stays ready through repeated focus and 30-second ticks',async()=>{
 const page=mount('/checkout');await flush();assert.equal(page.value.ready,true);assert.equal(page.requests.length,1);
 const start=page.history.length;
 for(let i=0;i<3;i++){page.focus();page.tick();await flush();}
 assert.equal(page.requests.length,1);assert.ok(page.history.slice(start).every(Boolean));page.cleanup();
});

test('catalogue polling pauses on checkout and resumes when browsing again',async()=>{
 const page=mount('/products');await flush();assert.equal(page.requests.length,1);
 page.tick();await flush();assert.equal(page.requests.length,2);
 page.navigate('/checkout');await flush();const entering=page.requests.length;
 page.focus();page.tick();await flush();assert.equal(page.requests.length,entering);assert.equal(page.value.ready,true);
 page.navigate('/products');await flush();const leaving=page.requests.length;
 page.tick();await flush();assert.equal(page.requests.length,leaving+1);page.cleanup();
});

test('Add to bag rejects zero, negative and fractional additions without altering an existing bag',async()=>{
 const page=mount('/products',[{slug:'product',variantId:'color',quantity:2}]);await flush();
 for(const quantity of [0,-1,1.5,NaN,100])assert.match(page.value.addToCart('product','color',quantity).error,/whole-number quantity/);
 assert.equal(page.value.state.cart[0].quantity,2);page.cleanup();
});

test('failed checkout catalogue requests can recover explicitly without losing readiness or restarting polling',async()=>{
 let online=false;
 const page=mount('/checkout',[],(_url,data)=>online?{ok:true,json:async()=>({state:structuredClone(data)})}:{ok:false,json:async()=>({error:'Temporary catalogue failure'})});
 await flush();
 assert.equal(page.value.ready,true);assert.match(page.value.catalogueError,/Temporary catalogue failure/);
 online=true;await page.value.retryCatalogue();await flush();
 assert.equal(page.value.ready,true);assert.equal(page.value.catalogueError,'');assert.equal(page.requests.length,2);
 page.focus();page.tick();await flush();assert.equal(page.requests.length,2);page.cleanup();
});
