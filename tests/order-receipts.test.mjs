import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const require=createRequire(import.meta.url),ts=require('typescript');
const {PDFDocument}=require('pdf-lib');
const {receiptHtml}=require('/tmp/aerovate-receipt-tests/lib/order-receipt.js');
const {receiptPdf}=require('/tmp/aerovate-receipt-tests/lib/order-receipt-pdf.js');
const font=readFileSync('public/fonts/receipt-geist.ttf');
const sample={id:'SW000001',customer:'Preview Customer',customerAccount:{email:'customer@example.com'},createdAt:'2026-11-20T10:00:00Z',status:'Processing',checkoutDetails:{firstName:'Preview',lastName:'Customer',phone:'+919876543210',address:'Example street',city:'Delhi',region:'Delhi',postalCode:'110001',country:'India'},subtotal:358,discount:20,total:387,deliveryFee:49,lines:[{name:'Tour+ Grips',variant:'Black',quantity:2,unitPrice:179}],payment:{status:'captured',razorpayPaymentId:'pay_Preview123'}};
test('receipt uses saved quantities, discounts, delivery and payment details and escapes HTML',()=>{
 const html=receiptHtml({...sample,customer:'<img src=x onerror=alert(1)>',lines:[{...sample.lines[0],name:'<script>alert(1)</script>'}]},'nonce');
 assert.match(html,/&lt;script&gt;/);assert.match(html,/&lt;img/);assert.doesNotMatch(html,/<script>alert|<img src=x/);for(const value of ['₹358.00','₹20.00','₹49.00','₹387.00'])assert.ok(html.includes(value));assert.doesNotMatch(html,/pay_Preview123|Payment ID:|Payment details|Payment method:|Payment date:/);assert.match(html,/Share PDF/);assert.match(html,/Download PDF/);assert.match(html,/@media print/);
});
test('unpaid order receipts never say the full order amount was paid',()=>{
 const html=receiptHtml({...sample,payment:{status:'pending'}},'nonce');assert.match(html,/<dt>Amount paid<\/dt><dd>₹0.00/);assert.match(html,/Pending/);
});
test('PDF generator creates real branded pages and paginates long orders',async()=>{
 const bytes=await receiptPdf(sample,font);assert.equal(Buffer.from(bytes).subarray(0,4).toString(),'%PDF');const doc=await PDFDocument.load(bytes);assert.equal(doc.getPageCount(),1);assert.match(doc.getTitle(),/SW000001/);
 const many=await receiptPdf({...sample,lines:Array.from({length:80},(_,i)=>({...sample.lines[0],name:`Product ${i+1} with a longer descriptive name`}))},font);assert.ok((await PDFDocument.load(many)).getPageCount()>2);
});
test('print action invokes browser printing and unsupported file sharing downloads the PDF',async()=>{
 const html=receiptHtml(sample,'nonce'),script=html.match(/<script nonce="nonce">([\s\S]*?)<\/script>/)[1];const handlers={},status={textContent:''};let printed=0,downloads=0;
 const download={href:'https://store.example/api/admin/order-receipt?order=SW000001&format=pdf',click:()=>downloads++};
 const buttons={share:{addEventListener:(_,cb)=>handlers.share=cb},print:{addEventListener:(_,cb)=>handlers.print=cb},status};
 runInNewContext(script,{document:{getElementById:id=>buttons[id],querySelector:()=>download},window:{print:()=>printed++},navigator:{},fetch:async()=>({ok:true,blob:async()=>({type:'application/pdf'})}),File:class{},URL,location:{href:'https://store.example/api/admin/order-receipt?order=SW000001'}});
 handlers.print();assert.equal(printed,1);await handlers.share();assert.equal(downloads,1);assert.match(status.textContent,/PDF downloaded/);
});
test('receipt endpoint rejects unauthenticated requests before reading any orders or files',async()=>{
 const code=ts.transpileModule(readFileSync('src/app/api/admin/order-receipt/route.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText;let reads=0;
 const sandbox={exports:{},require:key=>key==='@/lib/store-api'?{requireAdmin:()=>{throw new Error();},storeFailure:()=>({status:401})}:key==='@/lib/firebase-workspace'?{getWorkspace:()=>reads++}:key==='node:fs/promises'?{readFile:()=>reads++}:key==='node:path'?{}:{}};
 runInNewContext(code,sandbox);assert.equal((await sandbox.exports.GET({})).status,401);assert.equal(reads,0);
});

test('receipt PDF bytes are stable across repeated generation for safe email retries',async()=>{
 const logo=readFileSync('public/brand/aerovate-badge.png');const a=await receiptPdf(sample,font,logo),b=await receiptPdf(sample,font,logo);assert.deepEqual(a,b);
});

test('customer confirmation attaches the same complete receipt PDF without an admin link',async()=>{
 const {customerReceiptEmail}=require('/tmp/aerovate-receipt-tests/lib/customer-receipt-email.js');
 const pdf=await receiptPdf(sample,font),message=customerReceiptEmail({...sample,checkoutDetails:{...sample.checkoutDetails,firstName:'<Player>'}},pdf);
 assert.match(message.subject,/SW000001/);assert.match(message.html,/&lt;Player&gt;/);assert.match(message.html,/#a6ce39/);assert.doesNotMatch(message.html,/\/admin|Payment ID|pay_Preview123/);
 assert.equal(message.attachments[0].filename,'Receipt-SW000001.pdf');assert.equal(message.attachments[0].contentType,'application/pdf');assert.deepEqual(Buffer.from(message.attachments[0].content,'base64'),Buffer.from(pdf));
});
