"use client";
import { useState } from 'react';
import { Plus, Pencil, EyeOff, Eye, Archive, Trash2, ArrowLeft, Monitor, Smartphone, AlertTriangle } from 'lucide-react';
import { useLocalStore } from '@/components/local/local-store';
import { readCategories } from '@/lib/managed-categories';
import type { HomeBanner, HomeBannerStyle } from '@/types/home-banner';
import { AdminBannerPreview } from './banner-preview';
import { useAdminToast } from './admin-toast';
import { AdminLoading } from "./admin-loading";
import { AdminHeading } from './admin-heading';
import { ImagePicker } from './image-picker';
import { AdminDialog } from './admin-dialog';
import './banner-manager.css';
import { validateHomeBannerDraft } from '@/lib/home-banners';
import { useDeferredImage, useImageSaveGuard, SaveFeedback } from './use-deferred-image';
import { useRef } from 'react';
const styles:Record<HomeBannerStyle,string>={hero:'Hero carousel — text over image',split:'Collection banner — image and text panel',overgrip:'Feature banner — image and editorial copy'};
const placements={'hero':'Top of homepage','after-bestsellers':'Below bestsellers','after-featured':'Below featured products'};
export function BannerEditor() {
  const store=useLocalStore();const {state,ready,catalogueOnline,catalogueError}=store;
  const banners=state.homeBanners??[];
  const [editing,setEditing]=useState<{banner:HomeBanner;existing:boolean}|null>(null);
  const [remove,setRemove]=useState<HomeBanner|null>(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const [filter,setFilter]=useState('all');const notify=useAdminToast();
  function add(){setError('');setEditing({existing:false,banner:{id:`banner-${crypto.randomUUID()}`,name:'',style:'hero',placement:'hero',status:'hidden',eyebrow:'',heading:'',description:'',cta:'Shop now',destination:'/products',image:'',imageAlt:'',order:Math.max(-1,...banners.filter(b=>b.placement==='hero').map(b=>b.order))+1,revision:'new'}});}
  if(editing)return <BannerForm key={editing.banner.id} initial={editing.banner} existing={editing.existing} onBack={()=>setEditing(null)} onSaved={()=>setEditing(null)}/>;
  const selected=banners.filter(b=>filter==='all'||(filter==='hero'?b.style==='hero':filter==='sub'?b.style!=='hero':b.status===filter));
  return <>
    <AdminHeading title="Banners" description="Manage every hero slide and promotional banner on your homepage." note="Previews use the same components and styling as the website. Only active banners appear to shoppers." action={<button className="button button-dark" disabled={!ready||!catalogueOnline||busy} onClick={add}><Plus size={17}/>Add banner</button>}/>
    <div className="banner-manager-filters" role="group" aria-label="Filter banners">{[['all','All banners'],['hero','Hero carousel'],['sub','Sub banners'],['hidden','Hidden'],['archived','Archived']].map(([value,label])=><button key={value} className={`button ${filter===value?'button-dark':'button-outline'}`} aria-pressed={filter===value} onClick={()=>setFilter(value)}>{label}</button>)}</div>
    <SaveFeedback stage={busy?"Updating banner…":""}/>
    {(error||catalogueError)&&<p className="form-error" role="alert"><AlertTriangle size={16}/>{error||catalogueError}</p>}
    {!ready?<AdminLoading kind="cards" label="Loading banners…"/>:!selected.length?<section className="admin-panel empty-state"><h2>No banners here yet.</h2><p>Add a banner or select another filter.</p></section>:<div className="banner-manager-list">{[...selected].sort((a,b)=>['hero','after-bestsellers','after-featured'].indexOf(a.placement)-['hero','after-bestsellers','after-featured'].indexOf(b.placement)||a.order-b.order).map(b=><article key={b.id} className="admin-panel banner-manager-card">
      <div className="banner-manager-card-heading"><div><p className="admin-kicker">{placements[b.placement]} · Position {b.order+1}</p><h2>{b.name}</h2><p>{styles[b.style]}</p></div><span className={`banner-state ${b.status}`}>{b.status==='active'?'Visible':b.status==='hidden'?'Hidden':'Archived'}</span></div>
      <AdminBannerPreview banner={b}/>
      <div className="banner-manager-actions"><button className="button button-dark" disabled={busy||!catalogueOnline} onClick={()=>{setError('');setEditing({banner:b,existing:true});}}><Pencil size={16}/>Edit banner</button>
        <button className="button button-outline" disabled={busy||!catalogueOnline} onClick={async()=>{setBusy(true);setError('');try{const status=b.status==='active'?'hidden':'active';const result=await store.setHomeBannerStatus(b.id,status,b.revision);if(result.error)setError(result.error);else notify(status==='active'?'Banner is now visible.':'Banner hidden from the homepage.');}finally{setBusy(false);}}}>{b.status==='active'?<EyeOff size={16}/>:<Eye size={16}/>} {b.status==='active'?'Hide for now':b.status==='archived'?'Restore banner':'Show banner'}</button>
        {b.status!=='archived'&&<button className="button button-outline" disabled={busy||!catalogueOnline} onClick={async()=>{setBusy(true);setError('');try{const result=await store.setHomeBannerStatus(b.id,'archived',b.revision);if(result.error)setError(result.error);else notify('Banner archived. You can restore it at any time.');}finally{setBusy(false);}}}><Archive size={16}/>Archive</button>}
        <button className="button button-outline" disabled={busy||!catalogueOnline} onClick={()=>{setError('');setRemove(b);}}><Trash2 size={16}/>Delete</button>
      </div>
    </article>)}</div>}
    <AdminDialog open={!!remove} title="Delete banner?" onClose={()=>{if(!busy)setRemove(null);}}><div className="banner-delete-copy"><AlertTriangle size={24}/><h3>{remove?.name}</h3><p>This permanently removes the banner from the manager and homepage. This cannot be undone. Its uploaded image remains in ImageKit. Use Hide or Archive if you may need it again.</p>{error&&<p className="form-error" role="alert">{error}</p>}<div className="form-actions"><button className="button button-outline" disabled={busy} onClick={()=>setRemove(null)}>Cancel</button><button className="button button-dark" disabled={busy} onClick={async()=>{if(!remove)return;setBusy(true);setError('');try{const result=await store.deleteHomeBanner(remove.id,remove.revision);if(result.error)setError(result.error);else{notify('Banner deleted.');setRemove(null);}}finally{setBusy(false);}}}>{busy?'Deleting…':'Confirm delete'}</button></div></div></AdminDialog>
  </>;
}
function BannerForm({initial,existing,onBack,onSaved}:{initial:HomeBanner;existing:boolean;onBack:()=>void;onSaved:()=>void}) {
  const {state,saveHomeBanner,catalogueOnline}=useLocalStore();const notify=useAdminToast();
  const [banner,setBanner]=useState(initial),[error,setError]=useState('');
  const [saving,setSaving]=useState(false),[mobile,setMobile]=useState(false);
  const imageUpload=useDeferredImage('banner');const mobileImageUpload=useDeferredImage('banner');const [stage,setStage]=useState('');const submitting=useRef(false);
  const mayLeave=useImageSaveGuard(!!imageUpload.selection.file||!!mobileImageUpload.selection.file||JSON.stringify(banner)!==JSON.stringify(initial),saving);const back=()=>{if(mayLeave())onBack();};
  const categories=readCategories(state.categories,state.products);
  const destinations=[['/products','All products'],['/','Homepage'],['/about','About'],['/contact','Contact'],['/cart','Shopping bag'],['/search','Search'],['/checkout','Checkout'],...categories.map(c=>[`/categories/${c.id}`,c.name]),...state.products.filter(p=>p.status==='active').map(p=>[`/products/${p.slug}`,p.name])];
  if(!destinations.some(([path])=>path===banner.destination))destinations.push([banner.destination,`${banner.destination} (current destination)`]);
  const field=<K extends keyof HomeBanner>(key:K,value:HomeBanner[K])=>setBanner(current=>({...current,[key]:value}));
  const pending=saving;
  return <>
    <div className="form-actions"><button className="text-button" disabled={saving} onClick={back}><ArrowLeft size={16}/>All banners</button></div>
    <AdminHeading title={existing?'Edit banner':'Add banner'} description="Choose an existing website style, update the content, and check the live preview." note="Line breaks in the heading are preserved. Hidden or archived banners stay in the manager without appearing on the homepage."/>
    <div className="banner-edit-layout"><form className="editor-form admin-panel" aria-busy={saving} data-image-unsaved={!!imageUpload.selection.file||!!mobileImageUpload.selection.file} onSubmit={async event=>{
      event.preventDefault();if(submitting.current)return;
      try{validateHomeBannerDraft(banner,!!imageUpload.selection.file,banner.style==='hero'&&!!mobileImageUpload.selection.file);}catch(failure){setError((failure as Error).message);return;}
      submitting.current=true;setSaving(true);setError('');
      try{
        if(imageUpload.selection.file&&!imageUpload.selection.uploadedUrl)setStage('Uploading banner image…');
        const image=await imageUpload.resolve(banner.image);
        if(banner.style==='hero'&&mobileImageUpload.selection.file&&!mobileImageUpload.selection.uploadedUrl)setStage('Uploading mobile banner image…');
        const mobileImage=banner.style==='hero'?await mobileImageUpload.resolve(banner.mobileImage??''):'';
        setStage(existing?'Updating banner…':'Saving banner…');
        const result=await saveHomeBanner({...banner,image,mobileImage},existing?initial.id:undefined,existing?initial.revision:undefined);
        if(result.error)setError(`${result.error} Your changes and any uploaded image are kept. Retry Save.`);
        else{imageUpload.clear();mobileImageUpload.clear();notify(banner.status==='active'?'Banner saved and published.':'Banner saved. It is not visible on the homepage.');onSaved();}
      }catch(failure){setError(failure instanceof Error?failure.message:'Could not save the banner. Your changes are kept for retry.');}
      finally{submitting.current=false;setSaving(false);setStage('');}
    }}><fieldset className="admin-save-fields" disabled={saving}>
      <label>Banner name<input required maxLength={100} value={banner.name} disabled={saving} onChange={e=>field('name',e.target.value)}/></label>
      <label>Banner style<select value={banner.style} disabled={saving} onChange={e=>{const style=e.target.value as HomeBannerStyle;setBanner(current=>({...current,style,placement:style==='hero'?'hero':current.placement==='hero'?(style==='overgrip'?'after-featured':'after-bestsellers'):current.placement}));}}>{Object.entries(styles).map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
      {banner.style!=='hero'&&<label>Homepage position<select value={banner.placement} disabled={saving} onChange={e=>field('placement',e.target.value as HomeBanner['placement'])}><option value="after-bestsellers">Below bestsellers</option><option value="after-featured">Below featured products</option></select></label>}
      <div className="form-columns"><label>Display order<input required type="number" min={1} max={1000} step={1} value={banner.order+1} disabled={saving} onChange={e=>field('order',Number(e.target.value)-1)}/></label><label>Visibility<select value={banner.status} disabled={saving} onChange={e=>field('status',e.target.value as HomeBanner['status'])}><option value="active">Visible on homepage</option><option value="hidden">Hidden for now</option><option value="archived">Archived</option></select></label></div>
      <fieldset className="banner-content-fields"><legend>{banner.style==='hero'?'Text over the hero image':banner.style==='split'?'Text beside the collection image':'Editorial feature content'}</legend>
        <label>Small heading / eyebrow<input maxLength={150} value={banner.eyebrow} disabled={saving} onChange={e=>field('eyebrow',e.target.value)}/></label>
        <label>Main heading<textarea required maxLength={200} rows={3} value={banner.heading} disabled={saving} onChange={e=>field('heading',e.target.value)}/></label>
        <label>Description<textarea required maxLength={1200} rows={4} value={banner.description} disabled={saving} onChange={e=>field('description',e.target.value)}/></label>
        <label>Button text<input required maxLength={80} value={banner.cta} disabled={saving} onChange={e=>field('cta',e.target.value)}/></label>
        <label>Button destination<select value={banner.destination} disabled={saving} onChange={e=>field('destination',e.target.value)}>{destinations.map(([path,label])=><option value={path} key={path}>{label}</option>)}</select></label>
      </fieldset>
      <ImagePicker kind="banner" uploadOnly label={banner.style==='hero'?'Desktop banner image':'Banner image'} value={banner.image} onChange={value=>field('image',value)} control={imageUpload} disabled={saving}/>
      {banner.style==='hero'&&<>
        <ImagePicker kind="banner" uploadOnly label="Mobile banner image (optional)" value={banner.mobileImage??''} onChange={value=>field('mobileImage',value)} control={mobileImageUpload} disabled={saving}/>
        <p className="catalogue-note">Use a portrait image for phones up to 700 px wide. Leave this empty to use the desktop banner on mobile. Both images share the text, button, and image description below.</p>
      </>}
      <label>Image description (accessibility)<input required maxLength={300} value={banner.imageAlt} disabled={saving} onChange={e=>field('imageAlt',e.target.value)}/></label>
      </fieldset><SaveFeedback stage={stage}/>{error&&<p className="form-error" role="alert"><AlertTriangle size={16}/>{error}</p>}
      <div className="form-actions"><button type="button" className="button button-outline" disabled={saving} onClick={back}>Cancel</button><button className="button button-dark" disabled={pending||!catalogueOnline}>{saving?'Saving Banner…':'Save banner'}</button></div>
    </form><aside className="banner-edit-preview"><div className="panel-heading"><div><p className="admin-kicker">LIVE WEBSITE PREVIEW</p><h2>{styles[banner.style]}</h2><p>Unsaved changes appear here.</p></div></div><div className="banner-device-toggle" role="group" aria-label="Preview device"><button type="button" className={`button ${!mobile?'button-dark':'button-outline'}`} aria-pressed={!mobile} onClick={()=>setMobile(false)}><Monitor size={16}/>Desktop</button><button type="button" className={`button ${mobile?'button-dark':'button-outline'}`} aria-pressed={mobile} onClick={()=>setMobile(true)}><Smartphone size={16}/>Mobile</button></div><AdminBannerPreview banner={{...banner,image:imageUpload.selection.preview||banner.image,mobileImage:mobileImageUpload.selection.preview||banner.mobileImage}} mobile={mobile}/><p className="catalogue-note">Rendered with the actual homepage component at {mobile?'390':'1440'} px, scaled to fit this panel. {banner.status!=='active'?'This banner is currently hidden from shoppers.':''}</p></aside></div>
  </>;
}
