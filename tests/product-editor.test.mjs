import test from "node:test";
import assert from "node:assert/strict";
import { createProductDraft, prepareProduct, productSlug, selectedProductVariant, productGalleryImages, productDisplayImage, productVariantImage } from "/tmp/aerovate-local-tests/lib/product-editor.js";
import { persistProduct, CATALOGUE_STORAGE_KEY } from "/tmp/aerovate-local-tests/lib/product-persistence.js";
import { parseSnapshot, validProduct } from "/tmp/aerovate-local-tests/lib/local-validation.js";

const image = "https://ik.imagekit.io/h7hysjvds/sky-warriors/products/test.png";
const state = { couponCode: "", products: [], cart: [], orders: [], coupons: [], banner: { heading: "Play", description: "Play more", cta: "Shop", destination: "/products" } };
function completeDraft() { return { ...createProductDraft(), name: "Court Bag", description: "A court bag for daily sessions.", category: "bags", image, price: "1200", compare: "1500", stock: "0", featured: true, popular: true }; }
function storage() { const saved = new Map(); return { saved, setItem(key, value) { saved.set(key, value); } }; }

test('cart, checkout and receipt images follow the purchased color with a main-image fallback',()=>{
  const blue=image+'?color=blue';
  const product={category:'bags',image,variants:[{id:'blue',image:blue},{id:'white'},{id:'legacy',image:''}]};
  assert.equal(productVariantImage(product,'blue'),blue);
  for(const id of ['white','legacy','missing'])assert.equal(productVariantImage(product,id),image);
  assert.equal(new URL(productVariantImage({...product,category:'grips'},'blue')).searchParams.get('tr'),'t-true');
});

test('grip displays remove uploaded blank margins without changing other categories or source images',()=>{
  const trimmed=new URL(productDisplayImage(image,'grips'));
  assert.equal(trimmed.searchParams.get('tr'),'t-true');
  assert.equal(trimmed.pathname,new URL(image).pathname);
  assert.equal(new URL(productDisplayImage(image+'?tr=w-600&q=80','grips')).searchParams.get('tr'),'t-true:w-600');
  for(const source of ['blob:http://localhost/preview','/images/grip.png','https://other.example/grip.png',image+'?ik-s=signed'])assert.equal(productDisplayImage(source,'grips'),source);
  assert.equal(productDisplayImage(image,'bags'),image);
});

test('product gallery includes main, extra and every color image once, including before a color is selected',()=>{
  const red=image+'?color=red',blue=image+'?color=blue',extra=image+'?view=back';
  const product={image,images:[extra,image],variants:[{id:'red',image:red},{id:'blue',image:blue},{id:'white'},{id:'duplicate',image:red}]};
  assert.deepEqual(productGalleryImages(product),[image,extra,red,blue]);
  assert.deepEqual(productGalleryImages({...product,images:undefined,variants:[{id:'one'}]}),[image]);
  assert.deepEqual(productGalleryImages({...product,image:'',images:[],variants:[]}),[]);
  assert.deepEqual(productGalleryImages({...product,variants:[{id:'local',image:'blob:http://localhost/color-preview'}]}),[image,extra,'blob:http://localhost/color-preview']);
});

test('one color is selected automatically; multiple colors require an explicit valid choice',()=>{
  const blue={id:'blue',label:'Blue',color:'#0088FF',image};
  const white={id:'white',label:'White',color:'#FFFFFF'};
  const product={hasVariants:true,variants:[blue]};
  assert.equal(selectedProductVariant(product),blue);
  assert.equal(selectedProductVariant(product,'old-product-color'),blue);
  const multiple={...product,variants:[blue,white]};
  assert.equal(selectedProductVariant(multiple),undefined);
  assert.equal(selectedProductVariant(multiple,'old-product-color'),undefined);
  assert.equal(selectedProductVariant(multiple,'white'),white);
  assert.equal(selectedProductVariant({...product,variants:[]}),undefined);
});

test("new drafts contain no fabricated image, inventory, or variants; slugs are generated", () => {
  const draft = createProductDraft(); assert.equal(draft.stock, undefined); assert.equal(draft.image, ""); assert.deepEqual(draft.variants, []); assert.equal(draft.hasVariants, false);
  assert.equal(productSlug("Skywarrior TOUR+ Blue Bag!"), "skywarrior-tour-blue-bag");
});
test("single-version products persist without inventory, including prices, and storefront flags without a sample marker", () => {
  const { product, errors } = prepareProduct(completeDraft(), []); assert.deepEqual(errors, {});
  assert.equal(product.variants.length, 1); assert.equal(product.variants[0].stock, undefined); assert.equal(product.sample, undefined);
  const saved = storage(); const result = persistProduct(state, product, undefined, saved); assert.equal(result.error, "");
  const restored = parseSnapshot(saved.saved.get(CATALOGUE_STORAGE_KEY)); assert.ok(restored);
  assert.equal(restored.products[0].price, 1200); assert.equal(restored.products[0].compareAtPrice, 1500);
  assert.equal(restored.products[0].featured, true); assert.equal(restored.products[0].popular, true);
});
test("colour-specific images survive persistence without inventory requirements", () => {
  const draft = { ...completeDraft(), hasVariants: true, stock: "999", variants: [
    { id: "blue", label: "Blue", color: "#0088FF", image, stock: "3" },
    { id: "white", label: "White", color: "#FFFFFF", image: "", stock: "0" },
  ] };
  const { product } = prepareProduct(draft, []); assert.ok(validProduct(product));
  assert.ok(product.variants.every(item=>item.stock===undefined));
  const saved = storage(); assert.equal(persistProduct(state, product, undefined, saved).error, "");
  assert.deepEqual(parseSnapshot(saved.saved.get(CATALOGUE_STORAGE_KEY)).products[0].variants, product.variants.map(variant => JSON.parse(JSON.stringify(variant))));
});
test("editing keeps identity, original metadata and option IDs, with no duplicate record", () => {
  const existing = prepareProduct(completeDraft(), []).product; existing.sourceUrl = "https://example.com/original"; existing.sample = true;
  const draft = createProductDraft(existing); draft.name = "Updated bag"; draft.price = "1300";
  const edited = prepareProduct(draft, [existing], existing).product;
  assert.equal(edited.slug, existing.slug); assert.equal(edited.addedAt, existing.addedAt); assert.equal(edited.sourceUrl, existing.sourceUrl); assert.equal(edited.sample, true); assert.equal(edited.variants[0].id, existing.variants[0].id);
  const result = persistProduct({ ...state, products: [existing] }, edited, existing.slug, storage()); assert.equal(result.state.products.length, 1); assert.equal(result.state.products[0].name, "Updated bag");
  assert.equal(prepareProduct({ ...draft, name: "Renamed product" }, [existing], existing).product.slug, existing.slug);
});
test("field validation rejects missing data, slug collisions, invalid prices, URLs and colours", () => {
  const existing = prepareProduct(completeDraft(), []).product;
  const second = prepareProduct(completeDraft(), [existing]).product;
  assert.equal(second.slug, "court-bag-2");
  assert.equal(prepareProduct(completeDraft(), [existing, second]).product.slug, "court-bag-3");
  assert.ok(persistProduct({ ...state, products: [existing] }, existing, undefined, storage()).error);
  const bad = { ...completeDraft(), name: " ", description: "", image: "http://unsafe.example/a.png", price: "-1", compare: "0", stock: "1.5" };
  const errors = prepareProduct(bad, []).errors;
  for (const key of ["name", "description", "image", "price"]) assert.ok(errors[key], key);
  assert.ok(prepareProduct({ ...completeDraft(), compare: "1200" }, []).errors.compare);
  const variant = { id: "bad", label: "", color: "blue", image: "javascript:bad", stock: "-2" };
  const variantErrors = prepareProduct({ ...completeDraft(), hasVariants: true, variants: [variant] }, []).errors;
  for (const field of ["label", "color", "image"]) assert.ok(variantErrors[`variant-bad-${field}`]);
});
test("failed storage writes do not update the catalogue or claim success", () => {
  const product = prepareProduct(completeDraft(), []).product;
  const result = persistProduct(state, product, undefined, { setItem() { throw new Error("Quota exceeded"); } });
  assert.ok(result.error); assert.equal(result.state, undefined); assert.equal(state.products.length, 0);
});
test("older product records remain valid without optional colour fields", () => {
  const product = prepareProduct(completeDraft(), []).product; delete product.hasVariants;
  assert.equal(validProduct(product), true); assert.equal(createProductDraft(product).hasVariants, false);
  assert.equal(prepareProduct({ ...completeDraft(), price: "0", compare: "" }, []).errors.price, undefined);
});

test("editing preserves plain option images, identities, and stock", () => {
  const existing = prepareProduct(completeDraft(), []).product;
  existing.hasVariants = true;
  existing.variants = [{ id: "small", label: "Small", stock: 2, image }, { id: "large", label: "Large", stock: 5 }];
  const draft = createProductDraft(existing); draft.name = "Updated options";
  const edited = prepareProduct(draft, [existing], existing).product;
  assert.ok(edited); assert.deepEqual(edited.variants, existing.variants);
  assert.equal(edited.slug, existing.slug);
});

test('pending local images validate all other fields without producing a persistable product', () => {
  const draft = {...completeDraft(), image: ''};
  const pending = prepareProduct(draft, [], undefined, true);
  assert.deepEqual(pending.errors, {}); assert.equal(pending.product, undefined);
  assert.ok(prepareProduct({...draft, name: '', price: '-1'}, [], undefined, true).errors.name);
  assert.ok(prepareProduct(draft, []).errors.image);
  assert.equal(prepareProduct({...draft, image}, []).product.image, image);
});

test('optional product information, specifications, tag and additional images are editable and removable',()=>{
  const draft={...completeDraft(),features:'Soft feel\n\nLasting grip',specifications:[['Origin','Japan'],['Length','1100 mm']],tag:'Made in Japan',images:[image+'?view=2']};
  const product=prepareProduct(draft,[]).product;assert.ok(product);assert.equal(product.tag,'Made in Japan');assert.deepEqual(product.information,{version:1,features:['Soft feel','Lasting grip'],specifications:draft.specifications});assert.deepEqual(product.images,draft.images);
  const edit=createProductDraft(product);assert.equal(edit.features,'Soft feel\nLasting grip');assert.deepEqual(edit.specifications,draft.specifications);
  const cleared=prepareProduct({...edit,features:'',specifications:[],tag:'',images:[]},[product],product).product;
  assert.deepEqual(cleared.information,{version:1,features:[],specifications:[]});assert.equal(cleared.tag,'');assert.deepEqual(cleared.images,[]);
});
test('optional product content is validated before any pending image upload',()=>{
  const draft={...completeDraft(),image:'',images:[''],features:'a'.repeat(301),tag:'t'.repeat(41),specifications:[['Origin','Japan'],['origin','China']]};
  const result=prepareProduct(draft,[],undefined,true,true);assert.ok(result.errors.features);assert.ok(result.errors.tag);assert.ok(result.errors.specifications);assert.equal(result.product,undefined);
  assert.ok(prepareProduct({...completeDraft(),images:['blob:http://localhost/local']},[]).errors.images);
  assert.ok(prepareProduct({...completeDraft(),specifications:[['Origin','']]},[]).errors.specifications);
});
test('legacy product facts populate the editor without inventing facts for new products',async()=>{
  const {products}=await import('/tmp/aerovate-local-tests/data/products.js');
  const tec=products.find(product=>product.slug==='tec-overgrip-10-pcs');const draft=createProductDraft(tec);
  assert.match(draft.description,/synthetic overgrips/i);assert.ok(draft.specifications.some(([name,value])=>name==='Pack'&&value==='10 pieces'));assert.ok(draft.specifications.some(([name,value])=>name==='Manufacturer'&&value==='Aerovate'));
  const empty=createProductDraft();assert.equal(empty.features,'');assert.deepEqual(empty.specifications,[]);
});

test('every existing product can be edited with its preserved published facts',async()=>{
  const {products}=await import('/tmp/aerovate-local-tests/data/products.js');
  for(const product of products){const result=prepareProduct(createProductDraft(product),products,product);assert.deepEqual(result.errors,{},product.slug);assert.ok(result.product,product.slug);assert.equal(result.product.slug,product.slug);assert.deepEqual(result.product.variants,product.variants);}
});

test('colour images are optional and can be removed without restoring the old image',()=>{
  const draft={...completeDraft(),hasVariants:true,variants:[{id:'red',label:'Red',color:'#ff0000',stock:'3',image},{id:'blue',label:'Blue',color:'#0000ff',stock:'4',image:''}]};
  const original=prepareProduct(draft,[]).product;assert.ok(original);assert.equal(original.variants[1].image,undefined);
  const edited=createProductDraft(original);edited.variants[0].image='';
  const saved=prepareProduct(edited,[original],original).product;assert.ok(saved);assert.equal(saved.variants[0].image,undefined);assert.equal(saved.variants[1].image,undefined);assert.equal(saved.image,image);
});
