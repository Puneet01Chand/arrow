import { cleanCheckoutDetails } from './checkout-details';
import { CatalogueError } from './cloud-catalogue';
import type { CheckoutDetails } from '../types/local-store';
export interface SavedAddress { id:string; details:CheckoutDetails }
export type AddressBooks=Record<string,{initialized:true;entries:SavedAddress[]}>;
export function readAddressBooks(raw:unknown):AddressBooks {
  if(raw==null)return {};
  if(typeof raw!=='object'||Array.isArray(raw))throw new CatalogueError('Saved addresses could not be read.',502);
  const books:AddressBooks={};
  for(const [key,value] of Object.entries(raw)){
    const entries=value&&typeof value==='object'&&'initialized' in value&&value.initialized===true?('entries' in value?value.entries:[])??[]:undefined;
    if(!/^[a-f0-9]{64}$/.test(key)||!Array.isArray(entries)||entries.length>10)throw new CatalogueError('Saved addresses could not be read.',502);
    books[key]={initialized:true,entries:entries.map(item=>{
      const details=cleanCheckoutDetails(item?.details);
      if(!details||typeof item?.id!=='string'||! /^[a-zA-Z0-9-]{8,80}$/.test(item.id))throw new CatalogueError('Saved addresses could not be read.',502);
      return {id:item.id,details};
    })};
    if(new Set(books[key].entries.map(a=>a.id)).size!==books[key].entries.length)throw new CatalogueError('Saved addresses could not be read.',502);
  }
  return books;
}
export function changeAddresses(books:AddressBooks,key:string,input:unknown,newId:string):AddressBooks {
  if(!/^[a-f0-9]{64}$/.test(key))throw new CatalogueError('Invalid customer account.',401);
  if(!input||typeof input!=='object'||Array.isArray(input))throw new CatalogueError('Choose an address action.');
  const body=input as Record<string,unknown>,current=books[key]?.entries??[];
  const id=body.id;
  if(id!==undefined&&(typeof id!=='string'||!current.some(a=>a.id===id)))throw new CatalogueError('Saved address not found.',404);
  if(body.action==='delete'){
    if(!id)throw new CatalogueError('Choose an address to delete.');
    return {...books,[key]:{initialized:true,entries:current.filter(a=>a.id!==id)}};
  }
  if(body.action!=='save')throw new CatalogueError('Choose a valid address action.');
  const details=cleanCheckoutDetails(body.details);
  if(!details)throw new CatalogueError('Complete your delivery name, phone, and address.');
  if(id)return {...books,[key]:{initialized:true,entries:current.map(a=>a.id===id?{id:a.id,details}:a)}};
  if(current.some(a=>JSON.stringify(a.details)===JSON.stringify(details)))return books;
  if(current.length>=10)throw new CatalogueError('You can save up to 10 addresses. Edit or delete an existing address.');
  return {...books,[key]:{initialized:true,entries:[...current,{id:newId,details}]}};
}
