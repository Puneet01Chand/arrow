import { invalidatePublicCatalogue } from "@/lib/public-catalogue";
import { NextRequest } from "next/server";
import { getWorkspace, changeWorkspace } from "@/lib/firebase-workspace";
import { shopperState } from "@/lib/cloud-commerce";
import { requireAdmin, shopperSession, storeCommand, storeResponse, storeFailure } from "@/lib/store-api";
import { uploadImage } from "@/lib/imagekit";
import { validateUploadedImage } from "@/lib/image-upload-validation";
export async function GET(request:NextRequest) {
  try{requireAdmin(request);const session=shopperSession(request);return storeResponse({state:shopperState(await getWorkspace(),session.id,true)},session);}catch(error){return storeFailure(error);}
}
export async function POST(request:NextRequest) {
  try{
    requireAdmin(request);const command=await storeCommand(request,2_000_000);
    // Upgrade older embedded banner images to ImageKit before persisting the reference.
    if(command&&typeof command==='object'&&'banner' in command&&command.banner&&typeof command.banner==='object'&&'image' in command.banner&&typeof command.banner.image==='string'&&command.banner.image.startsWith('data:image/')){
      const match=/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(command.banner.image);
      if(match){const file=new File([Buffer.from(match[2],'base64')],'banner',{type:match[1]});const checked=await validateUploadedImage(file);command.banner.image=(await uploadImage(checked.buffer,checked.extension,'banner')).url;}
    }
    const{data}=await changeWorkspace(command);invalidatePublicCatalogue();const session=shopperSession(request);return storeResponse({state:shopperState(data,session.id,true)},session);
  }catch(error){return storeFailure(error);}
}
