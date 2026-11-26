'use client';
import { useEffect, useState } from 'react';
import { DeferredGallery, uploadAdminImage, type GalleryEntry } from '@/lib/deferred-image';
import type { DeferredImageControl } from './use-deferred-image';
export function useProductGallery(initial: string[]) {
  const [gallery] = useState(()=>new DeferredGallery(initial));
  const [,render]=useState(0);const update=()=>render(value=>value+1);
  useEffect(()=>()=>gallery.rows.forEach(row=>row.selection.clear()),[gallery]);
  function control(row:GalleryEntry):DeferredImageControl {
    return {selection:row.selection,error:row.error,progress:row.progress,
      select(file){if(!file)return;try{row.selection.select(file);row.error='';}catch(error){row.error=(error as Error).message;}update();},
      clear(){row.selection.clear();row.error='';update();},
      async resolve(saved){try{row.error='';const url=await row.selection.resolve(saved,file=>uploadAdminImage(file,'product',value=>{row.progress=value;update();}));update();return url;}catch(error){row.error=(error as Error).message;update();throw new Error(`Additional image upload failed. ${row.error} Your selections are kept for retry.`);}},
    };
  }
  return {rows:gallery.rows,control,
    pending:gallery.rows.some(row=>!!row.selection.file),
    values:gallery.rows.map(row=>row.image),
    previews:gallery.rows.map(row=>row.selection.preview||row.image).filter(Boolean),
    add(){gallery.add();update();},
    remove(id:string){gallery.remove(id);update();},
    change(id:string,image:string){gallery.change(id,image);update();},
    move(index:number,direction:number){gallery.move(index,direction);update();},
    validate(){return gallery.rows.some(row=>!row.image&&!row.selection.file)?'Choose an image for each additional image slot, or remove the empty slot.':'';},
    async resolve(stage:(message:string)=>void){const urls:string[]=[];for(const [index,row] of gallery.rows.entries()){if(row.selection.file&&!row.selection.uploadedUrl)stage(`Uploading additional image ${index+1} of ${gallery.rows.length}…`);urls.push(await control(row).resolve(row.image));}return urls;},
    clear(){gallery.clear();update();},
  };
}
