import { invalidatePublicCatalogue } from "@/lib/public-catalogue";
import { NextRequest } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getWorkspace, transactWorkspace } from '@/lib/firebase-workspace';
import { changeHomeBanners, homeBanners } from '@/lib/home-banners';
import { readCategories } from '@/lib/managed-categories';
import { shopperState } from '@/lib/cloud-commerce';
import { requireAdmin, shopperSession, storeCommand, storeResponse, storeFailure } from '@/lib/store-api';
export async function GET(request:NextRequest) {
  try{requireAdmin(request);return storeResponse({banners:homeBanners(await getWorkspace())});}catch(error){return storeFailure(error);}
}
export async function POST(request:NextRequest) {
  try {
    requireAdmin(request);const command=await storeCommand(request,12_000);
    const {data}=await transactWorkspace(current=>{
      const destinations=['/','/products','/about','/contact','/cart','/search','/checkout',...readCategories(current.categories,current.products).map(c=>`/categories/${c.id}`),...current.products.filter(p=>p.status==='active').map(p=>`/products/${p.slug}`)];
      return {data:{...current,bannerManager:{version:1 as const,items:changeHomeBanners(homeBanners(current),command,destinations,randomUUID())}},result:null};
    });
    invalidatePublicCatalogue();
    const session=shopperSession(request);return storeResponse({state:shopperState(data,session.id,true)},session);
  }catch(error){return storeFailure(error);}
}
