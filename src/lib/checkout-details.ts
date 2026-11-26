import { brand } from "../data/brand";
import { parsePhoneNumberFromString } from 'libphonenumber-js/min';
import type { CheckoutDetails } from '../types/local-store';
export const indiaRegions = ['Andaman and Nicobar Islands','Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu and Kashmir','Jharkhand','Karnataka','Kerala','Ladakh','Lakshadweep','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Puducherry','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal'];
export function deliveryFee(amountAfterDiscount:number) { return amountAfterDiscount >= brand.freeShippingFrom ? 0 : brand.deliveryCharge; }
export type CheckoutFieldErrors=Partial<Record<keyof CheckoutDetails,string>>;
export function checkoutFieldErrors(value:unknown):CheckoutFieldErrors {
  const details=value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
  const errors:CheckoutFieldErrors={};
  for(const [key,label,max] of [['firstName','first name',80],['lastName','last name',80],['address','delivery address',300],['city','city',100]] as const){
    if(typeof details[key]!=='string'||!details[key].trim())errors[key]=`Enter your ${label}.`;
    else if(details[key].length>max||/[\u0000-\u001f]/.test(details[key]))errors[key]=`Enter a valid ${label} (up to ${max} characters).`;
  }
  const phone=typeof details.phone==='string'&&details.phone.length<=40?parsePhoneNumberFromString(details.phone,{defaultCountry:'IN',extract:false}):undefined;
  if(!phone?.isValid()||phone.ext)errors.phone='Enter a valid phone number for the selected country code.';
  if(details.country!=='India')errors.country='Delivery is currently available within India only.';
  if(typeof details.region!=='string'||!indiaRegions.includes(details.region))errors.region='Select your state or union territory.';
  if(typeof details.postalCode!=='string'||! /^[1-9]\d{5}$/.test(details.postalCode))errors.postalCode='Enter a valid six-digit Indian PIN code.';
  return errors;
}
export function checkoutDetailsError(value:unknown):string {
  return Object.values(checkoutFieldErrors(value))[0]??'';
}
export function cleanCheckoutDetails(value:unknown):CheckoutDetails|null {
  if(checkoutDetailsError(value))return null;
  const input=value as CheckoutDetails;
  const phone=parsePhoneNumberFromString(input.phone,{defaultCountry:'IN',extract:false})!;
  return {firstName:input.firstName.trim(),lastName:input.lastName.trim(),phone:phone.number,country:'India',address:input.address.trim(),city:input.city.trim(),region:input.region,postalCode:input.postalCode};
}
