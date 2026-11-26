import { categories as defaults } from "../data/categories";
import type { ManagedCategory, Product } from "../types/product";
import { CatalogueError } from "./cloud-catalogue";
import { validImageReference } from "./local-validation";
import { isLocalImage } from "./image-hosts";
import { productSlug } from "./product-editor";

export function validCategoryImage(value:unknown):value is string {
  return typeof value==="string" && (defaults.some(c=>c.image===value) || ((value.startsWith("https://") || isLocalImage(value)) && validImageReference(value)));
}

export function readCategories(value: unknown, products: Product[] = []): ManagedCategory[] {
  if (value !== undefined && value !== null && (!Array.isArray(value) || value.length > 100)) throw new CatalogueError("The saved category list is invalid.", 502);
  const result: ManagedCategory[] = value == null ? defaults.map(category=>({...category})) : [];
  const seen = new Set<string>();
  for (const item of (value ?? []) as unknown[]) {
    if (!item || typeof item !== "object" || !("id" in item) || !("name" in item) || typeof item.id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id) || item.id.length > 80 || item.id === 'all' || typeof item.name !== "string" || !item.name.trim() || item.name.length > 80 || seen.has(item.id)) throw new CatalogueError("The saved category list is invalid.", 502);
    seen.add(item.id);
    const original=defaults.find(c=>c.id===item.id);
    const extra=item as {description?:unknown;image?:unknown};
    if((extra.description!==undefined&&(typeof extra.description!=="string"||extra.description.length>240))||(extra.image!==undefined&&(typeof extra.image!=="string"||(extra.image!==""&&!validCategoryImage(extra.image)))))throw new CatalogueError("The saved category details are invalid.",502);
    const category = { ...original, id:item.id,name:item.name.trim(), ...(extra.description!==undefined?{description:String(extra.description).trim()}:{}), ...(extra.image!==undefined?{image:String(extra.image)}:{}) };
    const index=result.findIndex(c=>c.id===item.id);
    if(index<0)result.push(category);else result[index]=category;
  }
  // Preserve older product associations rather than dropping unrecognised identifiers.
  for(const product of products)if(!result.some(c=>c.id===product.category))result.push({id:product.category,name:product.category.split('-').map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(' ')});
  if(result.length>100)throw new CatalogueError("The category limit has been reached.",502);
  if(new Set(result.map(c=>c.name.toLocaleLowerCase('en'))).size!==result.length)throw new CatalogueError("Category names must be unique.",409);
  return result;
}
export function saveCategory(categories: ManagedCategory[], input: unknown): ManagedCategory[] {
  if(!input||typeof input!=='object'||!('name' in input)||typeof input.name!=='string')throw new CatalogueError("Enter a category name.");
  const name=input.name.trim();
  if(!name||name.length>80)throw new CatalogueError("Enter a category name of up to 80 characters.");
  const original='originalId' in input?input.originalId:undefined;
  if(original!==undefined&&(typeof original!=='string'||!categories.some(c=>c.id===original)))throw new CatalogueError("Category not found. Refresh and try again.",404);
  const id=typeof original==='string'?original:productSlug(name);
  if(!id||id==='all')throw new CatalogueError("Use a category name that produces a valid URL identifier.");
  if(categories.some(c=>c.id!==original&&(c.name.toLocaleLowerCase('en')===name.toLocaleLowerCase('en')||c.id===id)))throw new CatalogueError("A category with this name or URL identifier already exists.",409);
  if(original===undefined&&categories.length>=100)throw new CatalogueError("Up to 100 categories are supported.");
  const details=input as {description?:unknown;image?:unknown};
  if(details.description!==undefined&&(typeof details.description!=="string"||details.description.length>240))throw new CatalogueError("Keep the short description within 240 characters.");
  if(details.image!==undefined&&(typeof details.image!=="string"||(details.image!==""&&!validCategoryImage(details.image))))throw new CatalogueError("Choose a valid category image.");
  const extra={...(details.description!==undefined?{description:String(details.description).trim()}:{}),...(details.image!==undefined?{image:String(details.image)}:{})};
  return original===undefined?[...categories,{id,name,...extra}]:categories.map(c=>c.id===original?{...c,name,...extra}:c);
}

export function deleteCategory(categories:ManagedCategory[],products:Product[],id:unknown,confirmed:unknown):ManagedCategory[] {
  if(confirmed!==true)throw new CatalogueError("Confirm category deletion first.");
  if(typeof id!=="string"||!categories.some(c=>c.id===id))throw new CatalogueError("Category not found.",404);
  if(products.some(p=>p.category===id))throw new CatalogueError("Move or delete all assigned products, including archived products, before deleting this category.",409);
  return categories.filter(c=>c.id!==id);
}
