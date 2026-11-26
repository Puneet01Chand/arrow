import { heroSlides } from '../data/hero-slides';
import { assets } from '../data/assets';
import { categories } from '../data/categories';
import { defaultBanner } from '../data/default-banner';
import { CatalogueError } from './cloud-catalogue';
import { validImageReference } from './local-validation';
import { isImageKitUrl, isLocalImage } from './image-hosts';
import type { Banner } from '../types/local-store';
import type { BannerManagerData, HomeBanner } from '../types/home-banner';
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v:unknown,max:number,required=false):v is string=>typeof v==='string'&&v.length<=max&&(!required||!!v.trim());
const safeDestination=(v:unknown):v is string=>typeof v==='string'&&/^\/(?:|products|about|contact|cart|search|checkout|categories\/[a-z0-9]+(?:-[a-z0-9]+)*|products\/[a-z0-9]+(?:-[a-z0-9]+)*)$/.test(v);
export function initialHomeBanners(legacy:Banner=defaultBanner):HomeBanner[] {
  const category=categories.find(c=>legacy.destination===`/categories/${c.id}`);
  return [
    ...heroSlides.map((s,order)=>({id:`hero-${s.id}`,name:s.label,style:'hero' as const,placement:'hero' as const,status:'active' as const,eyebrow:s.eyebrow,heading:s.headline,description:s.description,cta:s.cta,destination:s.href,image:s.image,...(s.mobileImage?{mobileImage:s.mobileImage}:{}),imageAlt:s.imageAlt,order,revision:'initial'})),
    {id:'home-promotional-banner',name:category?`${category.name} collection banner`:'Homepage collection banner',style:'split',placement:'after-bestsellers',status:'active',eyebrow:category?`${category.name.toUpperCase()} / AR RANGE`:'FIND YOUR NEXT GAME',heading:legacy.heading,description:legacy.description,cta:legacy.cta,destination:legacy.destination,image:legacy.image??category?.image??assets.promoFeatherCourt,imageAlt:category?`${category.name} from the Aerovate AR range`:'Feather shuttlecocks on a badminton court',order:0,revision:'initial'},
    {id:'home-overgrip-banner',name:'Hyper Wrap overgrip',style:'overgrip',placement:'after-featured',status:'active',eyebrow:'AEROVATE HYPER WRAP',heading:'NEXT-GEN\nSYNTHETIC OVERGRIP',description:'Made in Japan to the highest quality standards, Hyper Wrap brings tackiness, durability and softness to every racket. Sixty grips to a jar.',cta:'SHOP OVERGRIPS',destination:'/categories/overgrips',image:assets.promoHyperWrap,imageAlt:'A jar of 60 Aerovate Hyper Wrap synthetic overgrips',order:0,revision:'initial'},
  ];
}
function supportedBannerImage(value:string):boolean {
  if(!validImageReference(value))return false;
  return isLocalImage(value)||isImageKitUrl(value);
}
function validHomeBannerDraft(value:unknown,pendingImage=false,pendingMobileImage=false):value is HomeBanner {
  if(record(value)&&!pendingMobileImage&&value.mobileImage!==undefined&&value.mobileImage!==''&&(!text(value.mobileImage,2000,true)||!supportedBannerImage(value.mobileImage)))return false;
  return !(!record(value)||!text(value.id,80,true)||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.id)||!text(value.name,100,true)||!['hero','split','overgrip'].includes(String(value.style))||!['hero','after-bestsellers','after-featured'].includes(String(value.placement))||((value.style==='hero')!==(value.placement==='hero'))||!['active','hidden','archived'].includes(String(value.status))||!text(value.eyebrow,150)||!text(value.heading,200,true)||!text(value.description,1200,true)||!text(value.cta,80,true)||!safeDestination(value.destination)||!text(value.imageAlt,300,true)||(!pendingImage&&(!text(value.image,2000,true)||!supportedBannerImage(value.image)))||!Number.isInteger(value.order)||Number(value.order)<0||Number(value.order)>999||!text(value.revision,80,true));
}
export function validateHomeBannerDraft(value:unknown,pendingImage=false,pendingMobileImage=false):void {
  if(!validHomeBannerDraft(value,pendingImage,pendingMobileImage))throw new CatalogueError('Check the banner name, text, desktop and mobile images, placement, and destination.');
}
export function cleanHomeBanner(value:unknown):HomeBanner {
  if(!validHomeBannerDraft(value))throw new CatalogueError('Check the banner name, text, image, placement, and destination.');
  return {id:value.id,name:value.name.trim(),style:value.style as HomeBanner['style'],placement:value.placement as HomeBanner['placement'],status:value.status as HomeBanner['status'],eyebrow:value.eyebrow.trim(),heading:value.heading.trim(),description:value.description.trim(),cta:value.cta.trim(),destination:value.destination,image:value.image,...(value.style==='hero'&&value.mobileImage?{mobileImage:value.mobileImage}:{}),imageAlt:value.imageAlt.trim(),order:Number(value.order),revision:value.revision};
}
export function readBannerManager(value:unknown):BannerManagerData {
  if(!record(value)||value.version!==1||((value.items??null)!==null&&!Array.isArray(value.items)))throw new CatalogueError('The saved banner collection is invalid.',502);
  const items=((value.items??[]) as unknown[]).map(cleanHomeBanner);
  if(items.length>40||new Set(items.map(b=>b.id)).size!==items.length)throw new CatalogueError('The saved banner collection is invalid.',502);
  return {version:1,items};
}
export function homeBanners(data:{bannerManager?:BannerManagerData;banner?:Banner}):HomeBanner[] {return data.bannerManager?.items??initialHomeBanners(data.banner);}
export function activeHomeBanners(items:HomeBanner[],placement:HomeBanner['placement']):HomeBanner[] {return items.filter(b=>b.status==='active'&&b.placement===placement).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));}
export function changeHomeBanners(items:HomeBanner[],command:unknown,destinations:string[],revision:string):HomeBanner[] {
  if(!record(command))throw new CatalogueError('Choose a banner action.');
  if(command.action==='save') {
    const banner=cleanHomeBanner(command.banner);
    if(!destinations.includes(banner.destination))throw new CatalogueError('Choose an existing page, category, or product for the banner link.');
    const existing=items.find(b=>b.id===banner.id);
    if(command.originalId!==undefined){if(command.originalId!==banner.id||!existing)throw new CatalogueError('Banner not found. Refresh and try again.',404);if(existing.revision!==command.revision)throw new CatalogueError('This banner changed in another session. Reload it before saving.',409);}
    else if(existing)throw new CatalogueError('This banner already exists. Open it to edit.',409);
    if(!existing&&items.length>=40)throw new CatalogueError('Up to 40 banners are supported.');
    const saved={...banner,revision};return existing?items.map(b=>b.id===saved.id?saved:b):[...items,saved];
  }
  const existing=items.find(b=>b.id===command.id);
  if(!existing)throw new CatalogueError('Banner not found.',404);
  if(existing.revision!==command.revision)throw new CatalogueError('This banner changed in another session. Reload it before continuing.',409);
  if(command.action==='status'&&command.status==='active'&&!destinations.includes(existing.destination))throw new CatalogueError('Update this banner destination before making it visible.');
  if(command.action==='status'&&['active','hidden','archived'].includes(String(command.status)))return items.map(b=>b.id===existing.id?{...b,status:command.status as HomeBanner['status'],revision}:b);
  if(command.action==='delete') {if(command.confirmed!==true)throw new CatalogueError('Confirm banner deletion first.');return items.filter(b=>b.id!==existing.id);}
  throw new CatalogueError('Choose a valid banner action.');
}
