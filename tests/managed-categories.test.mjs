import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {readCategories,saveCategory}=require('/tmp/aerovate-firebase-tests/lib/managed-categories.js');
const {readCommerce,adminChange}=require('/tmp/aerovate-firebase-tests/lib/cloud-commerce.js');
const {prepareProduct,createProductDraft}=require('/tmp/aerovate-firebase-tests/lib/product-editor.js');
test('legacy workspace gets all four starter categories',()=>{
 assert.deepEqual(readCategories(undefined).map(c=>c.id),['feather-shuttlecocks','nylon-shuttlecocks','overgrips','replacement-grips']);
 assert.equal(readCommerce({version:1,products:[]}).categories.length,4);
});
test('category creation generates stable slugs and rejects duplicate names and slugs',()=>{
 const all=readCategories(undefined);const next=saveCategory(all,{name:'Court Shoes'});
 assert.deepEqual(next.at(-1),{id:'court-shoes',name:'Court Shoes'});
 for(const name of [' court SHOES ','Court---Shoes'])assert.throws(()=>saveCategory(next,{name}),{status:409});
 for(const name of ['','All','🎾'])assert.throws(()=>saveCategory(all,{name}));
 assert.equal(all.length,4);
});
test('renaming preserves category identity and rejects stale IDs or collisions',()=>{
 const all=saveCategory(readCategories(undefined),{name:'Court Shoes'});
 const renamed=saveCategory(all,{originalId:'court-shoes',name:'Footwear',id:'untrusted-new-id'});
 assert.equal(renamed.at(-1).id,'court-shoes');assert.equal(renamed.at(-1).name,'Footwear');
 assert.throws(()=>saveCategory(all,{originalId:'missing',name:'Footwear'}),{status:404});
 assert.throws(()=>saveCategory(all,{originalId:'court-shoes',name:'Overgrips'}),{status:409});
 assert.deepEqual(readCategories(JSON.parse(JSON.stringify(renamed))),renamed);
});
test('workspace changes preserve managed category records and product associations',()=>{
 const categories=saveCategory(readCategories(undefined),{originalId:'feather-shuttlecocks',name:'Feather shuttles'});
 const data=readCommerce({version:1,products:[],categories});
 const changed=adminChange(data,{action:'banner',banner:{heading:'Court gear',description:'Equipment',cta:'Shop',destination:'/products'}});
 assert.deepEqual(changed.categories,categories);
 assert.throws(()=>readCategories([{id:'feather-shuttlecocks',name:'Same'},{id:'replacement-grips',name:'Same'}]));
});
test('product editor retains custom category association without inventory requirements',()=>{
 const draft={...createProductDraft(),name:'Shoe',description:'Court shoe',category:'court-shoes',image:'https://ik.imagekit.io/h7hysjvds/shoe.jpg',price:'100',stock:'5'};
 const result=prepareProduct(draft,[]);
 assert.deepEqual(result.errors,{});assert.equal(result.product.category,'court-shoes');assert.equal(result.product.variants[0].stock,undefined);
});

test('category images and descriptions persist, legacy artwork is retained and unsafe references fail',()=>{
 const defaults=readCategories(undefined);assert.ok(defaults[0].image);assert.ok(defaults[0].description);
 const image='https://ik.imagekit.io/h7hysjvds/category-test.jpg';
 const updated=saveCategory(defaults,{originalId:'feather-shuttlecocks',name:'Feather shuttlecocks',description:' Your next match. ',image});
 const restored=readCategories(JSON.parse(JSON.stringify(updated)));
 assert.equal(restored[0].image,image);assert.equal(restored[0].description,'Your next match.');
 assert.throws(()=>saveCategory(defaults,{name:'New',image:'javascript:alert(1)'}));
 assert.throws(()=>saveCategory(defaults,{name:'New',description:'x'.repeat(241)}));
 assert.equal(readCategories([{id:'replacement-grips',name:'Base grips'}])[0].image,defaults.find(c=>c.id==='replacement-grips').image);
});

test('category deletion requires confirmation, blocks active and archived products, and does not resurrect defaults',()=>{
 const {deleteCategory}=require('/tmp/aerovate-firebase-tests/lib/managed-categories.js');
 const all=readCategories(undefined);
 assert.throws(()=>deleteCategory(all,[],'replacement-grips',false));
 for(const status of ['active','archived'])assert.throws(()=>deleteCategory(all,[{category:'replacement-grips',status}],'replacement-grips',true),{status:409});
 const kept=deleteCategory(all,[],'replacement-grips',true);
 assert.equal(readCategories(kept).some(c=>c.id==='replacement-grips'),false);
 assert.equal(readCategories([]).length,0);
 assert.equal(readCommerce({version:1,products:null,categories:null,categoriesInitialized:true}).categories.length,0);
 assert.equal(readCommerce({version:1,products:null,categories:null,categoriesInitialized:true}).products.length,0);
});

test('product deletion requires confirmation and preserves other products',()=>{
 const {changeCatalogue}=require('/tmp/aerovate-firebase-tests/lib/cloud-catalogue.js');
 const products=[{slug:'test-product'},{slug:'keep-product'}];
 assert.throws(()=>changeCatalogue(products,{action:'delete',slug:'test-product'}));
 assert.deepEqual(changeCatalogue(products,{action:'delete',slug:'test-product',confirmed:true}),[{slug:'keep-product'}]);
 assert.equal(products.length,2);
 assert.throws(()=>changeCatalogue(products,{action:'delete',slug:'missing',confirmed:true}),{status:404});
});
