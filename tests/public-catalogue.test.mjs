import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
const require=createRequire(import.meta.url),ts=require('typescript');
const {readCommerce}=require('/tmp/aerovate-firebase-tests/lib/cloud-commerce.js');
const {homeBanners}=require('/tmp/aerovate-firebase-tests/lib/home-banners.js');
const {CatalogueError}=require('/tmp/aerovate-firebase-tests/lib/cloud-catalogue.js');
function catalogue(reply){
 const calls=[],tags=[],invalidations=[],lifetimes=[];
 const modules={'server-only':{},'next/cache':{cacheTag:tag=>tags.push(tag),cacheLife:value=>lifetimes.push(value),revalidateTag:(...args)=>invalidations.push(args)},'./firebase-admin':{databaseRequest:async(_init,field)=>{calls.push(field);return reply(field);}},'./cloud-commerce':{readCommerce},'./cloud-catalogue':{CatalogueError},'./home-banners':{homeBanners}};
 const sandbox={exports:{},require:key=>modules[key]};
 runInNewContext(ts.transpileModule(readFileSync('src/lib/public-catalogue.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,sandbox);
 return {...sandbox.exports,calls,tags,invalidations,lifetimes};
}
test('public cache reads only merchandising fields and excludes private workspace data',async()=>{
 const api=catalogue(field=>({ok:true,json:async()=>field==='categoriesInitialized'?true:field==='categories'?[]:null}));
 const data=await api.getPublicCatalogue();
 assert.deepEqual(api.calls,['products','categories','categoriesInitialized','banner','bannerManager']);
 assert.deepEqual(Object.keys(data).sort(),['categories','homeBanners','products']);
 assert.equal(data.products.length,0);
 assert.equal(data.categories.length,0);
 assert.ok(data.homeBanners.every(banner=>banner.status==='active'));
 assert.deepEqual(api.tags,['public-catalogue']);
 assert.equal(api.lifetimes[0].expire,300);
 api.invalidatePublicCatalogue();
 assert.equal(api.invalidations[0][0],'public-catalogue');
 assert.equal(api.invalidations[0][1].expire,0);
});
test('failed public reads reject instead of caching an empty catalogue',async()=>{
 const api=catalogue(()=>({ok:false}));
 await assert.rejects(api.getPublicCatalogue(),/temporarily unavailable/);
});
test('unpublished products never enter the returned public catalogue',async()=>{
 const {products}=require('/tmp/aerovate-firebase-tests/data/products.js');
 const published={...products[0],status:'active'},hidden={...products[0],slug:'hidden-audit-product',status:'archived'};
 const api=catalogue(field=>({ok:true,json:async()=>field==='products'?[published,hidden]:null}));
 const data=await api.getPublicCatalogue();
 assert.equal(data.products.length,1);
 assert.equal(data.products[0].slug,published.slug);
});
