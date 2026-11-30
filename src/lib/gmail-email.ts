import 'server-only';
import nodemailer from 'nodemailer';
import { createHash } from 'node:crypto';
import { NotificationFailure, type NotificationSender } from './order-notifications';
import { brand } from '../data/brand';
// The store's own Gmail account sends customer receipts (GMAIL_USER + an App Password).
function credentials() {
  const user=(process.env.GMAIL_USER??'').trim().toLowerCase();
  const pass=process.env.GMAIL_APP_PASSWORD?.replace(/\s/g,'');
  if(!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(user)||!pass||!/^[a-zA-Z0-9]{16}$/.test(pass))throw new NotificationFailure('gmail_configuration',true);
  return {user,pass};
}
const senderName=()=>`${brand.name} <${credentials().user}>`;
export const gmailReceiptSender:NotificationSender={
  provider:'gmail',
  idempotent:false,
  envelope(recipient) {
    const from=senderName();
    if(!recipient||!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(recipient))throw new NotificationFailure('gmail_recipient',true);
    return {from,to:recipient};
  },
  async send(message,key) {
    const auth=credentials();
    if(message.from!==senderName()||!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(message.to))throw new NotificationFailure('gmail_configuration',true);
    const transport=nodemailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,auth,connectionTimeout:10_000,greetingTimeout:10_000,socketTimeout:20_000,logger:false,debug:false,disableFileAccess:true,disableUrlAccess:true});
    try {
      const result=await transport.sendMail({from:message.from,to:message.to,replyTo:brand.supportEmail.endsWith('.example')?auth.user:brand.supportEmail,subject:message.subject,text:message.text,html:message.html,messageId:`<aerovate-${createHash('sha256').update(key).digest('hex')}@gmail.com>`,attachments:message.attachments?.map(file=>({filename:file.filename,content:Buffer.from(file.content,'base64'),contentType:file.contentType,contentDisposition:'attachment'}))});
      if(!result.accepted.some(value=>String(value).toLowerCase()===message.to.toLowerCase()))throw new NotificationFailure('gmail_recipient',true);
      return result.messageId;
    }catch(error) {
      if(error instanceof NotificationFailure)throw error;
      const value=error as {code?:string;command?:string;responseCode?:number};
      if(value?.code==='EAUTH')throw new NotificationFailure('gmail_auth',true);
      if(value?.code==='EENVELOPE')throw new NotificationFailure('gmail_recipient',true);
      if(value?.responseCode&&value.responseCode>=400&&value.responseCode<600)throw new NotificationFailure('gmail_rejected',true);
      if(value?.command&&/^(CONN|EHLO|HELO|AUTH|MAIL FROM|RCPT TO)/i.test(value.command))throw new NotificationFailure('gmail_unavailable',true);
      // SMTP has no provider idempotency key: a timeout after DATA may mean accepted.
      throw new NotificationFailure('gmail_delivery_uncertain');
    }finally{transport.close();}
  },
};
