import { canFulfil } from "./order-fulfilment";
import { migrateOrderPayment } from "./order-payment";
import { readAddressBooks, type AddressBooks } from './customer-addresses';
import { cleanCheckoutDetails, checkoutDetailsError, deliveryFee } from './checkout-details';
import { homeBanners, readBannerManager } from "./home-banners";
import { readCategories } from "./managed-categories";
import { readCarePages } from "./customer-care";
import type { CarePages } from "../types/customer-care";
import type { Banner, CartItem, Coupon, DemoOrder, LocalState, OrderStatus } from "../types/local-store";
import { defaultBanner } from "../data/default-banner";
import { CatalogueError, readCatalogue } from "./cloud-catalogue";
import { validCoupon, validImageReference, validOrder } from "./local-validation";
import { cartError, cartSubtotal, couponResult, internalDestination, orderTotals } from "./local-commerce";

export interface ShopperCart { items: CartItem[]; couponCode: string; updatedAt: number; migrated?: boolean; requests?: string[]; checkouts?: Record<string, string> }
export interface CommerceData { customerAddresses?: AddressBooks; orderSequence?: number; bannerManager?: import("../types/home-banner").BannerManagerData; categoriesInitialized?: boolean; categories?: import("../types/product").ManagedCategory[]; version: 1; products: LocalState["products"]; customerCare?: CarePages; banner?: Banner; coupons: Coupon[]; orders: DemoOrder[]; owners: Record<string, string>; carts: Record<string, ShopperCart> }
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const list = (value: unknown): unknown[] => value === undefined || value === null ? [] : Array.isArray(value) ? value : (() => { throw new CatalogueError("The database contains an invalid list.", 502); })();
export function validCart(value: unknown): value is CartItem[] {
  return Array.isArray(value) && value.length <= 200 && value.every(item => record(item) && typeof item.slug === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug) && item.slug.length <= 80 && typeof item.variantId === "string" && item.variantId.length > 0 && item.variantId.length <= 80 && Number.isInteger(item.quantity) && Number(item.quantity) >= 1 && Number(item.quantity) <= 99) && new Set(value.map(item => `${item.slug}:${item.variantId}`)).size === value.length;
}
export function cleanBanner(value: unknown, products: LocalState["products"]): Banner {
  if (!record(value) || ![value.heading, value.description, value.cta].every(v => typeof v === "string" && !!v.trim()) || String(value.heading).length > 150 || String(value.description).length > 500 || String(value.cta).length > 60 || typeof value.destination !== "string" || !internalDestination(value.destination, products) || (value.image !== undefined && !validImageReference(value.image))) throw new CatalogueError("Complete the banner fields and choose a valid image and destination.");
  return { heading: String(value.heading).trim(), description: String(value.description).trim(), cta: String(value.cta).trim(), destination: value.destination, ...(value.image ? { image: String(value.image) } : {}) };
}
export function cleanCoupon(value: unknown): Coupon {
  if (!validCoupon(value)) throw new CatalogueError("Check the coupon code, discount, minimum spend, and dates.");
  const { id, code, name, kind, amount, minimum, startsAt, endsAt, enabled } = value;
  return { id, code, name, kind, amount, minimum, startsAt, endsAt, enabled };
}
export function readCommerce(value: unknown): CommerceData {
  const products = readCatalogue(value);
  const raw = record(value) ? value : {};
  const coupons = list(raw.coupons).map(cleanCoupon);
  const orders = list(raw.orders).map(migrateOrderPayment);
  if (raw.orderSequence !== undefined && (!Number.isInteger(raw.orderSequence) || Number(raw.orderSequence) < 0 || Number(raw.orderSequence) > 999999)) throw new CatalogueError("The saved order sequence is invalid.", 502);
  if (coupons.length > 100 || new Set(coupons.map(c => c.id)).size !== coupons.length || new Set(coupons.map(c => c.code)).size !== coupons.length || orders.length > 500 || !orders.every(validOrder) || new Set(orders.map(o => o.id)).size !== orders.length) throw new CatalogueError("The saved workspace contains invalid records.", 502);
  const owners: Record<string,string> = {};
  if (record(raw.owners)) for (const [key, value] of Object.entries(raw.owners)) if (/^[a-f0-9]{32}$/.test(String(value))) owners[key] = String(value);
  const carts: Record<string,ShopperCart> = {};
  if (record(raw.carts)) for (const [id, cart] of Object.entries(raw.carts)) {
    if (!/^[a-f0-9]{32}$/.test(id) || !record(cart) || !validCart(cart.items ?? []) || typeof cart.couponCode !== "string" || cart.couponCode.length > 30 || typeof cart.updatedAt !== "number") throw new CatalogueError("The saved carts contain invalid data.", 502);
    carts[id] = { items: (cart.items ?? []) as CartItem[], couponCode: cart.couponCode, updatedAt: cart.updatedAt, migrated: cart.migrated === true, requests: list(cart.requests).filter((s): s is string => typeof s === "string").slice(-30), checkouts: record(cart.checkouts) ? Object.fromEntries(Object.entries(cart.checkouts).filter(([key,value])=>/^[a-zA-Z0-9-]{8,80}$/.test(key)&&typeof value==='string')) as Record<string,string> : {} };
  }
  return { version: 1, customerAddresses:readAddressBooks(raw.customerAddresses), orderSequence: Number(raw.orderSequence ?? 0), products, ...(raw.bannerManager ? {bannerManager:readBannerManager(raw.bannerManager)} : {}), categories: readCategories(raw.categoriesInitialized===true && raw.categories==null ? [] : raw.categories, products), ...(raw.categoriesInitialized===true?{categoriesInitialized:true}:{}), ...(raw.customerCare ? { customerCare: readCarePages(raw.customerCare) } : {}), ...(raw.banner ? { banner: cleanBanner(raw.banner, products) } : {}), coupons, orders, owners, carts };
}
export function shopperState(data: CommerceData, shopper: string, admin = false): LocalState {
  const cart = data.carts[shopper];
  const ownOrders = data.orders.filter(order => data.owners[order.id] === shopper);
  return { homeBanners: admin?homeBanners(data):homeBanners(data).filter(b=>b.status==='active'), categories: readCategories(data.categories, data.products), products: admin ? data.products : data.products.filter(p => p.status === "active"), banner: data.banner ?? defaultBanner, coupons: admin ? data.coupons : data.coupons.filter(c => c.code === cart?.couponCode), cart: cart?.items ?? [], couponCode: cart?.couponCode ?? "", orders: admin ? data.orders : ownOrders.map(({customerAccount, ...order}) => ({...order, notification:undefined, customerNotification:undefined, tracking:order.tracking?{...order.tracking,notification:undefined}:undefined, checkoutDetails:undefined, customer:customerAccount ? "Signed-in customer" : order.customer})) };
}
export function adminChange(data: CommerceData, input: unknown): CommerceData {
  if (!record(input)) throw new CatalogueError("Choose a valid workspace action.");
  if (input.action === "banner") return { ...data, banner: cleanBanner(input.banner, data.products) };
  if (input.action === "coupon") {
    const coupon = cleanCoupon(input.coupon);
    if (data.coupons.some(c => c.id !== coupon.id && c.code === coupon.code)) throw new CatalogueError("A coupon with this code already exists.", 409);
    const existing = data.coupons.some(c => c.id === coupon.id);
    if (!existing && data.coupons.length >= 100) throw new CatalogueError("The workspace supports up to 100 coupons.");
    return { ...data, coupons: existing ? data.coupons.map(c => c.id === coupon.id ? coupon : c) : [...data.coupons, coupon] };
  }
  if (input.action === "toggleCoupon") {
    if (!data.coupons.some(c=>c.id===input.id)) throw new CatalogueError("Coupon not found.",404);
    return { ...data, coupons: data.coupons.map(c => c.id === input.id ? { ...c, enabled: !c.enabled } : c) };
  }
  if (input.action === "deleteCoupon") {
    if (input.confirmed !== true) throw new CatalogueError("Confirm coupon deletion first.");
    if (typeof input.id !== "string" || !data.coupons.some(c => c.id === input.id)) throw new CatalogueError("Coupon not found. Refresh and try again.", 404);
    // Keep historical orders and selected cart codes: checkout revalidates against the current coupon list.
    return { ...data, coupons: data.coupons.filter(c => c.id !== input.id) };
  }
  if (input.action === "orderStatus") {
    if (!["Processing","Shipped","Delivered","Cancelled"].includes(String(input.status))) throw new CatalogueError("Choose a valid order status.");
    if (!data.orders.some(o=>o.id===input.id)) throw new CatalogueError("Order not found.",404);
    const order=data.orders.find(o=>o.id===input.id)!;
    if(input.status==='Delivered'&&!canFulfil(order))throw new CatalogueError('Only verified paid orders can be marked as fulfilled.',409);
    if(order.payment&&input.status!=='Cancelled'&&(order.payment.status!=='captured'||!order.payment.cartFinalized||order.payment.issue))throw new CatalogueError('Only verified captured payments can proceed to fulfilment.',409);
    return { ...data, orders: data.orders.map(o=>o.id===input.id?{...o,status:input.status as OrderStatus}:o) };
  }
  if (input.action === "importWorkspace") {
    const coupons = list(input.coupons).map(cleanCoupon);
    const orders = list(input.orders).map(value=>{if(!record(value))return value;const clean={...value};delete clean.payment;return clean;});
    if (coupons.length > 100 || orders.length > 500 || !orders.every(validOrder)) throw new CatalogueError("Choose valid saved workspace data to import.");
    const merged = [...data.coupons];
    for (const c of coupons) if (!merged.some(v=>v.id===c.id || v.code===c.code)) merged.push(c);
    const mergedOrders = [...data.orders];
    for (const o of orders) if (!mergedOrders.some(v=>v.id===o.id)) mergedOrders.push(o);
    if (merged.length > 100 || mergedOrders.length > 500) throw new CatalogueError("The workspace data limit would be exceeded.");
    return { ...data, coupons: merged, orders: mergedOrders, banner: data.banner ?? cleanBanner(input.banner, data.products) };
  }
  throw new CatalogueError("Choose a valid workspace action.");
}
export function cartChange(data: CommerceData, shopper: string, input: unknown, now = Date.now(), customer?: import("../types/local-store").OrderCustomer): { data: CommerceData; order?: DemoOrder } {
  if (!/^[a-f0-9]{32}$/.test(shopper) || !record(input) || typeof input.requestId !== "string" || !/^[a-zA-Z0-9-]{8,80}$/.test(input.requestId)) throw new CatalogueError("A valid shopping session and request are required.");
  const old = data.carts[shopper] ?? { items: [], couponCode: "", updatedAt: now };
  const requests = old.requests ?? [];
  const existingOrderId = (old.checkouts && Object.prototype.hasOwnProperty.call(old.checkouts,input.requestId) ? old.checkouts[input.requestId] : undefined) ?? (input.action === "checkout" ? data.orders.find(o=>o.id===`SW-${shopper.slice(0,8)}-${input.requestId}`&&data.owners[o.id]===shopper)?.id : undefined);
  if (existingOrderId) {
    const order=data.orders.find(o=>o.id===existingOrderId);
    if(order?.customerAccount && order.customerAccount.uid!==customer?.uid) throw new CatalogueError("This checkout belongs to another customer. Refresh and try again.",403);
    return {data,order};
  }
  if (requests.includes(input.requestId)) return { data };
  let items = [...old.items]; let couponCode = old.couponCode; let migrated = old.migrated;
  if (input.action === "importCart") {
    if (!validCart(input.cart) || typeof input.couponCode !== "string" || input.couponCode.length > 30) throw new CatalogueError("The previous cart could not be imported.");
    if (!old.migrated && !old.items.length) { items = input.cart.map(({slug,variantId,quantity})=>({slug,variantId,quantity})); couponCode = input.couponCode; }
    migrated = true;
  } else if (input.action === "clear") { items = []; couponCode = "";
  } else if (input.action === "removeCoupon") { couponCode = "";
  } else if (input.action === "coupon") {
    const code = typeof input.code === "string" ? input.code.trim().toUpperCase() : "";
    const result = couponResult(data.coupons.find(c=>c.code===code),cartSubtotal(items,data.products),new Date(now).toISOString().slice(0,10));
    if(result.error) throw new CatalogueError(result.error);
    couponCode = code;
  } else if (input.action === "remove") { items = items.filter(i=>!(i.slug===input.slug&&i.variantId===input.variantId));
  } else if (input.action === "add" || input.action === "set") {
    if (typeof input.slug !== "string" || typeof input.variantId !== "string" || !Number.isInteger(input.quantity) || Number(input.quantity)<1 || Number(input.quantity)>99) throw new CatalogueError("Choose a whole quantity from 1 to 99.");
    const existing = items.find(i=>i.slug===input.slug&&i.variantId===input.variantId);
    const next = {slug:input.slug,variantId:input.variantId,quantity:Number(input.quantity)+(input.action==='add'?(existing?.quantity??0):0)};
    const error = cartError(next,data.products);
    if(error && !(input.action==='set'&&existing&&next.quantity<existing.quantity)) throw new CatalogueError(error);
    if (!existing && items.length >= 200) throw new CatalogueError("Your bag supports up to 200 different variants.");
    items = existing ? items.map(i=>i===existing?next:i) : [...items,next];
  } else if (input.action !== "checkout") throw new CatalogueError("Choose a valid cart action.");
  let order: DemoOrder | undefined;
  const products = data.products; let orders = data.orders; let owners = data.owners;
  let orderSequence = data.orderSequence ?? 0;
  if (input.action === "checkout") {
    const details=customer?cleanCheckoutDetails(input.checkoutDetails):null;
    if(customer&&!details)throw new CatalogueError(checkoutDetailsError(input.checkoutDetails));
    if(!items.length) throw new CatalogueError("Your bag is empty.");
    if(orders.length>=500) throw new CatalogueError("The saved order limit has been reached. Contact support.");
    const invalid=items.map(i=>cartError(i,products)).find(Boolean); if(invalid) throw new CatalogueError(invalid,409);
    const totals=orderTotals({...shopperState(data,shopper),cart:items,couponCode,coupons:data.coupons,products},new Date(now).toISOString().slice(0,10));
    if(totals.couponError) throw new CatalogueError(totals.couponError,409);
    const shipping=details?deliveryFee(totals.total):0;
    // Allocate inside the workspace transaction so concurrent checkouts cannot share an ID.
    orderSequence = Math.max(orderSequence, ...orders.map(o => /^SW\d{6}$/.test(o.id) ? Number(o.id.slice(2)) : 0)) + 1;
    if (orderSequence > 999999) throw new CatalogueError("Order numbers are exhausted. Please contact support.", 503);
    const id = `SW${String(orderSequence).padStart(6, "0")}`;
    order={id,customer:customer?.name??"Guest shopper",...(customer?{customerAccount:{...customer}}:{}),createdAt:new Date(now).toISOString(),status:"Processing",lines:items.map(i=>{const p=products.find(p=>p.slug===i.slug)!;return{name:p.name,variant:p.variants.find(v=>v.id===i.variantId)!.label,quantity:i.quantity,unitPrice:p.price};}),subtotal:totals.subtotal,discount:totals.discount,total:Math.round((totals.total+shipping)*100)/100,...(details?{checkoutDetails:details,deliveryFee:shipping}:{}),...(couponCode?{coupon:couponCode}:{})};
    orders=[order,...orders]; owners={...owners,[id]:shopper}; items=[];couponCode="";
  }
  const checkouts = { ...old.checkouts, ...(order ? { [input.requestId]:order.id } : {}) };
  const cart: ShopperCart={items,couponCode,updatedAt:now,migrated,requests:[...requests,input.requestId].slice(-30),checkouts:Object.fromEntries(Object.entries(checkouts).slice(-100))};
  // Carts are session-scoped; expired carts can be removed without touching order ownership.
  const carts=Object.fromEntries(Object.entries(data.carts).filter(([,c])=>c.updatedAt>now-30*24*60*60*1000));
  if(!carts[shopper]&&Object.keys(carts).length>=10000) throw new CatalogueError("Shopping is busy. Please try again shortly.",503);
  carts[shopper]=cart;
  return {data:{...data,orderSequence,products,orders,owners,carts},...(order?{order}:{})};
}
