import { CatalogueError } from "@/lib/cloud-catalogue";
import { ADMIN_COOKIE, validAdminSession } from "@/lib/admin-session";
import { NextRequest } from "next/server";
import { changeShopperCart } from "@/lib/firebase-workspace";
import { shopperState } from "@/lib/cloud-commerce";
import { shopperSession, storeCommand, storeResponse, storeFailure } from "@/lib/store-api";
import { requireCustomer } from "@/lib/customer-auth";
import { databaseRequest } from "@/lib/firebase-admin";
import { isCartOnlyCommand, persistCart } from "@/lib/cart-persistence";
export async function POST(request:NextRequest) {
  try{
    const command=await storeCommand(request);
    if(command&&typeof command==='object'&&'action' in command&&command.action==='checkout')throw new CatalogueError("Use secure Razorpay test checkout to place an order.",409);
    const session=shopperSession(request);
    if(isCartOnlyCommand(command)) return storeResponse({cartState:await persistCart(databaseRequest,session.id,command)},session);
    const customer=command && typeof command==='object' && 'action' in command && command.action==='checkout' ? await requireCustomer(request) : undefined;
    const{data,result}=await changeShopperCart(session.id,command,customer);
    return storeResponse({state:shopperState(data,session.id,validAdminSession(request.cookies.get(ADMIN_COOKIE)?.value)),...(result?{order:{...result,notification:undefined,customerNotification:undefined}}:{})},session);
  }catch(error){return storeFailure(error);}
}
