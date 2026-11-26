import 'server-only';
import { Resend } from 'resend';
import { NotificationFailure, type NotificationSender } from './order-notifications';
const address = /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/;
export const resendOrderSender: NotificationSender = {
  envelope(recipient) {
    const key=process.env.RESEND_API_KEY?.trim();
    const from=process.env.ORDER_EMAIL_FROM?.trim();
    const to=recipient?.trim()??process.env.ORDER_NOTIFICATION_EMAIL?.trim();
    const sender=from?.match(/<([^<>]+)>$/)?.[1]??from;
    if(!key)throw new NotificationFailure('configuration_api_key',true);
    if(!from||/[\r\n]/.test(from)||!address.test(sender??''))throw new NotificationFailure('configuration_sender',true);
    if(!to||!address.test(to))throw new NotificationFailure('configuration_recipient',true);
    const configuredUrl=process.env.ORDER_EMAIL_SITE_URL?.trim() || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined);
    let siteUrl: string | undefined;
    if(configuredUrl) {
      try {const url=new URL(configuredUrl);if(url.protocol!=='https:'||url.username||url.password)throw new Error();siteUrl=url.origin;}
      catch {throw new NotificationFailure('configuration_site_url',true);}
    }
    return {from,to,...(siteUrl?{siteUrl}:{})};
  },
  async send(message,key) {
    const apiKey=process.env.RESEND_API_KEY?.trim();
    if(!apiKey)throw new NotificationFailure('configuration_api_key',true);
    const {data,error}=await new Resend(apiKey).emails.send(message,{idempotencyKey:key,signal:AbortSignal.timeout(20_000)});
    if(error) {
      // Classify only known provider messages; never expose raw errors or addresses.
      const detail=error.message??'';
      const code=error.statusCode===403&&/only send testing emails|own email address/i.test(detail)?'sender_restricted':error.statusCode===403&&/domain.*not verified|verify.*domain/i.test(detail)?'sender_unverified':`resend_${error.statusCode??'unavailable'}`;
      throw new NotificationFailure(code,!!error.statusCode&&[400,401,403,422,429].includes(error.statusCode));
    }
    if(!data?.id)throw new NotificationFailure('missing_email_id');
    return data.id;
  },
};
