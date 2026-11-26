import { brand } from "../data/brand";
// Safe admin guidance only. Never display raw provider errors or credentials.
export function orderEmailFailure(code?:string,status?:string) {
  if(status==='review'||['receipt_changed','provider_changed','gmail_delivery_uncertain','delivery_uncertain'].includes(code??''))return 'Delivery needs manual review. Check the email provider before retrying; another send could create a duplicate.';
  const messages:Record<string,string>={
    configuration:'Email configuration is incomplete or invalid. Check RESEND_API_KEY, ORDER_EMAIL_FROM, ORDER_NOTIFICATION_EMAIL, and ORDER_EMAIL_SITE_URL in the Production environment.',
    configuration_api_key:'RESEND_API_KEY is missing from the server environment. Add it to Production and redeploy.',
    configuration_sender:`ORDER_EMAIL_FROM is missing or invalid. Use ${brand.name} <onboarding@resend.dev> without surrounding quotation marks in the deployment settings.`,
    configuration_recipient:'The recipient address is missing or invalid. Check ORDER_NOTIFICATION_EMAIL for the team email, or the saved customer email for the receipt.',
    configuration_site_url:'ORDER_EMAIL_SITE_URL is invalid. Use a full https:// website address without a username or password.',
    sender_restricted:'Resend rejected the recipient: onboarding@resend.dev can only email the address that owns the Resend account. Both the team and customer addresses must meet this restriction.',
    sender_unverified:'Resend rejected the sender domain because it is not verified. Verify the domain used by ORDER_EMAIL_FROM.',
    resend_401:'Resend rejected the API key. Check that Production uses a valid RESEND_API_KEY from the correct Resend account.',
    resend_403:'Resend denied this email. Check the sender restriction, domain verification, and the API key’s sending permissions in Resend.',
    resend_409:'Resend found an idempotency conflict. Check whether the earlier email was accepted before trying another send.',
    resend_422:'Resend rejected the email contents or address. Check the sender and recipient configuration.',
    resend_429:'Resend’s sending rate limit was reached. Wait one minute before retrying.',
    notification_storage_or_transport:'Email processing or saving its status failed. Delivery is unconfirmed; check the provider before retrying.',
    gmail_configuration:'Gmail credentials are missing or invalid. Check GMAIL_APP_PASSWORD if this pending notification was prepared for Gmail.',
    gmail_auth:'Gmail rejected the saved credentials.',
    gmail_recipient:'Gmail rejected the recipient address.',
    gmail_rejected:'Gmail rejected the email. Check sending limits and account settings.',
  };
  return messages[code??'']??'The email was not confirmed. Check the email provider’s logs using the failure code shown below before retrying.';
}
