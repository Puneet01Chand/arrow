"use client";
import { useId, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { readCategories } from "@/lib/managed-categories";
import type { Product } from "@/types/product";
import { useLocalStore } from "@/components/local/local-store";
import { createProductDraft, prepareProduct, type ProductDraft, type ProductErrors, type VariantDraft } from "@/lib/product-editor";
import { formatPrice } from "@/lib/utils";
import { ImagePicker } from "./image-picker";
import "./product-form.css";
import { useVariantImages } from "./use-variant-images";
import { useProductGallery } from "./use-product-gallery";
import { AdminProductPreview } from "./product-preview";
import { useDeferredImage, useImageSaveGuard, SaveFeedback } from "./use-deferred-image";

export function ProductForm({ product, initialCategory, onSaved, onCancel }: { product?: Product; initialCategory?: string; onSaved: (name: string) => void; onCancel: () => void }) {
  const { state, saveProduct } = useLocalStore();
  const categories = readCategories(state.categories, state.products);
  const [initialDraft] = useState(() => ({...createProductDraft(product), ...(!product ? {category:initialCategory ?? categories[0]?.id ?? ""}: {})}));
  const [draft, setDraft] = useState(initialDraft);
  const [errors, setErrors] = useState<ProductErrors>({});
  const imageUpload = useDeferredImage("product");
  const gallery = useProductGallery(initialDraft.images);
  const variantImages = useVariantImages(initialDraft.variants);
  const [stage, setStage] = useState("");
  const [saving, setSaving] = useState(false);
  const dirty = !!imageUpload.selection.file || gallery.pending || variantImages.pending || JSON.stringify(gallery.values)!==JSON.stringify(initialDraft.images) || JSON.stringify(draft) !== JSON.stringify(initialDraft);
  const mayLeave = useImageSaveGuard(dirty, saving);
  const cancel = () => { if (mayLeave()) onCancel(); };
  const submitting = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const prefix = useId();
  // Colour variants carry a swatch; plain options (such as a shuttle speed) carry only a name.
  const colors = draft.hasVariants ? draft.variants : [];
  const isColorRow = (item: VariantDraft) => item.isColor ?? !!item.color;
  function field<K extends keyof ProductDraft>(name: K, value: ProductDraft[K]) {
    setDraft(current => ({ ...current, [name]: value }));
    setErrors(current => ({ ...current, [name]: "", form: "" }));
  }
  function changeColor(id: string, name: keyof Omit<VariantDraft, "id">, value: string) {
    setDraft(current => ({ ...current, variants: current.variants.map(item => item.id === id ? { ...item, [name]: value } : item) }));
    setErrors(current => ({ ...current, [`variant-${id}-${name}`]: "", form: "" }));
  }
  function addColor(isColor = true) {
    const previousId = !draft.hasVariants && draft.variants.length === 1 ? draft.variants[0].id : undefined;
    const id = previousId ?? crypto.randomUUID();
    variantImages.add(id);
    setDraft(current => {
      const previous = !current.hasVariants && current.variants.length === 1 ? current.variants[0] : undefined;
      const color: VariantDraft = { id, label: "", color: "", image: previous?.image ?? "", isColor };
      return { ...current, hasVariants: true, variants: current.hasVariants ? [...current.variants, color] : [color] };
    });
  }
  function removeColor(id: string) {
    variantImages.remove(id);
    setDraft(current => {
      const variants = current.variants.filter(item => item.id !== id);
      return { ...current, variants, hasVariants: variants.length > 0 };
    });
    setErrors({});
  }
  function error(name: string) { return errors[name] ? <span id={`${prefix}-${name}`} className="product-field-error">{errors[name]}</span> : null; }
  function accessibility(name: string) { return { "aria-invalid": !!errors[name], "aria-describedby": errors[name] ? `${prefix}-${name}` : undefined }; }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting.current) return;
    const validation = prepareProduct({...draft,images:gallery.values}, state.products, product, !!imageUpload.selection.file, gallery.pending);
    const galleryError=gallery.validate();if(galleryError)validation.errors.images=galleryError;
    setErrors(validation.errors);
    if (Object.keys(validation.errors).length) { requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()); return; }
    submitting.current = true; setSaving(true);
    try {
      if (imageUpload.selection.file && !imageUpload.selection.uploadedUrl) setStage("Uploading product image…");
      const image = await imageUpload.resolve(draft.image);
      const images=await gallery.resolve(setStage);
      const variants = draft.hasVariants ? await variantImages.resolve(draft.variants, setStage) : draft.variants;
      const result = prepareProduct({...draft, image, images, variants}, state.products, product);
      if (!result.product) { setErrors(result.errors); return; }
      setStage(product ? "Updating product…" : "Saving product…");
      const saved = await saveProduct(result.product, product?.slug);
      if (saved.error) setErrors({ form: `${saved.error} Your changes and any uploaded image are kept. Retry Save.` });
      else { imageUpload.clear(); gallery.clear(); variantImages.clear(); onSaved(result.product.name); }
    } catch (failure) { setErrors({ form: failure instanceof Error ? failure.message : "The product could not be saved. Your changes are kept for retry." }); }
    finally { submitting.current = false; setSaving(false); setStage(""); }
  }

  const selling = Number(draft.price), original = Number(draft.compare);
  const discount = draft.price.trim() !== "" && Number.isFinite(selling) && selling >= 0 && original > selling ? Math.round((original - selling) / original * 100) : 0;
  return <form ref={form} className="editor-form product-editor-form product-editor-simple" noValidate onSubmit={submit} aria-busy={saving} data-image-unsaved={dirty}>
    <fieldset className="admin-save-fields" disabled={saving}>
    <label>Product Name *<input required maxLength={180} value={draft.name} {...accessibility("name")} onChange={event => field("name", event.target.value)}/>{error("name")}</label>
    <label>Product Description *<textarea required rows={4} maxLength={2000} value={draft.description} {...accessibility("description")} onChange={event => field("description", event.target.value)}/>{error("description")}</label>
    <label>Product information <small>(optional · one bullet per line)</small><textarea rows={4} value={draft.features} onChange={event=>field('features',event.target.value)} {...accessibility('features')}/>{error('features')}</label>
    <section className="product-specification-editor"><div className="product-colors-heading"><h3>Specifications <small>(optional)</small></h3><button type="button" className="text-button" disabled={draft.specifications.length>=30} onClick={()=>field('specifications',[...draft.specifications,['','']])}><Plus size={15}/>Add specification</button></div>
      {draft.specifications.map(([label,value],index)=><div className="product-specification-row" key={index}><label>Specification name {index+1}<input maxLength={100} value={label} onChange={event=>field('specifications',draft.specifications.map((item,i)=>i===index?[event.target.value,item[1]]:item))}/></label><label>Specification value {index+1}<input maxLength={500} value={value} onChange={event=>field('specifications',draft.specifications.map((item,i)=>i===index?[item[0],event.target.value]:item))}/></label><button type="button" className="text-button" aria-label={`Remove specification ${index+1}`} onClick={()=>field('specifications',draft.specifications.filter((_,i)=>i!==index))}><Trash2 size={15}/>Remove</button></div>)}{error('specifications')}
    </section>
    <label>Product tag <small>(optional · replaces the discount badge)</small><input list={`${prefix}-product-tags`} maxLength={40} value={draft.tag} placeholder="Choose a suggestion or enter your own" onChange={event=>field('tag',event.target.value)} {...accessibility('tag')}/><datalist id={`${prefix}-product-tags`}>{['New Arrival','Top durability','Club Series','Made in Japan','Limited Period Offer'].map(tag=><option key={tag} value={tag}/>)}</datalist>{error('tag')}</label>
    <label>Category *<select value={draft.category} {...accessibility("category")} onChange={event => field("category", event.target.value as ProductDraft["category"])}>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select>{error("category")}</label>
    <div className="product-main-image"><ImagePicker uploadOnly kind="product" label="Product Image *" value={draft.image} onChange={value => field("image", value)} control={imageUpload} disabled={saving}/>{error("image")}</div>
    <section className="product-gallery-editor"><div className="product-colors-heading"><h3>Additional images <small>(optional · up to 7)</small></h3><button type="button" className="text-button" disabled={gallery.rows.length>=7} onClick={()=>gallery.add()}><Plus size={15}/>Add image</button></div><p className="catalogue-note">The main image stays on product cards. Additional images appear as thumbnails on the product page and upload only on Save.</p>
      {gallery.rows.map((row,index)=><div className="product-gallery-editor-row" key={row.id}><ImagePicker uploadOnly kind="product" label={`Additional image ${index+1}`} value={row.image} onChange={value=>gallery.change(row.id,value)} control={gallery.control(row)} disabled={saving}/><div className="form-actions"><button type="button" className="text-button" disabled={index===0} onClick={()=>gallery.move(index,-1)}>Move up</button><button type="button" className="text-button" disabled={index===gallery.rows.length-1} onClick={()=>gallery.move(index,1)}>Move down</button><button type="button" className="text-button" onClick={()=>gallery.remove(row.id)}><Trash2 size={15}/>Remove image slot</button></div></div>)}{error('images')}
    </section>
    <div className="form-columns"><label>Selling Price (₹) *<input type="number" required min="0" step="0.01" value={draft.price} {...accessibility("price")} onChange={event => field("price", event.target.value)}/>{error("price")}</label><label>Original Price (₹)<input type="number" min="0" step="0.01" value={draft.compare} {...accessibility("compare")} onChange={event => field("compare", event.target.value)}/>{error("compare")}</label></div>
    {discount > 0 && <p className="product-simple-discount" aria-live="polite"><strong>{formatPrice(selling)}</strong><del>{formatPrice(original)}</del><span>{discount}% off</span></p>}
    <div className="product-simple-colors"><div className="product-colors-heading"><h3>Colours & options <small>(optional)</small></h3>{(!draft.hasVariants || draft.variants.length < 20) && <span className="product-variant-actions"><button type="button" className="text-button" onClick={() => addColor(true)}><Plus size={15}/>Add Color</button><button type="button" className="text-button" onClick={() => addColor(false)}><Plus size={15}/>Add option</button></span>}</div>
      <p className="catalogue-note">Use options for choices without a colour, such as Speed 77.</p>
      {colors.map((item, index) => isColorRow(item) ? <div className="product-color-row" key={item.id}>
        <label>Color Name *<span className="product-color-name"><i aria-hidden="true" style={{backgroundColor:/^#[0-9a-fA-F]{6}$/.test(item.color) ? item.color : "transparent"}}/><input required maxLength={100} value={item.label} {...accessibility(`variant-${item.id}-label`)} onChange={event => changeColor(item.id,"label",event.target.value)}/></span>{error(`variant-${item.id}-label`)}</label>
        <label>Color Code *<span className="product-color-input"><input aria-label={`Pick color for ${item.label || `new color ${index + 1}`}`} type="color" value={/^#[0-9a-fA-F]{6}$/.test(item.color) ? item.color : "#000000"} onChange={event => changeColor(item.id,"color",event.target.value)}/><input aria-label={`Color code for ${item.label || `new color ${index + 1}`}`} type="text" maxLength={7} placeholder="#000000" value={item.color} {...accessibility(`variant-${item.id}-color`)} onChange={event => changeColor(item.id,"color",event.target.value)}/></span>{error(`variant-${item.id}-color`)}</label>
        <div className="product-color-image"><ImagePicker uploadOnly kind="product" label={`Image for ${item.label.trim() || `color ${index + 1}`} (optional)`} value={item.image} onChange={value=>changeColor(item.id,"image",value)} control={variantImages.control(item.id)} disabled={saving}/><p className="catalogue-note">Shown when customers select this color. Leave empty to use the main product image.</p>{error(`variant-${item.id}-image`)}</div>
        <button type="button" className="text-button product-remove-color" aria-label={`Remove Color ${item.label || index + 1}`} onClick={() => removeColor(item.id)}><Trash2 size={15}/>Remove Color</button>
      </div> : <div className="product-color-row product-option-row" key={item.id}>
        <label>Option Name *<input required maxLength={100} placeholder="Speed 77" value={item.label} {...accessibility(`variant-${item.id}-label`)} onChange={event => changeColor(item.id,"label",event.target.value)}/>{error(`variant-${item.id}-label`)}</label>
        <div className="product-color-image"><ImagePicker uploadOnly kind="product" label={`Image for ${item.label.trim() || `option ${index + 1}`} (optional)`} value={item.image} onChange={value=>changeColor(item.id,"image",value)} control={variantImages.control(item.id)} disabled={saving}/><p className="catalogue-note">Shown when customers select this option. Leave empty to use the main product image.</p>{error(`variant-${item.id}-image`)}</div>
        <button type="button" className="text-button product-remove-color" aria-label={`Remove option ${item.label || index + 1}`} onClick={() => removeColor(item.id)}><Trash2 size={15}/>Remove option</button>
      </div>)}{error("variants")}
    </div>
    <label>Product Status<select value={draft.status} {...accessibility("status")} onChange={event => field("status",event.target.value as Product["status"])}><option value="active">Active</option><option value="archived">Archived</option></select>{error("status")}</label>
    <div className="product-simple-placement"><label className="checkbox-label"><input type="checkbox" checked={draft.featured} onChange={event => field("featured",event.target.checked)}/>Show in Featured Products</label><label className="checkbox-label"><input type="checkbox" checked={draft.popular} onChange={event => field("popular",event.target.checked)}/>Mark as Bestseller</label><label className="checkbox-label"><input type="checkbox" checked={draft.tag.trim().toLowerCase()==='limited period offer'} onChange={event=>field('tag',event.target.checked?'Limited Period Offer':'')}/>Limited Period Offer</label></div>
    {!!Object.values(errors).filter(Boolean).length && <p className="product-submit-error" role="alert">{errors.form || "Please check the highlighted fields. Your information has been kept."}</p>}
    <details className="product-live-preview"><summary>Live storefront preview</summary><AdminProductPreview categories={categories} product={{...product,slug:product?.slug??'product-preview',name:draft.name.trim()||'Product name',description:draft.description.trim()||'Product description',category:draft.category,image:imageUpload.selection.preview||draft.image,images:gallery.previews,tag:draft.tag.trim(),information:{version:1,features:draft.features.split(/\r?\n/).map(line=>line.trim()).filter(Boolean),specifications:draft.specifications.filter(([label,value])=>label.trim()&&value.trim())},price:Number.isFinite(Number(draft.price))?Math.max(0,Number(draft.price)):0,compareAtPrice:Number(draft.compare)>Number(draft.price)?Number(draft.compare):undefined,featured:draft.featured,popular:draft.popular,status:'active',addedAt:product?.addedAt??'2026-01-01T00:00:00.000Z',hasVariants:draft.hasVariants,variants:draft.hasVariants?draft.variants.map(row=>({id:row.id,label:row.label||'Option',color:/^#[0-9a-fA-F]{6}$/.test(row.color)?row.color:undefined,image:variantImages.preview(row.id,row.image)||undefined})):[{id:'standard',label:'Standard'}]}}/></details>
    </fieldset><SaveFeedback stage={stage}/>
    <div className="product-editor-actions"><button className="button button-outline" type="button" disabled={saving} onClick={cancel}>Cancel</button><button className="button button-dark" type="submit" disabled={saving}>{saving ? "Saving Product…" : "Save Product"}</button></div>
  </form>;
}
