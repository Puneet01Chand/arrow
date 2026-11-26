"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Pencil, Plus, AlertTriangle, Archive, Trash2 } from "lucide-react";
import { useLocalStore } from "@/components/local/local-store";
import { readCategories, validCategoryImage, saveCategory as validateCategory } from "@/lib/managed-categories";
import type { ManagedCategory, Product } from "@/types/product";
import { formatPrice } from "@/lib/utils";
import { AssetImage } from "@/components/shared/asset-image";
import { AdminLoading } from "./admin-loading";
import { AdminHeading } from "./admin-heading";
import { AdminDialog } from "./admin-dialog";
import { useAdminToast } from "./admin-toast";
import { ImagePicker } from "./image-picker";
import { ProductForm } from "./product-form";
import "./category-manager.css";
import { useDeferredImage, useImageSaveGuard, SaveFeedback } from "./use-deferred-image";

type Confirmation = {kind:'archiveProduct'|'deleteProduct'|'deleteCategory';id:string;name:string};
export function CategoriesManager() {
  const {state,ready,catalogueOnline,catalogueError,saveCategory,deleteCategory,deleteProduct,archiveProduct}=useLocalStore();
  const categories=readCategories(state.categories,state.products);
  const [selected,setSelected]=useState<string|null>(null);
  const [editing,setEditing]=useState<ManagedCategory|null>(null);
  const [open,setOpen]=useState(false);
  const [name,setName]=useState('');
  const [description,setDescription]=useState('');
  const [image,setImage]=useState('');
  const imageUpload=useDeferredImage('category');const [stage,setStage]=useState('');const submitting=useRef(false);
  const [editingProduct,setEditingProduct]=useState<Product|null>(null);
  const [confirmation,setConfirmation]=useState<Confirmation|null>(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const mayLeave=useImageSaveGuard(open&&(!!imageUpload.selection.file||name!==(editing?.name??'')||description!==(editing?.description??'')||image!==(editing?.image??'')),busy);
  function close(){if(mayLeave()){imageUpload.clear();setOpen(false);}}
  const notify=useAdminToast();
  const category=categories.find(c=>c.id===selected);
  const products=state.products.filter(p=>p.category===selected);
  const assigned=confirmation?.kind==='deleteCategory'?state.products.filter(p=>p.category===confirmation.id).length:0;
  function start(category?:ManagedCategory){setEditing(category??null);setName(category?.name??'');setDescription(category?.description??'');setImage(category?.image??'');imageUpload.clear();setError('');setOpen(true);}
  function confirm(kind:Confirmation['kind'],id:string,name:string){setError('');setConfirmation({kind,id,name});}
  const feedback=(message:string)=><p className="form-error" role="alert"><AlertTriangle size={16}/>{message}</p>;
  return <>
    <AdminHeading title={category?category.name:'Categories'} description={category?'Manage the products in this collection.':'Manage your collection images, names, and short descriptions.'} action={<button className="button button-dark" disabled={!ready||!catalogueOnline} onClick={()=>start()}><Plus size={17}/>Add category</button>}/>
    {catalogueError&&feedback(catalogueError)}
    {!ready?<AdminLoading kind="cards" label="Loading categories…"/>:category?<>
      <div className="form-actions"><button className="text-button" onClick={()=>setSelected(null)}><ArrowLeft size={16}/>All categories</button><button className="button button-outline" onClick={()=>start(category)}><Pencil size={16}/>Edit category</button><button className="button button-outline" onClick={()=>confirm('deleteCategory',category.id,category.name)}><Trash2 size={16}/>Delete category</button></div>
      <div className="admin-category-detail"><div className="admin-category-detail-image"><AssetImage src={category.image??''} alt={category.name} sizes="200px"/></div><div><h2>{category.name}</h2><p>{category.description}</p><span>{products.length} {products.length===1?'product':'products'}</span></div></div>
      <section className="admin-panel table-scroll"><table><caption className="sr-only">Products in {category.name}</caption><thead><tr><th>Product</th><th>Selling price</th><th>Status</th><th>Actions</th></tr></thead><tbody>{products.map(p=><tr key={p.slug}><td><div className="admin-product-identity"><span className="admin-product-thumb"><AssetImage src={p.image} alt="" sizes="44px"/></span><button className="text-button" onClick={()=>setEditingProduct(p)}>{p.name}</button></div></td><td>{formatPrice(p.price)}</td><td><span className={p.status==='active'?'admin-status-active':'admin-status-archived'}>{p.status==='active'?'Active':'Archived'}</span></td><td><div className="row-actions"><button className="icon-button" aria-label={`Edit ${p.name}`} onClick={()=>setEditingProduct(p)}><Pencil size={16}/></button>{p.status==='active'&&<button className="icon-button" aria-label={`Archive ${p.name}`} onClick={()=>confirm('archiveProduct',p.slug,p.name)}><Archive size={16}/></button>}<button className="icon-button" aria-label={`Delete ${p.name}`} onClick={()=>confirm('deleteProduct',p.slug,p.name)}><Trash2 size={16}/></button></div></td></tr>)}</tbody></table>{!products.length&&<div className="empty-state"><p>No products in {category.name} yet.</p><Link className="button button-dark" href={`/admin/products?new=1&category=${category.id}`}><Plus size={16}/>Add a product</Link></div>}</section>
    </>:<div className="admin-category-grid">{categories.map(c=>{const count=state.products.filter(p=>p.category===c.id).length;return <article className="admin-category-card" key={c.id}>
      <button className="admin-category-open" aria-label={`View products in ${c.name}`} onClick={()=>setSelected(c.id)}><div className="admin-category-image"><AssetImage src={c.image??''} alt={c.name} sizes="(max-width:600px) 100vw, (max-width:1100px) 50vw, 33vw"/></div><div className="admin-category-copy"><h2>{c.name}<ArrowUpRight size={20}/></h2><p>{c.description||'Add a short description for this collection.'}</p></div></button>
      <div className="admin-category-actions"><span>{count} {count===1?'product':'products'}</span><button className="text-button" onClick={()=>start(c)} aria-label={`Edit ${c.name}`}><Pencil size={15}/>Edit</button><button className="icon-button" aria-label={`Delete ${c.name}`} onClick={()=>confirm('deleteCategory',c.id,c.name)}><Trash2 size={16}/></button></div>
    </article>;})}</div>}
    <AdminDialog open={open} onClose={close} title={editing?'Edit category':'Add category'}>{open&&<form className="editor-form" aria-busy={busy} data-discard-handled="true" data-image-unsaved={!!imageUpload.selection.file} onSubmit={async event=>{
      event.preventDefault();if(submitting.current)return;
      try{validateCategory(categories,{name,originalId:editing?.id,description});if(!imageUpload.selection.file&&!validCategoryImage(image))throw new Error('Choose a category image before saving.');}catch(failure){setError((failure as Error).message);return;}
      submitting.current=true;setBusy(true);setError('');
      try{
        if(imageUpload.selection.file&&!imageUpload.selection.uploadedUrl)setStage('Uploading category image…');
        const savedImage=await imageUpload.resolve(image);setStage('Saving category…');
        const result=await saveCategory(name,editing?.id,{image:savedImage,description});
        if(result.error)setError(`${result.error} Your changes and any uploaded image are kept. Retry Save.`);
        else{imageUpload.clear();notify(editing?'Category updated.':'Category added.');setOpen(false);}
      }catch(failure){setError(failure instanceof Error?failure.message:'Could not save the category. Your changes are kept for retry.');}
      finally{submitting.current=false;setBusy(false);setStage('');}
    }}><fieldset className="admin-save-fields" disabled={busy}>
      <label>Category name<input required maxLength={80} value={name} disabled={busy} onChange={event=>setName(event.target.value)}/></label>
      <label>Short description<textarea maxLength={240} rows={3} value={description} disabled={busy} onChange={event=>setDescription(event.target.value)}/></label>
      <ImagePicker label="Category image" value={image} kind="category" uploadOnly onChange={setImage} control={imageUpload} disabled={busy}/>
      </fieldset><SaveFeedback stage={stage}/>{error&&feedback(error)}<div className="form-actions"><button type="button" className="button button-outline" disabled={busy} onClick={close}>Cancel</button><button type="submit" className="button button-dark" disabled={busy}>{busy?'Saving Category…':'Save category'}</button></div>
    </form>}</AdminDialog>
    <AdminDialog open={!!editingProduct} onClose={()=>setEditingProduct(null)} title="Edit product">{editingProduct&&<ProductForm key={editingProduct.slug} product={editingProduct} onCancel={()=>setEditingProduct(null)} onSaved={name=>{notify(`${name} updated.`);setEditingProduct(null);}}/>}</AdminDialog>
    <AdminDialog open={!!confirmation} onClose={()=>{if(!busy)setConfirmation(null);}} title={confirmation?.kind==='archiveProduct'?'Archive product?':confirmation?.kind==='deleteCategory'?'Delete category?':'Delete product?'}>
      <div className="admin-category-confirm"><AlertTriangle size={24}/><p><strong>{confirmation?.name}</strong></p><p>{confirmation?.kind==='archiveProduct'?'This hides the product from the storefront. You can restore it by editing its status.':confirmation?.kind==='deleteCategory'?'This permanently deletes this category. Only empty categories can be deleted. Products are never deleted with a category.':'This permanently deletes the product from the catalogue. This cannot be undone. Saved order records and uploaded image files are kept; existing bags will show the item as unavailable.'}</p>
      <SaveFeedback stage={busy?"Updating catalogue…":""}/>{!!assigned&&feedback(`${assigned} assigned ${assigned===1?'product remains':'products remain'}. Move or delete these products first, including archived products.`)}
      {error&&feedback(error)}<div className="form-actions"><button className="button button-outline" disabled={busy} onClick={()=>setConfirmation(null)}>Cancel</button><button className="button button-dark" disabled={busy||!!assigned} onClick={async()=>{
        if(!confirmation||busy)return;setBusy(true);setError('');try{const result=await(confirmation.kind==='deleteCategory'?deleteCategory(confirmation.id):confirmation.kind==='deleteProduct'?deleteProduct(confirmation.id):archiveProduct(confirmation.id));if(result.error)setError(result.error);else{if(confirmation.kind==='deleteCategory'&&selected===confirmation.id)setSelected(null);notify(confirmation.kind==='archiveProduct'?'Product archived.':confirmation.kind==='deleteCategory'?'Category deleted.':'Product deleted.');setConfirmation(null);}}finally{setBusy(false);}
      }}>{busy?'Saving…':confirmation?.kind==='archiveProduct'?'Confirm archive':'Confirm delete'}</button></div></div>
    </AdminDialog>
  </>;
}
