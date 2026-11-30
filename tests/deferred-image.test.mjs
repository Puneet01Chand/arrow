import test from 'node:test';
import assert from 'node:assert/strict';
import {DeferredImage, DeferredGallery, uploadAdminImage} from '/tmp/aerovate-image-tests/deferred-image.js';
const file = (name='test.png',type='image/png') => new File(['image'],name,{type});
const url='https://ik.imagekit.io/h7hysjvds/test.png';
test('selection and cancellation only create/revoke a local preview',()=>{
  const draft=new DeferredImage();draft.select(file());assert.match(draft.preview,/^blob:/);assert.equal(draft.uploadedUrl,'');
  draft.clear();assert.equal(draft.file,null);assert.equal(draft.preview,'');
});
test('replacement revokes the previous preview; invalid files preserve the previous selection',()=>{
  const draft=new DeferredImage();draft.select(file());const first=draft.preview;
  assert.throws(()=>draft.select(file('bad.gif','image/gif')));assert.equal(draft.preview,first);
  draft.select(file('next.png'));assert.notEqual(draft.preview,first);assert.equal(draft.file.name,'next.png');draft.clear();
});
test('unchanged saved images never upload',async()=>{
  const draft=new DeferredImage();assert.equal(await draft.resolve(url,()=>{throw Error('unexpected upload');}),url);
});
test('an upload failure keeps the selected file and allows retry',async()=>{
  const draft=new DeferredImage();draft.select(file());const preview=draft.preview;
  await assert.rejects(draft.resolve('',async()=>{throw Error('offline');}),/offline/);
  assert.equal(draft.preview,preview);assert.equal(draft.file.name,'test.png');assert.equal(draft.uploadedUrl,'');
  assert.equal(await draft.resolve('',async()=>url),url);draft.clear();
});
test('database failure followed by Save reuses the uploaded URL; replacement uploads anew',async()=>{
  const draft=new DeferredImage();let count=0;const upload=async()=>{count++;return url;};draft.select(file());
  const first=await draft.resolve('',upload);assert.equal(first,url);
  // Record save rejected. The controller is deliberately retained by the form.
  assert.equal(await draft.resolve('',upload),url);assert.equal(count,1);
  draft.select(file('replacement.png'));await draft.resolve('',upload);assert.equal(count,2);draft.clear();
});
test('transport uses the protected endpoint, real progress, and validates returned account URL',async()=>{
  const old=globalThis.XMLHttpRequest;const instances=[];let xhr;
  globalThis.XMLHttpRequest=class {upload={};constructor(){instances.push(this);}open(method,path){assert.equal(method,'POST');assert.equal(path,'/api/admin/uploads');}send(body){assert.equal(body.get('kind'),'banner');assert.equal(body.get('file').name,'test.png');}};
  try{const progress=[];const request=uploadAdminImage(file(),'banner',n=>progress.push(n));xhr=instances.at(-1);xhr.upload.onprogress({lengthComputable:true,loaded:5,total:10});assert.deepEqual(progress,[50]);xhr.status=200;xhr.responseText=JSON.stringify({url});xhr.onload();assert.equal(await request,url);
    const bad=uploadAdminImage(file(),'banner',()=>{});xhr=instances.at(-1);xhr.status=200;xhr.responseText='{"url":"https://other.example/image.png"}';xhr.onload();await assert.rejects(bad,/could not be uploaded/);
  }finally{globalThis.XMLHttpRequest=old;}
});

test('multiple pending images retain successful uploads when a later image fails',async()=>{
  const gallery=new DeferredGallery([]);gallery.add();gallery.add();gallery.rows.forEach(row=>row.selection.select(file()));
  let count=0;let fail=true;
  async function saveImages(){const urls=[];for(const [index,row] of gallery.rows.entries())urls.push(await row.selection.resolve(row.image,async()=>{count++;if(index===1&&fail)throw Error('second image failed');return url+'?image='+index;}));return urls;}
  await assert.rejects(saveImages(),/second image failed/);assert.equal(count,2);assert.ok(gallery.rows[0].selection.uploadedUrl);assert.ok(gallery.rows[1].selection.file);
  fail=false;assert.deepEqual(await saveImages(),[url+'?image=0',url+'?image=1']);assert.equal(count,3);gallery.clear();
});
test('gallery ordering, removal and limit do not upload files',()=>{
  const gallery=new DeferredGallery([url,url+'?2']);const first=gallery.rows[0];gallery.move(0,1);assert.equal(gallery.rows[1],first);
  gallery.add();const row=gallery.rows[2];row.selection.select(file());gallery.remove(row.id);assert.equal(row.selection.preview,'');
  for(let i=0;i<10;i++)gallery.add();assert.equal(gallery.rows.length,7);gallery.clear();
});
