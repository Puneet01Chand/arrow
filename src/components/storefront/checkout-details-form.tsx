'use client';
import { useRef, useState, type FormEvent } from 'react';
import { ChevronDown, CircleAlert } from 'lucide-react';
import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/min';
import { checkoutFieldErrors, cleanCheckoutDetails, indiaRegions, type CheckoutFieldErrors } from '@/lib/checkout-details';
import { diallingCode, phoneCountries, phoneCountry } from '@/lib/phone-country';
import type { CheckoutDetails, OrderCustomer } from '@/types/local-store';
import { usePhoneCountry } from './use-phone-country';
const countryNames=new Intl.DisplayNames(['en'],{type:'region'});
const labels:Record<keyof CheckoutDetails,string>={firstName:'First name',lastName:'Last name',phone:'Phone',address:'Address',city:'City',region:'Region',country:'Country/Region',postalCode:'Zip / Postal code'};
const fieldId=(key:string)=>`checkout-${key}`;
export function DetailsForm({customer,initial,disabled,onContinue}:{customer:OrderCustomer|null;initial?:CheckoutDetails;disabled:boolean;onContinue:(details:CheckoutDetails)=>void}) {
  const [errors,setErrors]=useState<CheckoutFieldErrors>({});
  const [attempted,setAttempted]=useState(false);
  const form=useRef<HTMLFormElement>(null);
  const location=usePhoneCountry();
  const savedPhone=initial?.phone?parsePhoneNumberFromString(initial.phone):undefined;
  const [chosenCountry,setChosenCountry]=useState<CountryCode|undefined>(savedPhone?.country);
  const country=chosenCountry??location.country;
  const names=customer?.name.trim().split(/\s+/)??[];
  function values() {
    const value=Object.fromEntries(new FormData(form.current!));
    const number=typeof value.phone==='string'?value.phone.trim():'';
    // Accept a pasted international number; otherwise use the editable dialling country.
    const selected=phoneCountry(value.phoneCountry);
    const parsed=parsePhoneNumberFromString(number,{defaultCountry:selected,extract:false});
    return {...value,phone:parsed?.number??`${diallingCode(selected)}${number}`};
  }
  function validate() {const next=checkoutFieldErrors(values());setErrors(next);return next;}
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setAttempted(true);
    const next=validate();const first=Object.keys(next)[0];
    if(first){document.getElementById(fieldId(first))?.focus();return;}
    const details=cleanCheckoutDetails(values());if(details)onContinue(details);
  }
  function feedback(key:keyof CheckoutDetails) {return errors[key]?<span id={`${fieldId(key)}-error`} className="checkout-field-error"><CircleAlert size={14}/>{errors[key]}</span>:null;}
  function accessibility(key:keyof CheckoutDetails) {return {id:fieldId(key),'aria-invalid':!!errors[key],'aria-describedby':errors[key]?`${fieldId(key)}-error`:undefined};}
  const input=(key:'firstName'|'lastName'|'address'|'city'|'postalCode',autoComplete:string,defaultValue:string,maxLength:number,placeholder?:string)=><label htmlFor={fieldId(key)} className={key==='address'?'checkout-field-full':undefined}>{labels[key]}*<input {...accessibility(key)} name={key} autoComplete={autoComplete} defaultValue={defaultValue} maxLength={maxLength} placeholder={placeholder} inputMode={key==='postalCode'?'numeric':undefined} required/>{feedback(key)}</label>;
  return <form ref={form} onSubmit={submit} noValidate className="checkout-details-form" onBlur={()=>{if(attempted)validate();}} onChange={()=>{if(attempted)validate();}}>
    {Object.keys(errors).length>0&&<div className="checkout-error-summary" role="alert"><strong><CircleAlert size={17}/>Please complete the highlighted fields.</strong><ul>{(Object.keys(errors) as (keyof CheckoutDetails)[]).map(key=><li key={key}><a href={`#${fieldId(key)}`} onClick={event=>{event.preventDefault();document.getElementById(fieldId(key))?.focus();}}>{labels[key]}: {errors[key]}</a></li>)}</ul></div>}
    <fieldset disabled={disabled||!customer}>
      <legend>Customer details</legend><div className="checkout-fields">
        <label className="checkout-field-full" htmlFor="checkout-email">Email*<input id="checkout-email" type="email" value={customer?.email??''} autoComplete="email" readOnly required aria-describedby="checkout-email-hint"/><small id="checkout-email-hint">Your verified Google account email.</small></label>
        {input('firstName','given-name',initial?.firstName??names[0]??'',80)}
        {input('lastName','family-name',initial?.lastName??names.slice(1).join(' '),80)}
        <div className="checkout-field-full checkout-phone-field"><label htmlFor={fieldId('phone')}>Phone*</label><div className={`checkout-phone-controls${errors.phone?' has-error':''}`}>
          <span className="checkout-select-wrap checkout-dial-select"><select name="phoneCountry" aria-label="Phone country code" autoComplete="tel-country-code" value={country} onChange={event=>setChosenCountry(event.target.value as CountryCode)} title={`${countryNames.of(country)} ${diallingCode(country)}`}>
            {phoneCountries.map(code=><option key={code} value={code} aria-label={`${countryNames.of(code)} ${diallingCode(code)}`}>{code===country?`${code} ${diallingCode(code)}`:`${countryNames.of(code)} (${code}) ${diallingCode(code)}`}</option>)}
          </select><ChevronDown size={17} aria-hidden="true"/></span>
          <input {...accessibility('phone')} aria-describedby={errors.phone?'checkout-phone-error checkout-phone-hint':'checkout-phone-hint'} name="phone" type="tel" autoComplete="tel-national" placeholder="Phone number" defaultValue={(savedPhone?.country?savedPhone.nationalNumber:savedPhone?.number)??''} maxLength={25} required/>
        </div><small id="checkout-phone-hint">{chosenCountry||savedPhone?'Choose the code for your phone number.':location.detected?`Country code detected for ${countryNames.of(country)}. You can change it.`:'Country code defaults to India. You can change it.'}</small>{feedback('phone')}</div>
      </div>
    </fieldset>
    <fieldset disabled={disabled||!customer}><legend>Delivery details</legend><div className="checkout-fields">
      <label className="checkout-field-full" htmlFor={fieldId('country')}>Country/Region*<span className="checkout-select-wrap"><select {...accessibility('country')} name="country" autoComplete="country-name" defaultValue="India" required><option>India</option></select><ChevronDown size={18} aria-hidden="true"/></span><small>Delivery is currently available within India.</small>{feedback('country')}</label>
      {input('address','street-address',initial?.address??'',300,'House, street, area')}
      {input('city','address-level2',initial?.city??'',100)}
      <label htmlFor={fieldId('region')}>Region*<span className="checkout-select-wrap"><select {...accessibility('region')} name="region" autoComplete="address-level1" defaultValue={initial?.region??''} required><option value="" disabled>Select state / union territory</option>{indiaRegions.map(region=><option key={region}>{region}</option>)}</select><ChevronDown size={18} aria-hidden="true"/></span>{feedback('region')}</label>
      {input('postalCode','postal-code',initial?.postalCode??'',6,'6-digit PIN code')}
    </div></fieldset>
    <button type="submit" className="button button-dark checkout-continue" disabled={disabled||!customer}>Continue</button>
  </form>;
}
