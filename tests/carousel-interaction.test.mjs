import test from 'node:test';
import assert from 'node:assert/strict';
import {renderComponent,settle} from './helpers/render-hooks.mjs';
test('autoplay pauses while a banner has keyboard focus or pointer hover and resumes after leaving',async()=>{
 const timers=new Set();
 const ui=renderComponent('src/components/storefront/campaign-carousel.tsx','CampaignCarousel',{slides:[{id:'one',label:'First',image:'/one.png',href:'/products'},{id:'two',label:'Second',image:'/two.png',href:'/products'}]},{modules:{'next/link':'Link','@/components/shared/asset-image':{AssetImage:'AssetImage'}},globals:{document:{hidden:false},window:{matchMedia:()=>({matches:false}),setInterval:callback=>{timers.add(callback);return callback;},clearInterval:callback=>timers.delete(callback)}}});
 await settle();assert.equal(ui.tree.props['data-rotating'],true);assert.equal(timers.size,1);
 ui.tree.props.onFocusCapture();await settle();assert.equal(ui.tree.props['data-rotating'],false);assert.equal(timers.size,0);
 ui.tree.props.onBlurCapture({currentTarget:{contains:()=>true},relatedTarget:{}});await settle();assert.equal(ui.tree.props['data-rotating'],false);
 ui.tree.props.onBlurCapture({currentTarget:{contains:()=>false},relatedTarget:null});await settle();assert.equal(ui.tree.props['data-rotating'],true);
 ui.tree.props.onMouseEnter();await settle();assert.equal(ui.tree.props['data-rotating'],false);
 ui.tree.props.onMouseLeave();await settle();assert.equal(ui.tree.props['data-rotating'],true);ui.unmount();assert.equal(timers.size,0);
});
