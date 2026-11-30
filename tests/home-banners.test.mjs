import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {initialHomeBanners,validateHomeBannerDraft,cleanHomeBanner,readBannerManager,homeBanners,activeHomeBanners,changeHomeBanners}=require('/tmp/aerovate-firebase-tests/lib/home-banners.js');
const {readCommerce,shopperState,adminChange}=require('/tmp/aerovate-firebase-tests/lib/cloud-commerce.js');
const {heroSlides}=require('/tmp/aerovate-firebase-tests/data/hero-slides.js');
const destinations=['/products','/categories/feather-shuttlecocks','/categories/nylon-shuttlecocks','/categories/overgrips','/categories/replacement-grips','/products/ar-no-3-feather-shuttlecocks','/products/ar-no-9-feather-shuttlecocks'];
const base=()=>initialHomeBanners();
test('all four starter hero slides, their mobile artwork and both promotional banners are preserved',()=>{
 assert.ok(base().slice(0,4).every((banner,i)=>banner.mobileImage===heroSlides[i].mobileImage&&banner.mobileImage));
 const banners=base();assert.equal(banners.length,6);
 for(let i=0;i<4;i++){assert.equal(banners[i].heading,heroSlides[i].headline);assert.equal(banners[i].image,heroSlides[i].image);assert.equal(banners[i].destination,heroSlides[i].href);}
 assert.equal(banners[4].heading,'Feather shuttles for every level.');assert.equal(banners[5].heading,'NEXT-GEN\nSYNTHETIC OVERGRIP');
 for(const banner of banners)assert.deepEqual(cleanHomeBanner(banner),banner);
});
test('migration preserves the current editable banner image, text and destination without requiring a write',()=>{
 const legacy={heading:'Saved title',description:'Saved copy',cta:'View collection',destination:'/categories/feather-shuttlecocks',image:'https://ik.imagekit.io/h7hysjvds/existing.jpg'};
 const data=readCommerce({version:1,products:[],banner:legacy});
 assert.equal(data.bannerManager,undefined);assert.equal(homeBanners(data)[4].image,legacy.image);assert.equal(homeBanners(data)[4].heading,legacy.heading);
});
test('add, edit and reordering support each existing style and preserve unrelated banners',()=>{
 let banners=base();
 for(const style of ['hero','split','overgrip']){
 const banner={...banners[0],id:`new-${style}`,style,placement:style==='hero'?'hero':'after-featured',name:`New ${style}`,order:8};
 banners=changeHomeBanners(banners,{action:'save',banner},destinations,'created');
 assert.equal(banners.at(-1).revision,'created');
 banners=changeHomeBanners(banners,{action:'save',originalId:banner.id,revision:'created',banner:{...banner,heading:'Updated\nheading',order:0}},destinations,'edited');
 assert.equal(banners.find(b=>b.id===banner.id).heading,'Updated\nheading');
 }
 assert.deepEqual(banners.slice(0,6),base());
 assert.deepEqual(activeHomeBanners(banners,'hero').map(b=>b.order),[0,0,1,2,3]);
});
test('hide, archive, restore and confirmed deletion affect only the requested banner',()=>{
 let banners=base();const id=banners[0].id;
 banners=changeHomeBanners(banners,{action:'status',id,revision:'initial',status:'hidden'},destinations,'hidden');assert.equal(activeHomeBanners(banners,'hero').length,3);
 banners=changeHomeBanners(banners,{action:'status',id,revision:'hidden',status:'archived'},destinations,'archived');
 banners=changeHomeBanners(banners,{action:'status',id,revision:'archived',status:'active'},destinations,'restored');assert.equal(activeHomeBanners(banners,'hero').length,4);
 assert.throws(()=>changeHomeBanners(banners,{action:'delete',id,revision:'restored'},destinations,'deleted'));
 banners=changeHomeBanners(banners,{action:'delete',id,revision:'restored',confirmed:true},destinations,'deleted');assert.equal(banners.length,5);assert.deepEqual(banners,base().slice(1));
});
test('all-hidden and empty persisted banner lists do not resurrect default banners',()=>{
 const items=base().map(b=>({...b,status:'hidden'}));const data=readCommerce({version:1,products:[],bannerManager:{version:1,items}});
 assert.equal(shopperState(data,'a'.repeat(32)).homeBanners.length,0);assert.equal(shopperState(data,'a'.repeat(32),true).homeBanners.length,6);
 assert.deepEqual(homeBanners(readCommerce({version:1,products:[],bannerManager:{version:1,items:null}})),[]);
});
test('revisions prevent stale saves, status changes and deletion',()=>{
 const banner=base()[0];for(const command of [{action:'save',originalId:banner.id,banner,revision:'stale'},{action:'status',id:banner.id,status:'hidden',revision:'stale'},{action:'delete',id:banner.id,confirmed:true,revision:'stale'}])assert.throws(()=>changeHomeBanners(base(),command,destinations,'next'),{status:409});
});
test('invalid placement, unsafe images or links, duplicate IDs, limits and unknown destinations are rejected',()=>{
 for(const patch of [{style:'invented'},{placement:'after-featured'},{destination:'https://example.com'},{image:'javascript:alert(1)'},{image:'https://example.com/image.jpg'},{heading:''},{order:-1},{order:1.5},{imageAlt:''}])assert.throws(()=>cleanHomeBanner({...base()[0],...patch}));
 assert.throws(()=>readBannerManager({version:1,items:[base()[0],base()[0]]}));assert.throws(()=>readBannerManager({version:2,items:[]}));
 assert.throws(()=>changeHomeBanners(base(),{action:'save',banner:{...base()[0],id:'new-banner',destination:'/categories/missing'}},destinations,'next'));
});
test('unrelated commerce changes retain the banner manager and public responses exclude unpublished content',()=>{
 const items=base().map((b,i)=>({...b,status:i===0?'hidden':i===1?'archived':'active'}));
 const data=readCommerce({version:1,products:[],bannerManager:{version:1,items}});
 const updated=adminChange(data,{action:'banner',banner:{heading:'Legacy',description:'Legacy copy',cta:'Shop',destination:'/products'}});
 assert.deepEqual(updated.bannerManager,data.bannerManager);assert.equal(shopperState(updated,'a'.repeat(32)).homeBanners.length,4);
});

test('an unpublished banner cannot be restored with a destination that no longer exists',()=>{
 const banner={...base()[0],status:'hidden',destination:'/categories/removed'};
 assert.throws(()=>changeHomeBanners([banner],{action:'status',id:banner.id,status:'active',revision:banner.revision},destinations,'visible'));
 assert.equal(changeHomeBanners([banner],{action:'status',id:banner.id,status:'archived',revision:banner.revision},destinations,'archived')[0].status,'archived');
});

test('pending images allow content validation but are never accepted as saved banner URLs',()=>{
  const draft={...base()[0],image:'blob:http://localhost:3000/local-preview'};
  assert.doesNotThrow(()=>validateHomeBannerDraft(draft,true));
  assert.throws(()=>validateHomeBannerDraft({...draft,name:''},true));
  assert.throws(()=>cleanHomeBanner(draft));
});

test('hero mobile artwork survives save, database read, publication and unrelated edits',()=>{
 const mobileImage='https://ik.imagekit.io/h7hysjvds/mobile-hero.webp';
 const banner={...base()[0],mobileImage};
 const saved=changeHomeBanners(base(),{action:'save',banner,originalId:banner.id,revision:banner.revision},destinations,'mobile-saved');
 const data=readCommerce({version:1,products:[],bannerManager:{version:1,items:saved}});
 assert.equal(data.bannerManager.items[0].mobileImage,mobileImage);
 const publicBanner=shopperState(data,'a'.repeat(32)).homeBanners.find(b=>b.id===banner.id);
 assert.equal(publicBanner.mobileImage,mobileImage);
 assert.equal(publicBanner.image,banner.image);
 const updated=adminChange(data,{action:'banner',banner:{heading:'Legacy',description:'Copy',cta:'Shop',destination:'/products'}});
 assert.equal(updated.bannerManager.items[0].mobileImage,mobileImage);
});

test('legacy heroes and removed mobile images retain their desktop fallback',()=>{
 const banner=base()[0];delete banner.mobileImage;
 assert.equal(cleanHomeBanner(banner).mobileImage,undefined);
 const saved=changeHomeBanners([{...banner,mobileImage:'https://ik.imagekit.io/h7hysjvds/mobile.webp'}],{action:'save',banner:{...banner,mobileImage:''},originalId:banner.id,revision:banner.revision},destinations,'removed');
 assert.equal(saved[0].mobileImage,undefined);
 assert.equal(saved[0].image,banner.image);
 assert.equal(readBannerManager({version:1,items:saved}).items[0].image,banner.image);
});

test('mobile artwork follows the same image restrictions and deferred upload validation as desktop artwork',()=>{
 for(const mobileImage of ['javascript:alert(1)','https://example.com/mobile.jpg','http://ik.imagekit.io/h7hysjvds/mobile.jpg',null,42,'x'.repeat(2001)])assert.throws(()=>cleanHomeBanner({...base()[0],mobileImage}));
 const pending={...base()[0],mobileImage:'blob:http://localhost:3000/mobile-preview'};
 assert.doesNotThrow(()=>validateHomeBannerDraft(pending,false,true));
 assert.throws(()=>validateHomeBannerDraft({...pending,heading:''},false,true));
 assert.throws(()=>cleanHomeBanner(pending));
 const both={...pending,image:'blob:http://localhost:3000/desktop-preview'};
 assert.doesNotThrow(()=>validateHomeBannerDraft(both,true,true));
 assert.throws(()=>validateHomeBannerDraft(both,true,false));
});
