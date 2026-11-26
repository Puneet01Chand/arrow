import { NextRequest } from "next/server";
import { getWorkspace } from "@/lib/firebase-workspace";
import { shopperState } from "@/lib/cloud-commerce";
import { shopperSession, storeResponse, storeFailure } from "@/lib/store-api";
export async function GET(request:NextRequest) {
  try { const session=shopperSession(request);return storeResponse({state:shopperState(await getWorkspace(),session.id)},session); }catch(error){return storeFailure(error);}
}
