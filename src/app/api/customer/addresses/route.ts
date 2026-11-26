import { createHash, randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { requireCustomer } from '@/lib/customer-auth';
import { getWorkspace, transactWorkspace } from '@/lib/firebase-workspace';
import { storeCommand, storeResponse, storeFailure } from '@/lib/store-api';
import type { CommerceData } from '@/lib/cloud-commerce';
import { cleanCheckoutDetails } from '@/lib/checkout-details';
import { changeAddresses } from '@/lib/customer-addresses';
const accountKey=(uid:string)=>createHash('sha256').update(uid).digest('hex');
function addressesFor(data:CommerceData,key:string,uid:string){
  if(data.customerAddresses?.[key]!==undefined)return data.customerAddresses[key].entries;
  const unique=new Map();
  for(const order of data.orders.filter(o=>o.customerAccount?.uid===uid)){
    const details=cleanCheckoutDetails(order.checkoutDetails);
    if(details){const id=createHash('sha256').update(JSON.stringify(details)).digest('hex');if(!unique.has(id))unique.set(id,{id,details});}
    if(unique.size>=10)break;
  }
  return [...unique.values()] as import('@/lib/customer-addresses').SavedAddress[];
}
export async function GET(request:NextRequest){
  try{
    const customer=await requireCustomer(request);
    return storeResponse({addresses:addressesFor(await getWorkspace(),accountKey(customer.uid),customer.uid)});
  }catch(error){return storeFailure(error);}
}
export async function POST(request:NextRequest){
  try{
    const input=await storeCommand(request,8_000),customer=await requireCustomer(request);
    const key=accountKey(customer.uid),id=randomUUID();
    const {result}=await transactWorkspace(data=>{
      const customerAddresses=changeAddresses({...data.customerAddresses,[key]:{initialized:true,entries:addressesFor(data,key,customer.uid)}},key,input,id);
      return {data:{...data,customerAddresses},result:customerAddresses[key]?.entries??[]};
    });
    return storeResponse({addresses:result});
  }catch(error){return storeFailure(error);}
}
