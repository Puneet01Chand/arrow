import "server-only";
import { databaseRequest } from "./firebase-admin";
import { CatalogueError } from "./cloud-catalogue";
import { adminChange, cartChange, readCommerce, type CommerceData } from "./cloud-commerce";
import type { DemoOrder } from "@/types/local-store";

export async function getWorkspace() {
  const response = await databaseRequest();
  if (!response.ok) throw new CatalogueError("The database is temporarily unavailable. Please retry.", 502);
  return readCommerce(await response.json());
}
export async function transactWorkspace<T>(change: (data: CommerceData) => { data: CommerceData; result: T }) {
  for (let attempt=0;attempt<5;attempt++) {
    const response=await databaseRequest({headers:{"X-Firebase-ETag":"true"}});
    if(!response.ok) throw new CatalogueError("The database is temporarily unavailable. Please retry.",502);
    const {data,result}=change(readCommerce(await response.json()));
    const serialized=JSON.stringify(data);
    if(Buffer.byteLength(serialized)>8_000_000) throw new CatalogueError("The workspace storage limit has been reached. Contact support.",413);
    const etag=response.headers.get('etag'); if(!etag) throw new CatalogueError("The database version could not be confirmed. Please retry.",502);
    const saved=await databaseRequest({method:'PUT',headers:{'Content-Type':'application/json','if-match':etag},body:serialized});
    if(saved.status===412) continue;
    if(!saved.ok) throw new CatalogueError("Changes could not be saved to Firebase. Please retry.",502);
    return {data,result};
  }
  throw new CatalogueError("Another update is in progress. Please retry.",409);
}
export function changeWorkspace(command: unknown) { return transactWorkspace(data=>({data:adminChange(data,command),result:null})); }
export function changeShopperCart(shopper:string,command:unknown,customer?:import("@/types/local-store").OrderCustomer) { return transactWorkspace<DemoOrder|undefined>(data=>{const changed=cartChange(data,shopper,command,Date.now(),customer);return{data:changed.data,result:changed.order};}); }
