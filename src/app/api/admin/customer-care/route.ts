import { NextRequest } from "next/server";
import { getCareEditorPages, saveCarePage } from "@/lib/firebase-customer-care";
import { requireAdmin, storeCommand, storeResponse, storeFailure } from "@/lib/store-api";
export async function GET(request:NextRequest){try{requireAdmin(request);return storeResponse({pages:await getCareEditorPages()});}catch(error){return storeFailure(error);}}
export async function POST(request:NextRequest){try{requireAdmin(request);const input=await storeCommand(request,800_000);return storeResponse({pages:await saveCarePage(input)});}catch(error){return storeFailure(error);}}
