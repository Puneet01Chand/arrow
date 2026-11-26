import test from 'node:test';
import assert from 'node:assert/strict';
import {nodes,textOf,renderComponent,settle} from './helpers/render-hooks.mjs';
const customer={uid:'address-customer',name:'Test Customer',email:'test@example.com'};
const details={firstName:'Test',lastName:'Customer',phone:'+919876543210',country:'India',address:'Test street',city:'Delhi',region:'Delhi',postalCode:'110001'};
const address={id:'address-0001',details};
const http=(addresses)=>({ok:true,json:async()=>({addresses})});
const deferred=()=>{let resolve;return {promise:new Promise(done=>{resolve=done;}),resolve};};
function mount(fetch){
 const continued=[];
 const ui=renderComponent('src/components/storefront/checkout-addresses.tsx','CheckoutAddresses',{customer,disabled:false,onContinue:value=>continued.push(value)},{modules:{'@/lib/phone-country':{displayPhone:value=>value},'./checkout-details-form':{DetailsForm:'DetailsForm'}},globals:{fetch}});
 return {ui,continued,form:()=>nodes(ui.tree,n=>n.type==='DetailsForm')[0],button:label=>nodes(ui.tree,n=>n.type==='button'&&textOf(n).trim()===label)[0]};
}
test('saved address can be used, edited, and deleted; duplicate mutation clicks are ignored',async()=>{
 let calls=0,entries=[address];const save=deferred();
 const h=mount(async(_url,options)=>{if(options.method==='GET')return http(entries);calls++;const body=JSON.parse(options.body);if(body.action==='save')return save.promise;entries=[];return http(entries);});
 await settle();h.button('Use this address').props.onClick();assert.equal(h.continued[0].address,details.address);
 h.button('Edit').props.onClick();await settle();assert.equal(h.form().props.initial.address,details.address);
 const changed={...details,address:'Updated test street'};
 const submit=h.form().props.onContinue;submit(changed);submit(changed);await settle();assert.equal(calls,1);
 entries=[{...address,details:changed}];save.resolve(http(entries));await settle();assert.equal(h.continued[1].address,changed.address);
 const remove=h.button('Delete').props.onClick;remove();remove();await settle();assert.equal(calls,2);assert.ok(h.form());h.ui.unmount();
});
test('retrying address loading locks editing and late reads cannot replace a saved result',async()=>{
 let reads=0;const pending=deferred();
 const h=mount(async(_url,options)=>{if(options.method==='GET'){reads++;return reads===1?{ok:false,json:async()=>({error:'Temporary load failure'})}:pending.promise;}return http([address]);});
 await settle();const oldSubmit=h.form().props.onContinue;
 h.button('Retry loading addresses').props.onClick();await settle();assert.equal(h.form().props.disabled,true);
 // A previously queued submit must invalidate the older read before saving.
 oldSubmit(details);await settle();pending.resolve(http([]));await settle();
 assert.equal(h.button('Use this address').props.disabled,false);assert.equal(h.continued.length,1);h.ui.unmount();
});
test('failed saves preserve the editor and do not advance checkout',async()=>{
 const h=mount(async(_url,options)=>options.method==='GET'?http([address]):{ok:false,json:async()=>({error:'Save interrupted'})});
 await settle();h.button('Edit').props.onClick();await settle();h.form().props.onContinue({...details,address:'Draft street'});await settle();
 assert.equal(h.continued.length,0);assert.ok(h.form());assert.match(textOf(h.ui.tree),/Save interrupted/);h.ui.unmount();
});
