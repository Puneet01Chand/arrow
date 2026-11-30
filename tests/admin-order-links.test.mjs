import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {renderComponent,nodes,textOf,settle} from './helpers/render-hooks.mjs';
const require=createRequire(import.meta.url),ts=require('typescript');
const links=require('/tmp/aerovate-admin-tests/lib/admin-order-link.js');
const analytics=require('/tmp/aerovate-admin-tests/lib/dashboard-analytics.js');
const order=id=>({id,customer:'Test customer',createdAt:'2026-11-20T09:00:00Z',status:'Processing',lines:[],subtotal:100,discount:0,total:100});
const baseModules={
 '@/lib/order-email-status':{orderEmailFailure:code=>`Email failed: ${code}`},
 '@/lib/order-fulfilment':{canFulfil:o=>o.payment?.status==='captured',fulfilmentLabel:o=>o.status==='Delivered'?'Fulfilled':'Unfulfilled'},'@/lib/product-editor':{productVariantImage:()=>''},'@/components/shared/asset-image':{AssetImage:'AssetImage'},'@/lib/phone-country':{displayPhone:v=>v}, '@/lib/admin-order-link':links,'@/lib/dashboard-analytics':analytics,'./dashboard-revenue':{DashboardRevenue:'DashboardRevenue'},'@/lib/order-payment':{paidRevenue:()=>0,paymentLabel:()=> 'Unpaid'},'@/lib/utils':{formatPrice:value=>`₹${value}`},
 './use-deferred-image':{SaveFeedback:'SaveFeedback'},'./admin-toast':{useAdminToast:()=>()=>{}},'@/data/local-seed':{orderStatuses:['Processing','Shipped']},'./admin-dialog':{AdminDialog:'Modal'},'./admin-heading':{AdminHeading:'Heading'},'./order-details-dialog':{OrderDetailsDialog:'OrderDetailsDialog'},
};
test('dashboard opens order details locally and closes without navigating to Orders',async()=>{
 const ui=renderComponent('src/components/admin/dashboard.tsx','Dashboard',{}, {modules:{...baseModules,'next/link':{default:'Link'},'@/components/local/local-store':{useLocalStore:()=>({ready:true,state:{products:[],orders:[order('SW000001'),order('SW000002')]}})}}});
 const dialog=()=>nodes(ui.tree,node=>node.type==='OrderDetailsDialog')[0];
 const direct=nodes(ui.tree,node=>node.type==='button'&&textOf(node).trim()==='View order');assert.equal(direct.length,2);
 assert.equal(nodes(ui.tree,node=>node.type==='Link'&&textOf(node).trim()==='View order').length,0);
 assert.equal(dialog().props.orderId,null);direct[0].props.onClick();await settle();assert.equal(dialog().props.orderId,'SW000001');
 dialog().props.onClose();await settle();assert.equal(dialog().props.orderId,null);
 direct[1].props.onClick();await settle();assert.equal(dialog().props.orderId,'SW000002');ui.unmount();
});
test('requested order opens after data loads, can close and responds to another link',async()=>{
 let ready=false,list=[],query='SW000001';
 const ui=renderComponent('src/components/admin/orders-manager.tsx','OrdersManager',{}, {modules:{...baseModules,'next/navigation':{useSearchParams:()=>new URLSearchParams({order:query})},'@/components/local/local-store':{useLocalStore:()=>({ready,state:{orders:list,products:[]}})}}});
 const modal=()=>nodes(ui.tree,node=>node.type==='OrderDetailsDialog')[0];
 assert.equal(modal().props.orderId,'SW000001');assert.match(textOf(ui.tree),/Loading order details/);
 ready=true;list=[order('SW000001'),order('SW000002')];ui.update({});assert.equal(modal().props.orderId,'SW000001');
 modal().props.onClose();await settle();assert.equal(modal().props.orderId,null);
 query='SW000002';ui.update({});assert.equal(modal().props.orderId,'SW000002');
 query='SW999999';ui.update({});assert.equal(modal().props.orderId,'SW999999');assert.match(textOf(ui.tree),/SW999999 could not be found/);ui.unmount();
});
test('proxy preserves only a validated order reference on sign-in redirects',()=>{
 const source=ts.transpileModule(readFileSync('src/proxy.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 const sandbox={exports:{},URL,require:key=>key==='next/server'?{NextResponse:{redirect:url=>({location:url.href}),next:()=>({headers:new Headers()})}}:key==='@/lib/admin-session'?{ADMIN_COOKIE:'admin',validAdminSession:()=>false}:links};
 runInNewContext(source,sandbox);
 for(const [value,expected] of [['SW000001','SW000001'],['https://evil.example',null],['//evil.example',null]]){
  const url=new URL('https://store.example/admin/orders');url.searchParams.set('order',value);
  const result=sandbox.exports.proxy({url:url.href,nextUrl:url,cookies:{get:()=>undefined}});const target=new URL(result.location);assert.equal(target.pathname,'/admin/login');assert.equal(target.searchParams.get('order'),expected);assert.equal(target.origin,'https://store.example');
 }
});
test('successful sign-in returns to the specific order without allowing external redirects',async()=>{
 for(const [value,expected] of [['SW000001','/admin/orders?order=SW000001'],['//evil.example','/admin'],['https://evil.example','/admin']]){
  const redirects=[];
  const ui=renderComponent('src/components/admin/login-form.tsx','AdminLoginForm',{}, {modules:{'@/lib/admin-order-link':links,'@/lib/dashboard-analytics':analytics,'./dashboard-revenue':{DashboardRevenue:'DashboardRevenue'},'next/navigation':{useSearchParams:()=>new URLSearchParams({order:value}),useRouter:()=>({replace:target=>redirects.push(target),refresh:()=>{}})}},globals:{FormData:class{constructor(data){this.data=data;}get(key){return this.data[key];}},fetch:async()=>({ok:true,json:async()=>({ok:true})})}});
  await ui.tree.props.onSubmit({preventDefault(){},currentTarget:{email:'test@example.com',password:'test-password'}});await settle();assert.deepEqual(redirects,[expected]);ui.unmount();
 }
});

test('legacy order references remain linkable while unsafe values are rejected',()=>{
 assert.equal(links.adminOrderPath('SW-aabbccdd-checkout-123'),'/admin/orders?order=SW-aabbccdd-checkout-123');
 for(const value of ['//evil.example','https://evil.example','SW000001&next=https://evil.example','../orders', 'x'.repeat(101)])assert.equal(links.adminOrderId(value),null);
});

test('shared order dialog displays details and supports status updates from either page',async()=>{
 let list=[];const updates=[],messages=[],closed=[];
 const ui=renderComponent('src/components/admin/order-details-dialog.tsx','OrderDetailsDialog',{orderId:'SW000001',onClose:()=>closed.push(true),onStatusSaved:value=>messages.push(value)},{modules:{...baseModules,'@/components/local/local-store':{useLocalStore:()=>({state:{orders:list,products:[]},setOrderStatus:async(id,status)=>{updates.push({id,status});return {error:''};}})}}});
 const modal=()=>nodes(ui.tree,node=>node.type==='Modal')[0];assert.equal(modal().props.open,false);
 list=[{...order('SW000001'),customerAccount:{uid:'test-user',email:'test@example.com'},checkoutDetails:{firstName:'Test',lastName:'Customer',phone:'+919876543210',address:'Test street',city:'Delhi',region:'Delhi',postalCode:'110001',country:'India'},payment:{status:'captured',cartFinalized:true},lines:[{name:'Tour grips',variant:'Black',quantity:2,unitPrice:50}]}];
 ui.update({});assert.equal(modal().props.open,true);assert.match(textOf(ui.tree),/Tour grips/);assert.match(textOf(ui.tree),/Test street/);assert.equal(modal().props.title,'Saved order SW000001');
 await nodes(ui.tree,node=>node.type==='button'&&textOf(node).trim()==='Mark as fulfilled')[0].props.onClick();await settle();assert.deepEqual(updates,[{id:'SW000001',status:'Delivered'}]);assert.equal(messages[0],'SW000001 fulfilled.');assert.equal(nodes(ui.tree,node=>node.type==='select').length,0);
 modal().props.onClose();assert.equal(closed.length,1);ui.unmount();
});

test('order details offer a private receipt and direct fulfilment without tracking controls',()=>{
 const paid={...order('SW000001'),payment:{status:'captured',cartFinalized:true}};
 for(const status of ['Processing','Delivered']){
  const ui=renderComponent('src/components/admin/order-details-dialog.tsx','OrderDetailsDialog',{orderId:paid.id,onClose:()=>{}},{modules:{...baseModules,'@/components/local/local-store':{useLocalStore:()=>({state:{orders:[{...paid,status}],products:[]}})}}});
  const receipt=nodes(ui.tree,n=>n.type==='a'&&textOf(n).includes('View receipt'))[0];assert.equal(receipt.props.href,'/api/admin/order-receipt?order=SW000001');assert.equal(receipt.props.target,'_blank');assert.equal(nodes(ui.tree,n=>n.type==='button'&&textOf(n).includes('Mark as fulfilled')).length,status==='Delivered'?0:1);assert.doesNotMatch(textOf(ui.tree),/tracking|More actions/i);ui.unmount();
 }
});

test('customer receipt retry uses the protected email endpoint with the customer audience',async()=>{
 const calls=[];const paid={...order('SW000001'),payment:{status:'captured',cartFinalized:true}};
 const ui=renderComponent('src/components/admin/order-details-dialog.tsx','OrderDetailsDialog',{orderId:paid.id,onClose:()=>{}},{modules:{...baseModules,'@/components/local/local-store':{useLocalStore:()=>({state:{orders:[paid],products:[]},retryCatalogue:async()=>{}})}},globals:{fetch:async(url,init)=>{calls.push({url,body:JSON.parse(init.body)});return {ok:true,json:async()=>({notification:{status:'sent'}})};}}});
 await nodes(ui.tree,n=>n.type==='button'&&textOf(n).includes('Retry customer receipt email'))[0].props.onClick();await settle();assert.equal(calls[0].url,'/api/admin/order-notifications');assert.deepEqual(calls[0].body,{orderId:paid.id,audience:'customer'});ui.unmount();
});

test('failed team and customer notifications show persisted failure reasons without another send',()=>{
 const paid={...order('SW000001'),payment:{status:'captured',cartFinalized:true},notification:{status:'failed',errorCode:'configuration_api_key'},customerNotification:{status:'failed',errorCode:'sender_restricted'}};
 const ui=renderComponent('src/components/admin/order-details-dialog.tsx','OrderDetailsDialog',{orderId:paid.id,onClose:()=>{}},{modules:{...baseModules,'@/components/local/local-store':{useLocalStore:()=>({state:{orders:[paid],products:[]}})}}});
 assert.match(textOf(ui.tree),/Failure code: configuration_api_key/);assert.match(textOf(ui.tree),/Failure code: sender_restricted/);ui.unmount();
});
