"use client";
import { createContext, useContext, useEffect, useReducer, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { initialState } from "@/data/local-seed";
import { parseSnapshot, validProduct } from "@/lib/local-validation";
import { CATALOGUE_STORAGE_KEY } from "@/lib/product-persistence";
import { BrowserCart, BROWSER_CART_KEY } from "@/lib/browser-cart";
import { cartError } from "@/lib/local-commerce";
import type { Product } from "@/types/product";
import type { Banner, Coupon, LocalState, OrderStatus } from "@/types/local-store";
export type StoreResult = { checkout?: import("@/types/payment").PaymentCheckout; order?: import("@/types/local-store").DemoOrder; error: string; id?: string; total?: number; cart?: import("@/types/local-store").CartItem[] };
type Result = StoreResult;
interface Store {
  paymentRequest: (path: string, command: object) => Promise<Result>;
  state: LocalState; ready: boolean; storageError: string; today: string;
  catalogueError: string; catalogueOnline: boolean; cartSyncError: string; retryCart: ()=>Promise<Result>; retryCatalogue: ()=>Promise<void>;
  importProducts: () => Promise<Result>; importWorkspace: () => Promise<Result>;
  addToCart: (slug:string,variantId:string,quantity:number)=>Result;
  setQuantity: (slug:string,variantId:string,quantity:number)=>Result;
  removeItem: (slug:string,variantId:string)=>Result;
  applyCoupon: (code:string)=>Promise<Result>; removeCoupon: ()=>Promise<Result>;
  saveProduct: (product:Product,originalSlug?:string)=>Promise<Result>;
  archiveProduct: (slug:string)=>Promise<Result>;
  saveCategory: (name:string,originalId?:string,details?:{image:string;description:string})=>Promise<Result>;
  deleteCategory: (id:string)=>Promise<Result>;
  deleteProduct: (slug:string)=>Promise<Result>;
  saveCoupon: (coupon:Coupon)=>Promise<Result>; toggleCoupon: (id:string)=>Promise<Result>; deleteCoupon: (id:string)=>Promise<Result>;
  saveBanner: (banner:Banner)=>Promise<Result>;
  saveHomeBanner: (banner:import("@/types/home-banner").HomeBanner,originalId?:string,revision?:string)=>Promise<Result>;
  setHomeBannerStatus: (id:string,status:import("@/types/home-banner").HomeBannerStatus,revision:string)=>Promise<Result>;
  deleteHomeBanner: (id:string,revision:string)=>Promise<Result>;
  setOrderStatus: (id:string,status:OrderStatus)=>Promise<Result>;
  placeOrder: (checkoutDetails?:import("@/types/local-store").CheckoutDetails)=>Promise<Result>; reset: ()=>Promise<Result>;
}
const Context=createContext<Store|null>(null);
const empty:LocalState={...initialState,products:[],cart:[],coupons:[],couponCode:"",orders:[]};
type Wrapper={data:LocalState;loaded:boolean};
type Action={type:'loaded'}|{type:'remote';data:LocalState}|{type:'products';products:Product[]}|{type:'cart';data:Pick<LocalState,'cart'|'couponCode'|'coupons'>;keepCoupons:boolean};
function reducer(state:Wrapper,action:Action):Wrapper {
  if(action.type==='loaded')return{...state,loaded:true};
  if(action.type==='products')return{...state,data:{...state.data,products:action.products}};
  if(action.type==='cart')return{...state,data:{...state.data,...action.data,...(action.keepCoupons?{coupons:state.data.coupons}:{})}};
  return{...state,data:action.data};
}
export function LocalStoreProvider({children}:{children:React.ReactNode}) {
  const pathname=usePathname();
  const preview=pathname==='/banner-preview'||pathname==='/product-preview';
  const checkout=pathname==='/checkout';
  const admin=pathname.startsWith('/admin')&&pathname!=='/admin/login';
  const [store,dispatch]=useReducer(reducer,{data:empty,loaded:false});
  const [ready,setReady]=useState(false);
  const [loadedScope,setLoadedScope]=useState<'admin'|'store'|null>(null);
  const [online,setOnline]=useState(false);
  const [error,setError]=useState('');
  const [today,setToday]=useState('2026-10-14');
  const [browserCart]=useState(()=>new BrowserCart(async()=>({error:'Your cart is connecting.'}),async task=>navigator.locks?await navigator.locks.request('aerovate-cart-sync',task):await task()));
  const browserSnapshot=useSyncExternalStore(browserCart.subscribe,browserCart.getSnapshot,browserCart.getSnapshot);
  const displayedState={...store.data,cart:admin?store.data.cart:browserSnapshot.cart};
  const legacy=useRef<LocalState>(initialState);
  const epoch=useRef(0);
  const active=useRef(0);
  const queue=useRef<Promise<unknown>>(Promise.resolve());
  const checkoutKey=useRef<string|null>(null);
  const refreshCatalogue=useRef<()=>Promise<void>>(async()=>{});
  useEffect(()=>{browserCart.setSender(command=>mutate('/api/cart',command,command.requestId));});
  useEffect(()=>{
    let storage:Storage|undefined;
    try{storage=window.localStorage;}catch{/* Use memory when storage is blocked. */}
    browserCart.connect(storage);
    const retry=()=>{void browserCart.flush();};
    const changed=(event:StorageEvent)=>{if(event.key===BROWSER_CART_KEY)browserCart.reload();};
    window.addEventListener('online',retry);window.addEventListener('focus',retry);window.addEventListener('storage',changed);
    const timer=setInterval(retry,30_000);
    return()=>{clearInterval(timer);window.removeEventListener('online',retry);window.removeEventListener('focus',retry);window.removeEventListener('storage',changed);};
  },[browserCart]);
  useEffect(()=>{
    const connected=store.loaded&&ready&&loadedScope==='store'&&!admin&&!preview;
    browserCart.setReady(connected);
  },[browserCart,store.loaded,ready,loadedScope,admin,preview]);
  useEffect(()=>{
    try {
      const backup=localStorage.getItem('aerovate-workspace-backup-v1');
      const raw=backup??localStorage.getItem(CATALOGUE_STORAGE_KEY);
      legacy.current=(raw?parseSnapshot(raw):null)??initialState;
      const productsBackup=localStorage.getItem('aerovate-product-backup-v1');
      if(productsBackup){try{const products=JSON.parse(productsBackup);if(Array.isArray(products)&&products.every(validProduct))legacy.current={...legacy.current,products};}catch{/* Keep validated legacy data. */}}
      if(!backup)localStorage.setItem('aerovate-workspace-backup-v1',JSON.stringify({version:2,state:legacy.current}));
    }catch{/* Browser storage is optional; all live data is fetched from Firebase. */}
    dispatch({type:'loaded'});
  },[]);
  useEffect(()=>{
    if(!store.loaded||preview)return;
    const controller=new AbortController();
    async function refresh(migrate=false) {
      if(active.current||controller.signal.aborted)return;
      const id=++epoch.current;
      const cartRevision=browserCart.getRevision();
      try{
        const response=await fetch(admin?'/api/admin/workspace':'/api/store',{cache:'no-store',signal:controller.signal});
        const body=await response.json();
        if(!response.ok)throw new Error(body.error||'Your data could not be loaded.');
        let state=body.state as LocalState;
        if(migrate&&(legacy.current.cart.length||legacy.current.couponCode)){
          const imported=await fetch('/api/cart',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'importCart',cart:legacy.current.cart,couponCode:legacy.current.couponCode,requestId:crypto.randomUUID()}),signal:controller.signal});
          const result=await imported.json();if(!imported.ok)throw new Error(result.error||'Your previous bag could not be imported.');
          state={...state,cart:result.cartState.cart,couponCode:result.cartState.couponCode,...(!admin?{coupons:result.cartState.coupons}:{})};
        }
        if(id!==epoch.current||controller.signal.aborted)return;
        if(!admin)browserCart.acceptServer(state.cart,cartRevision);
        dispatch({type:'remote',data:state});setOnline(true);setError('');
      }catch(failure){if(controller.signal.aborted||id!==epoch.current)return;setOnline(false);setError(failure instanceof Error?failure.message:'The database could not be reached. Please retry.');}
      finally{if(!controller.signal.aborted&&id===epoch.current){setLoadedScope(admin?'admin':'store');setReady(true);}}
    }
    refreshCatalogue.current=()=>refresh();
    void refresh(true);
    // Keep the checkout form and gateway session steady. Cart edits and payment
    // actions still sync explicitly; catalogue polling resumes after checkout.
    if(checkout)return()=>controller.abort();
    const visible=()=>{if(!document.hidden)void refresh();};
    window.addEventListener('focus',visible);
    const interval=setInterval(visible,30_000);
    return()=>{controller.abort();window.removeEventListener('focus',visible);clearInterval(interval);};
  },[store.loaded,admin,preview,checkout,browserCart]);
  useEffect(()=>{const update=()=>setToday(new Date().toISOString().slice(0,10));const timer=setInterval(update,60_000);const first=setTimeout(update,0);return()=>{clearInterval(timer);clearTimeout(first);};},[]);
  function mutate(path:string,command:object,requestId?:string):Promise<Result> {
    if(!ready)return Promise.resolve({error:'Please wait for your data to load.'});
    const key=requestId??crypto.randomUUID();
    const action=async():Promise<Result>=>{
      active.current++;epoch.current++;
      const cartRevision=browserCart.getRevision();
      try{
        const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...command,requestId:key})});
        const body=await response.json();
        if(!response.ok)return{error:body.error||'Changes could not be saved. Please retry.'};
        epoch.current++;
        if(body.cartState)dispatch({type:'cart',data:body.cartState,keepCoupons:admin});
        else if(body.state){if(!admin)browserCart.acceptServer(body.state.cart,cartRevision);dispatch({type:'remote',data:body.state});}
        else if(Array.isArray(body.products))dispatch({type:'products',products:body.products});
        setOnline(true);setError('');
        return{error:'',...(body.checkout?{checkout:body.checkout}:{}),...(body.order?{order:body.order}:{}),...(body.cartState?{cart:body.cartState.cart}:body.state?{cart:body.state.cart}:{}),...(body.order?{id:body.order.id,total:body.order.total}:{})};
      }catch{return{error:'The database could not be reached. Your changes have not been confirmed. Please retry.'};}
      finally{active.current--;}
    };
    const result=queue.current.then(action,action);queue.current=result;return result;
  }
  const cart=(command:object,key?:string)=>mutate('/api/cart',command,key);
  const workspace=(command:object)=>mutate('/api/admin/workspace',command);
  const changeCart=(command:Parameters<BrowserCart['change']>[0])=>browserCart.change(command);
  return<Context.Provider value={{state:displayedState,ready:store.loaded&&ready&&loadedScope===(admin?'admin':'store'),storageError:admin?'':browserSnapshot.storageError,today,catalogueError:error||(!admin?browserSnapshot.error:''),catalogueOnline:online,cartSyncError:admin?'':browserSnapshot.error,retryCart:()=>browserCart.flush(),
    retryCatalogue:()=>refreshCatalogue.current(),
    paymentRequest:(path,command)=>mutate(path,command,'requestId' in command&&typeof command.requestId==='string'?command.requestId:undefined),
    importProducts:()=>mutate('/api/admin/products',{action:'import',products:legacy.current.products}),
    importWorkspace:()=>workspace({action:'importWorkspace',banner:legacy.current.banner,coupons:legacy.current.coupons,orders:legacy.current.orders}),
    addToCart:(slug,variantId,quantity)=>{
      if(!ready)return {error:'Please wait for your data to load.'};
      if(!Number.isInteger(quantity)||quantity<1||quantity>99)return {error:'Choose a whole-number quantity between 1 and 99.'};
      const existing=browserCart.getSnapshot().cart.find(item=>item.slug===slug&&item.variantId===variantId)?.quantity??0;
      const error=cartError({slug,variantId,quantity:existing+quantity},store.data.products);
      if(error)return {error};
      return changeCart({action:'set',slug,variantId,quantity:existing+quantity,requestId:crypto.randomUUID()});
    },
    setQuantity:(slug,variantId,quantity)=>{
      const error=cartError({slug,variantId,quantity},store.data.products);
      const existing=browserCart.getSnapshot().cart.find(item=>item.slug===slug&&item.variantId===variantId)?.quantity??0;
      return error&&!(Number.isInteger(quantity)&&quantity>=1&&quantity<existing)?{error}:changeCart({action:'set',slug,variantId,quantity,requestId:crypto.randomUUID()});
    },
    removeItem:(slug,variantId)=>changeCart({action:'remove',slug,variantId,requestId:crypto.randomUUID()}),
    applyCoupon:async code=>{const synced=await browserCart.flush();return synced.error?synced:cart({action:'coupon',code});},removeCoupon:async()=>{const synced=await browserCart.flush();return synced.error?synced:cart({action:'removeCoupon'});},
    saveProduct:(product,originalSlug)=>mutate('/api/admin/products',{action:'save',product,...(originalSlug?{originalSlug}:{})}),
    saveCategory:(name,originalId,details)=>mutate('/api/admin/categories',{name,...details,...(originalId?{originalId}:{})}),
    deleteCategory:id=>mutate('/api/admin/categories',{action:'delete',id,confirmed:true}),
    deleteProduct:slug=>mutate('/api/admin/products',{action:'delete',slug,confirmed:true}),
    archiveProduct:slug=>mutate('/api/admin/products',{action:'archive',slug}),
    saveCoupon:coupon=>workspace({action:'coupon',coupon}),toggleCoupon:id=>workspace({action:'toggleCoupon',id}),deleteCoupon:id=>workspace({action:'deleteCoupon',id,confirmed:true}),
    saveHomeBanner:(banner,originalId,revision)=>mutate('/api/admin/banners',{action:'save',banner,...(originalId?{originalId,revision}:{})}),
    setHomeBannerStatus:(id,status,revision)=>mutate('/api/admin/banners',{action:'status',id,status,revision}),
    deleteHomeBanner:(id,revision)=>mutate('/api/admin/banners',{action:'delete',id,revision,confirmed:true}),
    saveBanner:banner=>workspace({action:'banner',banner}),setOrderStatus:(id,status)=>workspace({action:'orderStatus',id,status}),
    placeOrder:async(checkoutDetails)=>{const synced=await browserCart.flush();if(synced.error)return synced;checkoutKey.current??=crypto.randomUUID();const result=await cart({action:'checkout',...(checkoutDetails?{checkoutDetails}:{})},checkoutKey.current);if(!result.error)checkoutKey.current=null;return result;},
    reset:()=>Promise.resolve(changeCart({action:'clear',requestId:crypto.randomUUID()})),
  }}>{children}</Context.Provider>;
}
export function useLocalStore(){const store=useContext(Context);if(!store)throw new Error('LocalStoreProvider is required');return store;}
export function LocalNotice(){
  const{catalogueError,storageError,cartSyncError,retryCart,retryCatalogue}=useLocalStore();
  const[retrying,setRetrying]=useState(false);
  const notice=catalogueError||storageError;
  async function reconnect(){if(retrying)return;setRetrying(true);try{await retryCatalogue();await retryCart();}finally{setRetrying(false);}}
  return notice?<p className="storage-notice" role="status">{notice}{catalogueError&&<button type="button" className="text-button" disabled={retrying} onClick={()=>void reconnect()}>{retrying?'Connecting…':'Retry connection'}</button>}{cartSyncError&&<button type="button" className="text-button" disabled={retrying} onClick={()=>void retryCart()}>Retry cart sync</button>}</p>:null;
}
