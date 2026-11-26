import { invalidatePublicCatalogue } from "@/lib/public-catalogue";
import { NextRequest } from "next/server";
import { getWorkspace, transactWorkspace } from "@/lib/firebase-workspace";
import { deleteCategory, readCategories, saveCategory } from "@/lib/managed-categories";
import { CatalogueError } from "@/lib/cloud-catalogue";
import { shopperState } from "@/lib/cloud-commerce";
import { requireAdmin, shopperSession, storeCommand, storeFailure, storeResponse } from "@/lib/store-api";
export async function GET(request:NextRequest) {
  try{requireAdmin(request);const data=await getWorkspace();return storeResponse({categories:readCategories(data.categories,data.products)});}catch(error){return storeFailure(error);}
}
export async function POST(request:NextRequest) {
  try{
    requireAdmin(request);const command=await storeCommand(request,5000);
    const {data}=await transactWorkspace(current=>{
      const categories=readCategories(current.categories,current.products);
      if(command&&typeof command==='object'&&'action' in command&&command.action==='delete') {
        const target=command as {id?:unknown;confirmed?:unknown};
        if(current.bannerManager ? current.bannerManager.items.some(b=>b.status==='active'&&b.destination===`/categories/${target.id}`) : current.banner?.destination===`/categories/${target.id}`)throw new CatalogueError("Change or hide banners linked to this category before deleting it.",409);
        return {data:{...current,categoriesInitialized:true,categories:deleteCategory(categories,current.products,target.id,target.confirmed)},result:null};
      }
      return {data:{...current,categoriesInitialized:true,categories:saveCategory(categories,command)},result:null};
    });
    invalidatePublicCatalogue();
    const session=shopperSession(request);
    return storeResponse({state:shopperState(data,session.id,true)},session);
  }catch(error){return storeFailure(error);}
}
