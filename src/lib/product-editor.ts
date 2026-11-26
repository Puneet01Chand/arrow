import { getProductInformation } from "../data/product-information";
import type { CategoryId, Product } from "../types/product";
import { validImageReference, validProduct } from "./local-validation";
import { isImageKitUrl } from "./image-hosts";
import { categories, gripCategory } from "../data/categories";
export interface VariantDraft { id: string; label: string; color: string; image: string; isColor?: boolean }
export interface ProductDraft {
  features: string; specifications: [string,string][]; tag: string; images: string[];
  name: string; description: string; category: CategoryId;
  image: string; price: string; compare: string;
  status: Product["status"]; featured: boolean; popular: boolean;
  hasVariants: boolean; variants: VariantDraft[];
}
export type ProductErrors = Record<string, string>;
export function productSlug(title: string) {
  return title.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80).replace(/-$/, "");
}
export function hasProductVariants(product: Product) {
  return product.hasVariants ?? (product.variants.length > 1 || product.variants.some(variant => !!variant.color));
}
export function selectedProductVariant(product:Product,selectedId='') {
  return product.variants.find(variant=>variant.id===selectedId)
    ?? (!hasProductVariants(product)||product.variants.length===1?product.variants[0]:undefined);
}
export function productGalleryImages(product:Product) {
  return Array.from(new Set([product.image,...(product.images??[]),...product.variants.map(variant=>variant.image)].filter((image):image is string=>!!image)));
}
// Uploaded grip photos often contain large blank margins. Trim those at the
// image CDN, preserving the original upload and the complete product itself.
export function productDisplayImage(image:string,category:string) {
  if(!gripCategory(category))return image;
  try {
    const url=new URL(image);
    if(!isImageKitUrl(image)||url.searchParams.has('ik-s'))return image;
    const existing=url.searchParams.get('tr');
    url.searchParams.set('tr',existing?`t-true:${existing}`:'t-true');
    return url.toString();
  }catch{return image;}
}
export function productVariantImage(product:Product,variantId:string) {
  return productDisplayImage(product.variants.find(variant=>variant.id===variantId)?.image||product.image,product.category);
}
export function createProductDraft(product?: Product): ProductDraft {
  const information = product ? getProductInformation(product) : undefined;
  return {
    features: information?.features.join("\n") ?? "", specifications: information?.specifications.map(([label,value])=>[label,value]) ?? [], tag: product?.tag ?? "", images: product?.images ?? [],
    name: product?.name ?? "", description: information?.description ?? product?.description ?? "",
    category: product?.category ?? categories[0].id, image: product?.image ?? "", price: product ? String(product.price) : "",
    compare: product?.compareAtPrice === undefined ? "" : String(product.compareAtPrice),
    status: product?.status ?? "active", featured: product?.featured ?? false, popular: product?.popular ?? false,
    hasVariants: product ? hasProductVariants(product) : false,
    variants: product?.variants.map(variant => ({ id: variant.id, label: variant.label, color: variant.color ?? "", image: variant.image ?? "" })) ?? [],
  };
}
const validMoney = (value: string) => value.trim() !== "" && Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 10000000 && Math.abs(Number(value) * 100 - Math.round(Number(value) * 100)) < .00001;
export function prepareProduct(draft: ProductDraft, products: Product[], original?: Product, pendingImage = false, pendingGallery = false): { product?: Product; errors: ProductErrors } {
  const errors: ProductErrors = {};
  const name = draft.name.trim(), description = draft.description.trim();
  const base = productSlug(name) || "product";
  let slug = original?.slug ?? base;
  if (!original) {
    for (let suffix = 2; products.some(product => product.slug === slug); suffix++) {
      const ending = `-${suffix}`;
      slug = `${base.slice(0, 80 - ending.length).replace(/-$/, "")}${ending}`;
    }
  }
  const features = draft.features.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  if (features.length > 20 || features.some(line=>line.length>300)) errors.features = "Use up to 20 bullet points, each within 300 characters.";
  if (draft.tag.length > 40) errors.tag = "Keep the product tag within 40 characters.";
  if (draft.images.length > 7 || (!pendingGallery && draft.images.some(image=>!validImageReference(image))) || new Set(draft.images.filter(Boolean)).size !== draft.images.filter(Boolean).length) errors.images = "Choose up to 7 different additional images.";
  if (draft.specifications.length > 30 || draft.specifications.some(([label,value])=>!label.trim()||!value.trim()||label.length>100||value.length>500) || new Set(draft.specifications.map(([label])=>label.trim().toLowerCase())).size!==draft.specifications.length) errors.specifications = "Complete each specification with a unique name (up to 100 characters) and value (up to 500). Up to 30 rows are supported.";
  if (!name || name.length > 180) errors.name = "Enter a product name (up to 180 characters).";
  if (!description || description.length > 2000) errors.description = "Enter a description (up to 2,000 characters).";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.category) || draft.category.length > 80) errors.category = "Choose a valid category.";
  if (!["active", "archived"].includes(draft.status)) errors.status = "Choose Active or Archived.";
  if (!pendingImage && !validImageReference(draft.image)) errors.image = "Upload a product image.";
  if (!validMoney(draft.price)) errors.price = "Enter a non-negative selling price with up to two decimal places.";
  if (draft.compare.trim() && (!validMoney(draft.compare) || Number(draft.compare) <= Number(draft.price))) errors.compare = "Original price must be greater than the selling price.";
  if (draft.hasVariants) {
    if (!draft.variants.length || draft.variants.length > 20) errors.variants = "Add between 1 and 20 colour or option variants.";
    const labels = new Set<string>();
    for (const variant of draft.variants) {
      const key = `variant-${variant.id}`;
      const label = variant.label.trim();
      if (!label || label.length > 100) errors[`${key}-label`] = "Enter a colour or option name (up to 100 characters).";
      else if (labels.has(label.toLowerCase())) errors[`${key}-label`] = "Use a different name for each variant.";
      labels.add(label.toLowerCase());
      const existingOption = original?.variants.find(item => item.id === variant.id);
      // New rows are colours unless explicitly added as a plain option.
      const colorRow = variant.isColor ?? (!!variant.color || !!existingOption?.color || !existingOption);
      if (colorRow && !/^#[0-9a-fA-F]{6}$/.test(variant.color)) errors[`${key}-color`] = "Use a six-digit hex colour, such as #A6CE39.";
      if (variant.image && !validImageReference(variant.image)) errors[`${key}-image`] = "Upload a product image.";
    }
  }
  if (Object.keys(errors).length || pendingImage || pendingGallery) return { errors };
  // Drop cleared fields entirely rather than storing undefined keys.
  const variants = draft.hasVariants ? draft.variants.map(variant => {
    const next: Product["variants"][number] = { ...original?.variants.find(item => item.id === variant.id), id: variant.id, label: variant.label.trim() };
    delete next.color; delete next.image;
    if (variant.color) next.color = variant.color;
    if (variant.image) next.image = variant.image;
    return next;
  }) : [{
    ...(original?.variants.length === 1 ? original.variants[0] : {}),
    id: original?.variants.length === 1 ? original.variants[0].id : "standard",
    label: original?.variants.length === 1 && !hasProductVariants(original) ? original.variants[0].label : "Standard",
  }];
  const product: Product = { ...original, name, slug, description, category: draft.category,
    image: draft.image, images: draft.images, tag: draft.tag.trim(), information: {version:1, features,specifications: draft.specifications.map(([label,value])=>[label.trim(),value.trim()])}, price: Number(draft.price), compareAtPrice: draft.compare.trim() ? Number(draft.compare) : undefined,
    status: draft.status, featured: draft.featured, popular: draft.popular, hasVariants: draft.hasVariants,
    variants, addedAt: original?.addedAt ?? new Date().toISOString(),
  };
  if (!validProduct(product)) return { errors: { form: "Check the product information before saving." } };
  return { product, errors: {} };
}
