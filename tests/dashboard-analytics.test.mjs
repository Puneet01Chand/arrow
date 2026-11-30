import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {renderComponent,nodes,textOf,settle} from './helpers/render-hooks.mjs';
const require=createRequire(import.meta.url);
const {storeOrders,deliveredRevenue}=require('/tmp/aerovate-admin-tests/lib/dashboard-analytics.js');
const now=Date.parse('2026-11-20T18:00:00+05:30');
const order=(overrides={})=>({id:'SW000001',customer:'Test customer',createdAt:'2026-11-20T10:00:00+05:30',status:'Delivered',total:100,payment:{mode:'live',status:'captured',cartFinalized:true},...overrides});
test('delivered revenue excludes test payments, unpaid, cancelled, unfinalized and flagged orders',()=>{
 const list=[order(),order({payment:{mode:'test',status:'captured',cartFinalized:true}}),order({status:'Cancelled'}),order({payment:{mode:'live',status:'authorized',cartFinalized:false}}),order({payment:{mode:'live',status:'captured',cartFinalized:false}}),order({payment:{mode:'live',status:'captured',cartFinalized:true,issue:'duplicate_payment'}}),order({id:'DEMO-01'}),order({customer:'Sample customer 1'}),order({payment:undefined})];
 assert.equal(deliveredRevenue(list,30,false,now).total,100);assert.equal(deliveredRevenue(list,30,true,now).total,200);
 assert.equal(storeOrders(list).length,7);
});
test('date windows and comparison periods use India calendar days and reject future data',()=>{
 const list=[order({createdAt:'2026-11-19T20:00:00Z',total:100}),order({createdAt:'2026-11-14T00:00:00+05:30',total:50}),order({createdAt:'2026-11-07T12:00:00+05:30',total:100}),order({createdAt:'2026-11-20T19:00:00+05:30',total:999}),order({createdAt:'invalid',total:999})];
 const data=deliveredRevenue(list,7,false,now);assert.equal(data.buckets.length,7);assert.equal(data.buckets[0].date,'2026-11-14');assert.equal(data.buckets.at(-1).date,'2026-11-20');assert.equal(data.buckets.at(-1).total,100);assert.equal(data.total,150);assert.equal(data.previous,100);assert.equal(data.change,50);
});
test('empty revenue and new revenue do not manufacture a growth percentage',()=>{
 const empty=deliveredRevenue([],30,false,now);assert.equal(empty.total,0);assert.equal(empty.change,null);assert.ok(empty.buckets.every(day=>day.total===0));
 assert.equal(deliveredRevenue([order()],30,false,now).change,null);
});
test('chart period updates totals while simulated payments stay excluded',async()=>{
 const ui=renderComponent('src/components/admin/dashboard-revenue.tsx','DashboardRevenue',{orders:[order({createdAt:'2026-11-10T10:00:00+05:30',total:3999,payment:{mode:'test',status:'captured',cartFinalized:true}})],ready:true,today:'2026-11-20'},{modules:{'@/lib/dashboard-analytics':{deliveredRevenue},'@/lib/utils':{formatPrice:value=>`₹${value}`}},globals:{Date:class extends Date{static now(){return now;}}}});
 assert.match(textOf(ui.tree),/No paid delivery revenue/);
 assert.equal(nodes(ui.tree,node=>node.type==='input'&&node.props.type==='checkbox').length,0);assert.doesNotMatch(textOf(ui.tree),/Test Mode|TEST MODE|test orders/);
 nodes(ui.tree,node=>node.type==='select')[0].props.onChange({target:{value:'7'}});await settle();assert.match(textOf(ui.tree),/No paid delivery revenue/);ui.unmount();
});
