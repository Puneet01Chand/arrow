import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, validAdminSession } from "./admin-session";
import { CatalogueError } from "./cloud-catalogue";
import { createShopper, readShopper, SHOPPER_COOKIE, SHOPPER_SECONDS } from "./shopper-session";
export function requireAdmin(request:NextRequest) {
  if(!validAdminSession(request.cookies.get(ADMIN_COOKIE)?.value)) throw new CatalogueError("Your admin session has expired. Sign in again.",401);
}
export function shopperSession(request:NextRequest) {
  const id=readShopper(request.cookies.get(SHOPPER_COOKIE)?.value);
  const session=id?{id,token:undefined}:createShopper();
  return {...session,secure:request.nextUrl.protocol==='https:'||process.env.VERCEL==='1'};
}
export function storeResponse(body:object,session?:ReturnType<typeof shopperSession>,status=200) {
  const response=NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
  if(session?.token) response.cookies.set(SHOPPER_COOKIE,session.token,{httpOnly:true,sameSite:'lax',secure:session.secure,path:'/',maxAge:SHOPPER_SECONDS});
  return response;
}
export function storeFailure(error:unknown) { return storeResponse({error:error instanceof CatalogueError?error.message:'The database could not be reached. Your changes have not been confirmed. Please retry.'},undefined,error instanceof CatalogueError?error.status:502); }
const attempts=new Map<string,{count:number;until:number}>();
export async function storeCommand(request:NextRequest,limit=100_000):Promise<unknown> {
  if(request.headers.get('origin')!==request.nextUrl.origin) throw new CatalogueError('Invalid request origin.',403);
  const now=Date.now();
  for(const[key,value]of attempts)if(value.until<=now)attempts.delete(key);
  const key=request.cookies.get(SHOPPER_COOKIE)?.value??request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()??'new-session';
  const attempt=attempts.get(key);
  if((attempt?.count??0)>=120||(!attempt&&attempts.size>=10000))throw new CatalogueError('Too many requests. Please wait a minute and retry.',429);
  attempts.set(key,{count:(attempt?.count??0)+1,until:attempt?.until??now+60_000});
  if(!request.headers.get('content-type')?.includes('application/json')) throw new CatalogueError('Send data as JSON.',415);
  const reader=request.body?.getReader();if(!reader) throw new CatalogueError('Data is required.');
  try{const chunks:Uint8Array[]=[];let size=0;while(true){const{done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw new CatalogueError('The submitted data is too large.',413);}chunks.push(value);}try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new CatalogueError('The submitted JSON is invalid.');}}finally{reader.releaseLock();}
}
