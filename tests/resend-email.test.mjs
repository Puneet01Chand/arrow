import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
const require=createRequire(import.meta.url),ts=require('typescript');
const {NotificationFailure}=require('/tmp/aerovate-payment-tests/lib/order-notifications.js');
function sender(reply,env={RESEND_API_KEY:'test-server-key',ORDER_EMAIL_FROM:'Sky Warriors Orders <onboarding@resend.dev>',ORDER_NOTIFICATION_EMAIL:'skywarriorssports@gmail.com'}){
 const calls=[];
 const sandbox={exports:{},AbortSignal,URL,process:{env},require:key=>key==='server-only'?{}:key==='resend'?{Resend:class{constructor(key){this.emails={send:async(message,options)=>{calls.push({key,message,options});return reply;}};}}}:{NotificationFailure}};
 runInNewContext(ts.transpileModule(readFileSync('src/lib/resend-email.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,sandbox);
 return {service:sandbox.exports.resendOrderSender,calls};
}
test('official SDK receives server key, bounded timeout and deterministic idempotency option',async()=>{
 const h=sender({data:{id:'resend-email-1'},error:null});const message={...h.service.envelope(),subject:'TEST MODE',html:'<p>Order</p>',text:'Order'};
 assert.equal(await h.service.send(message,'order/SW000001'),'resend-email-1');assert.equal(h.calls[0].options.idempotencyKey,'order/SW000001');assert.ok(h.calls[0].options.signal);assert.equal(h.calls[0].key,'test-server-key');assert.ok(!JSON.stringify(message).includes('test-server-key'));
});
test('SDK error responses are handled without marking rejected or uncertain sends accepted',async()=>{
 for(const code of [403,429,409,500,null]){
  const h=sender({data:null,error:{statusCode:code,message:'Sensitive provider details'}});
  await assert.rejects(h.service.send({...h.service.envelope(),subject:'x',html:'x',text:'x'},'key'),error=>error instanceof NotificationFailure&&error.code===`resend_${code??'unavailable'}`&&!error.message.includes('Sensitive'));
 }
 const h=sender({data:{},error:null});await assert.rejects(h.service.send({subject:'x'},'key'),/missing_email_id/);
});
test('missing or unsafe configuration is rejected before provider sending',()=>{
 for(const env of [{},{RESEND_API_KEY:'key',ORDER_EMAIL_FROM:'Bad\r\nBcc: someone@example.com',ORDER_NOTIFICATION_EMAIL:'team@example.com'},{RESEND_API_KEY:'key',ORDER_EMAIL_FROM:'Orders <orders@example.com>',ORDER_NOTIFICATION_EMAIL:'not-an-email'}]){
  const h=sender({},env);assert.throws(()=>h.service.envelope(),/configuration/);assert.equal(h.calls.length,0);
 }
});

test('View Order origin is validated and credentials are rejected',()=>{
 const env={RESEND_API_KEY:'test-key',ORDER_EMAIL_FROM:'SKYWARRIOR <onboarding@resend.dev>',ORDER_NOTIFICATION_EMAIL:'skywarriorssports@gmail.com',ORDER_EMAIL_SITE_URL:'https://skywarriors.vercel.app/'};
 assert.equal(sender({},env).service.envelope().siteUrl,'https://skywarriors.vercel.app');
 for(const url of ['javascript:alert(1)','http://unsecured.example','https://user:pass@example.com'])assert.throws(()=>sender({},{...env,ORDER_EMAIL_SITE_URL:url}).service.envelope(),/configuration/);
});

test('sender restrictions get actionable safe codes without leaking provider recipient details',async()=>{
 for(const [message,expected] of [['You can only send testing emails to your own email address (private@example.com).','sender_restricted'],['The example.com domain is not verified.','sender_unverified']]){
  const h=sender({data:null,error:{statusCode:403,message}});
  await assert.rejects(h.service.send({...h.service.envelope(),subject:'x',html:'x',text:'x'},'key'),error=>error.code===expected&&error.definitelyRejected&&!error.message.includes('@')&&!error.message.includes('example.com'));
 }
});

test('customer envelope uses the requested customer instead of the team recipient and sends PDF attachments',async()=>{
 const h=sender({data:{id:'receipt-email'},error:null});const envelope=h.service.envelope('customer@example.com');assert.equal(envelope.to,'customer@example.com');
 const message={...envelope,subject:'Order receipt',html:'<p>Receipt attached</p>',text:'Receipt attached',attachments:[{filename:'Receipt-SW000001.pdf',content:'JVBERg==',contentType:'application/pdf'}]};
 await h.service.send(message,'customer/SW000001');assert.deepEqual(h.calls[0].message.attachments,message.attachments);assert.equal(h.calls[0].message.to,'customer@example.com');
});

test('deployment configuration failures identify the setting without sending or exposing credentials',()=>{
 const valid={RESEND_API_KEY:'private-test-key',ORDER_EMAIL_FROM:'Skywarriors Sports <onboarding@resend.dev>',ORDER_NOTIFICATION_EMAIL:'team@example.com'};
 for(const [change,expected] of [[{RESEND_API_KEY:''},'configuration_api_key'],[{ORDER_EMAIL_FROM:''},'configuration_sender'],[{ORDER_EMAIL_FROM:'"Skywarriors Sports <onboarding@resend.dev>"'},'configuration_sender'],[{ORDER_NOTIFICATION_EMAIL:''},'configuration_recipient'],[{ORDER_EMAIL_SITE_URL:'store.example.com'},'configuration_site_url']]){
  const h=sender({},{...valid,...change});assert.throws(()=>h.service.envelope(),error=>error.code===expected&&!error.message.includes('private-test-key'));assert.equal(h.calls.length,0);
 }
});
