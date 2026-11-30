import type { CartItem } from '../types/local-store';

export const BROWSER_CART_KEY = 'aerovate-cart-v1';
type Edit = {requestId:string} & ({action:'clear'} | {action:'remove';slug:string;variantId:string} | {action:'set';slug:string;variantId:string;quantity:number});
type Journal = {version:1;cart:CartItem[];pending:Edit[]};
type Result = {error:string;cart?:CartItem[]};
type Storage = Pick<globalThis.Storage,'getItem'|'setItem'>;
const itemId = (item:{slug:string;variantId:string})=>`${item.slug}:${item.variantId}`;
const text = (value:unknown)=>typeof value==='string'&&value.length>0&&value.length<=80;
function validItems(value:unknown):value is CartItem[] {
  return Array.isArray(value)&&value.length<=200&&value.every(item=>item&&text(item.slug)&&text(item.variantId)&&Number.isInteger(item.quantity)&&item.quantity>=1&&item.quantity<=99)&&new Set(value.map(itemId)).size===value.length;
}
export function parseBrowserCart(raw:string|null):Journal|null {
  try {
    const value=JSON.parse(raw??'null');
    if(!value||value.version!==1||!validItems(value.cart)||!Array.isArray(value.pending)||value.pending.length>200)return null;
    const pending:Edit[]=[];
    for(const edit of value.pending){
      if(!edit||!text(edit.requestId)||!['clear','remove','set'].includes(edit.action))return null;
      if(edit.action==='clear')pending.push({requestId:edit.requestId,action:'clear'});
      else {
        if(!text(edit.slug)||!text(edit.variantId))return null;
        if(edit.action==='set'&&(!Number.isInteger(edit.quantity)||edit.quantity<1||edit.quantity>99))return null;
        pending.push({requestId:edit.requestId,action:edit.action,slug:edit.slug,variantId:edit.variantId,...(edit.action==='set'?{quantity:edit.quantity}:{})} as Edit);
      }
    }
    if(new Set(pending.map(edit=>edit.requestId)).size!==pending.length)return null;
    return {version:1,cart:value.cart.map(({slug,variantId,quantity}:CartItem)=>({slug,variantId,quantity})),pending};
  }catch{return null;}
}
export function applyCartEdits(cart:CartItem[],edits:Edit[]):CartItem[] {
  let items=cart.map(item=>({...item}));
  for(const edit of edits){
    if(edit.action==='clear'){items=[];continue;}
    if(edit.action==='remove'){items=items.filter(item=>itemId(item)!==itemId(edit));continue;}
    const index=items.findIndex(item=>itemId(item)===itemId(edit));
    const item={slug:edit.slug,variantId:edit.variantId,quantity:edit.quantity};
    if(index===-1)items.push(item);else items[index]=item;
  }
  return items;
}

// Durable absolute quantities are safe to replay even if a response is lost.
// Only cart items and pending commands are stored here, never customer details.
export class BrowserCart {
  private base:CartItem[]=[];
  private pending:Edit[]=[];
  private storage?:Storage;
  private listeners=new Set<()=>void>();
  private running:Promise<Result>|null=null;
  private ready=false;
  private revision=0;
  private lastStored:string|null=null;
  private timer:ReturnType<typeof setTimeout>|undefined;
  private snapshot={cart:[] as CartItem[],error:'',storageError:'',pending:false};
  constructor(private send:(edit:Edit)=>Promise<Result>,private lock:(task:()=>Promise<Result>)=>Promise<Result>=task=>task()){}
  setSender(send:(edit:Edit)=>Promise<Result>){this.send=send;}
  getSnapshot=()=>this.snapshot;
  getRevision=()=>this.revision;
  subscribe=(listener:()=>void)=>{this.listeners.add(listener);return()=>{this.listeners.delete(listener);};};
  connect(storage?:Storage){this.storage=storage;if(!storage)this.snapshot={...this.snapshot,storageError:'Browser storage is unavailable. Keep this page open until your cart syncs.'};this.restore();this.publish();}
  setReady(ready:boolean){this.ready=ready;if(ready)this.schedule();else this.cancelTimer();}
  private cancelTimer(){if(this.timer!==undefined){clearTimeout(this.timer);this.timer=undefined;}}
  private schedule(){
    this.cancelTimer();
    if(this.ready&&this.pending.length)this.timer=setTimeout(()=>{this.timer=undefined;void this.flush();},250);
  }
  private restore(){
    try{
      const raw=this.storage?.getItem(BROWSER_CART_KEY)??null;
      if(raw===this.lastStored)return;
      const saved=parseBrowserCart(raw);this.lastStored=raw;
      if(saved){this.base=saved.cart;this.pending=saved.pending;this.revision++;}
    }
    catch{this.snapshot={...this.snapshot,storageError:'Browser storage is unavailable. Keep this page open until your cart syncs.'};}
  }
  reload(){this.restore();if(!this.pending.length)this.snapshot={...this.snapshot,error:''};this.publish();this.schedule();}
  private save(){
    try{const raw=JSON.stringify({version:1,cart:this.base,pending:this.pending} satisfies Journal);this.storage?.setItem(BROWSER_CART_KEY,raw);if(this.storage)this.lastStored=raw;}
    catch{this.snapshot={...this.snapshot,storageError:'Your cart could not be saved on this device. Keep this page open until it syncs.'};}
  }
  private publish(){this.snapshot={...this.snapshot,cart:applyCartEdits(this.base,this.pending),pending:!!this.pending.length};for(const listener of this.listeners)listener();}
  acceptServer(cart:CartItem[],expectedRevision?:number){
    this.restore();
    if(expectedRevision!==undefined&&expectedRevision!==this.revision)return false;
    this.base=cart.map(item=>({...item}));this.revision++;this.save();this.publish();return true;
  }
  change(edit:Edit):Result {
    // Incorporate changes from another tab before writing the shared journal.
    this.restore();
    const pending=edit.action==='clear'?[]:this.pending.filter(previous=>previous.action==='clear'||itemId(previous)!==itemId(edit));
    if(pending.length>=200)return {error:'Your bag has too many pending changes. Please sync it and try again.'};
    if(!validItems(applyCartEdits(this.base,[...pending,edit])))return {error:'Your bag supports up to 200 different variants, with quantities from 1 to 99.'};
    this.pending=[...pending,edit];this.revision++;this.snapshot={...this.snapshot,error:''};this.save();this.publish();
    this.schedule();
    return {error:''};
  }
  flush():Promise<Result> {
    this.cancelTimer();
    if(this.running)return this.running.then(result=>result.error?result:this.pending.length?this.flush():result);
    if(!this.ready)return Promise.resolve({error:this.pending.length?'Wait for your cart to connect before checkout.':''});
    this.restore();
    if(!this.pending.length){if(this.snapshot.error){this.snapshot={...this.snapshot,error:''};this.publish();}return Promise.resolve({error:''});}
    this.running=this.lock(async()=>{
      this.restore();
      while(this.pending.length){
        const edit=this.pending[0];
        let result:Result;
        try{result=await this.send(edit);}catch{result={error:'The store could not be reached. Please retry.'};}
        this.restore();
        // A newer local edit may have replaced this operation while it was in flight.
        if(result.error&&this.pending.some(item=>item.requestId===edit.requestId)){
          const error=`Your cart is saved on this device but has not synced. ${result.error}`;
          this.snapshot={...this.snapshot,error};this.publish();return {error};
        }
        if(result.cart)this.base=result.cart.map(item=>({...item}));
        this.pending=this.pending.filter(item=>item.requestId!==edit.requestId);
        this.revision++;
        this.snapshot={...this.snapshot,error:''};this.save();this.publish();
      }
      return {error:''};
    }).catch(()=>{
      const error='Your cart is saved on this device but could not sync. Please retry.';
      this.snapshot={...this.snapshot,error};this.publish();return {error};
    }).finally(()=>{this.running=null;});
    return this.running;
  }
}
