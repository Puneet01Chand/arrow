'use client';
import { displayPhone } from '@/lib/phone-country';
import { useEffect, useRef, useState } from 'react';
import { MapPin, Plus, Pencil, Trash2 } from 'lucide-react';
import type { CheckoutDetails, OrderCustomer } from '@/types/local-store';
import type { SavedAddress } from '@/lib/customer-addresses';
import { DetailsForm } from './checkout-details-form';
async function addressesRequest(body?:object,signal?:AbortSignal):Promise<SavedAddress[]> {
  const response=await fetch('/api/customer/addresses',{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',signal,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
  const data=await response.json();
  if(!response.ok||!Array.isArray(data.addresses))throw new Error(data.error??'Unable to load saved addresses. Please retry.');
  return data.addresses;
}
export function CheckoutAddresses({customer,initial,disabled,onContinue}:{customer:OrderCustomer|null;initial?:CheckoutDetails;disabled:boolean;onContinue:(details:CheckoutDetails)=>void}){
  const [book,setBook]=useState<{uid:string;addresses:SavedAddress[]}|null>(null);
  const [editor,setEditor]=useState<{id?:string;details?:CheckoutDetails}|null>(null);
  const [save,setSave]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [retry,setRetry]=useState(0),[loaded,setLoaded]=useState(false);
  const operation=useRef(false),readVersion=useRef(0);
  const uid=customer?.uid;
  useEffect(()=>{
    if(!uid)return;
    const controller=new AbortController();
    const version=++readVersion.current;
    void addressesRequest(undefined,controller.signal).then(addresses=>{if(!controller.signal.aborted&&version===readVersion.current){setBook({uid,addresses});setLoaded(true);setError('');}}).catch(failure=>{if(!controller.signal.aborted&&version===readVersion.current){setError(failure instanceof Error?failure.message:'Unable to load addresses.');setLoaded(true);}});
    return()=>controller.abort();
  },[uid,retry]);
  const addresses=book&&book.uid===uid?book.addresses:[];
  const locked=disabled||busy||!!uid&&!loaded;
  async function submit(details:CheckoutDetails){
    if(locked||operation.current||!uid)return;
    operation.current=true;readVersion.current++;
    setError('');setBusy(true);
    try{
      if(save||editor?.id){const addresses=await addressesRequest({action:'save',...(editor?.id?{id:editor.id}:{}),details});setBook({uid,addresses});setEditor(null);}
      onContinue(details);
    }catch(failure){setError(failure instanceof Error?failure.message:'Address could not be saved.');}
    finally{operation.current=false;setBusy(false);setLoaded(true);}
  }
  async function remove(id:string){
    if(locked||operation.current||!uid)return;
    operation.current=true;readVersion.current++;
    setBusy(true);setError('');
    try{setBook({uid,addresses:await addressesRequest({action:'delete',id})});if(editor?.id===id)setEditor(null);}
    catch(failure){setError(failure instanceof Error?failure.message:'Address could not be deleted.');}
    finally{operation.current=false;setBusy(false);setLoaded(true);}
  }
  return <div className="checkout-addresses">
    {uid&&!loaded&&<p role="status" className="checkout-muted">Loading your saved addresses…</p>}
    {addresses.length>0&&<><div className="checkout-addresses-heading"><h3><MapPin size={18}/>Saved addresses</h3><button type="button" className="text-button" disabled={locked} onClick={()=>{setEditor({});setSave(true);}}><Plus size={16}/>Add new</button></div><div className="checkout-address-list">{addresses.map(({id,details})=><article key={id} className="checkout-saved-address"><strong>{details.firstName} {details.lastName}</strong><p>{details.address}<br/>{details.city}, {details.region} {details.postalCode}<br/>{displayPhone(details.phone)}</p><div className="checkout-address-actions"><button type="button" className="button button-outline" disabled={locked} onClick={()=>onContinue(details)}>Use this address</button><button type="button" className="text-button" disabled={locked} aria-label={`Edit address at ${details.address}`} onClick={()=>{setEditor({id,details});setSave(true);}}><Pencil size={15}/>Edit</button><button type="button" className="text-button" disabled={locked} aria-label={`Delete address at ${details.address}`} onClick={()=>void remove(id)}><Trash2 size={15}/>Delete</button></div></article>)}</div></>}
    {(editor||!addresses.length)&&<div className="checkout-address-editor"><div className="checkout-addresses-heading"><h3>{editor?.id?'Edit address':addresses.length?'New address':'Delivery address'}</h3>{addresses.length>0&&<button className="text-button" type="button" disabled={locked} onClick={()=>setEditor(null)}>Cancel</button>}</div><DetailsForm key={editor?.id??(editor?'new':'initial')} customer={customer} initial={editor?editor.details:initial} disabled={locked||!!uid&&!loaded} onContinue={details=>void submit(details)}/>{!editor?.id&&<label className="checkbox-label"><input type="checkbox" checked={save} disabled={locked} onChange={event=>setSave(event.target.checked)}/>Save this address to my account for next time</label>}</div>}
    {error&&<div role="alert"><p className="form-error">{error}</p><button type="button" className="text-button" disabled={locked} onClick={()=>{setLoaded(false);setRetry(value=>value+1);}}>Retry loading addresses</button></div>}
  </div>;
}
