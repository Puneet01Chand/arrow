'use client';
import { useEffect, useState } from 'react';
import { DeferredImage, uploadAdminImage, type GalleryEntry } from '@/lib/deferred-image';
import type { VariantDraft } from '@/lib/product-editor';
import type { DeferredImageControl } from './use-deferred-image';
export function useVariantImages(initial:VariantDraft[]){
  const [rows]=useState(()=>new Map<string,GalleryEntry>(initial.map(variant=>[variant.id,{id:variant.id,image:variant.image,selection:new DeferredImage(),error:'',progress:null}])));
  const [,render]=useState(0);
  const update=()=>render(value=>value+1);
  useEffect(()=>()=>rows.forEach(row=>row.selection.clear()),[rows]);
  function control(id:string):DeferredImageControl {
    const row=rows.get(id)!;
    return {selection:row.selection,error:row.error,progress:row.progress,
      select(file){if(!file)return;try{row.selection.select(file);row.error='';}catch(error){row.error=(error as Error).message;}update();},
      clear(){row.selection.clear();row.error='';update();},
      async resolve(saved){try{row.error='';const url=await row.selection.resolve(saved,file=>uploadAdminImage(file,'product',value=>{row.progress=value;update();}));update();return url;}catch(error){row.error=(error as Error).message;update();throw new Error(`Colour image upload failed. ${row.error} Your selections are kept for retry.`);}},
    };
  }
  return {
    control,
    pending:Array.from(rows.values()).some(row=>!!row.selection.file),
    preview(id:string,saved:string){return rows.get(id)?.selection.preview||saved;},
    add(id:string){if(!rows.has(id))rows.set(id,{id,image:'',selection:new DeferredImage(),error:'',progress:null});},
    remove(id:string){rows.get(id)?.selection.clear();rows.delete(id);update();},
    async resolve(variants:VariantDraft[],stage:(message:string)=>void){
      const resolved:VariantDraft[]=[];
      for(const variant of variants){
        const row=rows.get(variant.id);
        if(row?.selection.file&&!row.selection.uploadedUrl)stage(`Uploading image for ${variant.label||'colour'}…`);
        resolved.push({...variant,image:row?await control(variant.id).resolve(variant.image):variant.image});
      }
      return resolved;
    },
    clear(){rows.forEach(row=>row.selection.clear());update();},
  };
}
