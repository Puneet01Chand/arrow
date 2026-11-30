import test from 'node:test';
import assert from 'node:assert/strict';
import {nodes,textOf,renderComponent,settle} from './helpers/render-hooks.mjs';
const details={firstName:'Test',lastName:'Customer',phone:'+919876543210',country:'India',address:'Test street',city:'Delhi',region:'Delhi',postalCode:'110001'};
function mount({customer={uid:'test-user',email:'test@example.com'},busy=false,invalid=''}={}){
 const calls=[];
 const payment={busy,recovering:false,verifying:false,stage:'',error:'',order:null,paid:null,pay:async value=>calls.push(value)};
 const ui=renderComponent('src/components/storefront/checkout-view.tsx','CheckoutView',{}, {modules:{'@/lib/phone-country':{displayPhone:value=>value},
  'next/link':{default:'Link'},
  '@/components/local/local-store':{useLocalStore:()=>({ready:true,today:'2026-11-20',state:{cart:[{slug:'test-product',variantId:'black',quantity:1}],products:[{slug:'test-product',name:'Test product',price:179,variants:[{id:'black',label:'Black'}]}]}})},
  '@/components/shared/asset-image':{AssetImage:'AssetImage'},
  '@/lib/local-commerce':{cartError:()=>invalid,orderTotals:()=>({subtotal:179,total:179,discount:0,couponError:''}),isSale:()=>false},
  '@/lib/checkout-details':{deliveryFee:()=>49},'@/lib/utils':{formatPrice:value=>`₹${value}`},'@/lib/product-editor':{productVariantImage:()=>'/test.png'},
  '@/components/court/catalogue':{shortName:name=>name,packOf:()=>''},'@/components/court/skeletons':{CartPageSkeleton:'CartPageSkeleton'},'@/components/court/use-catalogue':{cartCatalogue:products=>products},
  './use-customer-auth':{useCustomerAuth:()=>({customer,busy:false,loading:false})},'./google-sign-in':{GoogleSignIn:'GoogleSignIn'},
  './use-razorpay-payment':{useRazorpayPayment:()=>payment},'./checkout-addresses':{CheckoutAddresses:'CheckoutAddresses'},'./checkout-confirmation':{CheckoutConfirmation:'Confirmation',CheckoutPaymentProgress:'Progress'},
 }});
 return {ui,payment,calls,addresses:()=>nodes(ui.tree,n=>n.type==='CheckoutAddresses')[0],button:()=>nodes(ui.tree,n=>n.type==='button'&&textOf(n)==='Continue to payment')[0]};
}
test('using an address opens payment from delivery without a confirmation step',async()=>{
 const h=mount();h.addresses().props.onContinue(details);await settle();
 assert.ok(h.button());assert.equal(h.button().props.disabled,false);
 assert.doesNotMatch(textOf(h.ui.tree),/I understand|Pay now|Test Mode/);
 assert.equal(nodes(h.ui.tree,n=>n.type==='input'&&n.props.type==='checkbox').length,0);
 assert.doesNotMatch(textOf(h.ui.tree),/No real money is charged|Test Mode/);
 await h.button().props.onClick();await settle();assert.equal(h.calls.length,1);assert.equal(h.calls[0].address,details.address);h.ui.unmount();
});
test('busy payment and invalid bag keep the direct payment button disabled',async()=>{
 for(const options of [{busy:true},{invalid:'Product unavailable'}]){
  const h=mount(options);h.addresses().props.onContinue(details);await settle();assert.equal(h.button().props.disabled,true);h.ui.unmount();
 }
});
test('signed-out checkout still requires authentication before delivery and payment',async()=>{
 const h=mount({customer:null});await settle();
 // Signed out, the sign-in step is open and neither the address book nor payment is offered.
 assert.ok(nodes(h.ui.tree,n=>n.type==='GoogleSignIn')[0]);
 assert.equal(h.addresses(),undefined);assert.equal(h.button(),undefined);assert.equal(h.calls.length,0);h.ui.unmount();
});
test('the step indicator follows sign-in, address and payment',async()=>{
 const current=ui=>nodes(ui.tree,n=>n.type==='li'&&n.props['aria-current']==='step').map(textOf);
 const out=mount({customer:null});await settle();assert.deepEqual(current(out.ui),['1Sign in']);out.ui.unmount();
 const h=mount();await settle();assert.deepEqual(current(h.ui),['2Address']);
 h.addresses().props.onContinue(details);await settle();assert.match(current(h.ui)[0],/Review and pay/);h.ui.unmount();
});
