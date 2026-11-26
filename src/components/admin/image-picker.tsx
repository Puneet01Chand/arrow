'use client';
import { useRef } from 'react';
import { ImagePlus, Upload } from 'lucide-react';
import { AssetImage } from '@/components/shared/asset-image';
import { assets } from '@/data/assets';
import type { DeferredImageControl } from './use-deferred-image';
export function ImagePicker({value,onChange,label,uploadOnly=false,control,disabled=false}: {value:string;onChange:(value:string)=>void;label:string;kind:'product'|'banner'|'category';uploadOnly?:boolean;control:DeferredImageControl;disabled?:boolean}) {
  const input=useRef<HTMLInputElement>(null);
  const {selection,error,progress}=control;
  const shownImage=selection.preview||value;
  return <fieldset className="admin-image-picker" disabled={disabled}><legend><ImagePlus size={17}/>{label}</legend>
    <div className="admin-image-picker-grid"><div className="admin-image-preview">{shownImage?<AssetImage key={shownImage} src={shownImage} alt={`${label} preview`} sizes="160px" eager/>:<ImagePlus size={30}/>}</div>
    <div className="admin-image-controls"><button type="button" className="image-upload-label" onClick={()=>input.current?.click()}><Upload size={17}/>{shownImage?'Replace Image':'Upload Image'}</button>
    <input ref={input} hidden aria-label={`Upload ${label.toLowerCase()}`} type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>{control.select(event.target.files?.[0]);event.target.value='';}}/>
    {selection.file?<><p className="image-selection-note">{selection.file.name} · {(selection.file.size/1024).toFixed(1)} KB</p><p className="image-selection-note" role="status">{selection.uploadedUrl?'Image uploaded — awaiting record save. Retry Save without uploading again.':disabled?'Uploading selected image…':'Image selected — not uploaded yet'}</p>{value&&<p>Your current saved image stays on the website until Save succeeds.</p>}<button type="button" className="text-button" onClick={()=>control.clear()}>Discard selection{value?' — keep saved image':''}</button></>:value?<p className="image-selection-note">Current saved image</p>:null}
    <p>JPG, PNG, or WebP · up to 4 MB · static images up to 25 megapixels. New images upload only when you save this form.</p>
    {disabled&&selection.file&&!selection.uploadedUrl&&<div role="status"><p>{progress===null?'Starting image upload…':progress<100?`Sending image… ${progress}%`:'Image sent — processing in ImageKit…'}</p><progress aria-label="Image transfer progress" max={100} value={progress??undefined} style={{width:'100%',accentColor:'var(--admin-lime,#A6CE39)'}}/></div>}
    {!uploadOnly&&<><label>Or paste an HTTPS image URL<input type="url" value={value.startsWith('https:')?value:''} onChange={event=>{control.clear();onChange(event.target.value);}}/></label><label>Or use an existing image<select value={Object.values(assets).includes(value)?value:''} onChange={event=>{control.clear();onChange(event.target.value);}}><option value="" disabled>Choose from the image library</option>{Object.entries(assets).map(([name,src])=><option key={name} value={src}>{name.replace(/([A-Z])/g,' $1')}</option>)}</select></label></>}
    {shownImage&&<button type="button" className="text-button" onClick={()=>{control.clear();onChange('');}}>Remove image</button>}
    {error&&<p className="form-error" role="alert">{error}</p>}</div></div>
  </fieldset>;
}
