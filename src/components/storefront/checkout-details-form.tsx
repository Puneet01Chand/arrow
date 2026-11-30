'use client';
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/min';
import { checkoutFieldErrors, cleanCheckoutDetails, indiaRegions, type CheckoutFieldErrors } from '@/lib/checkout-details';
import { diallingCode, phoneCountries, phoneCountry } from '@/lib/phone-country';
import type { CheckoutDetails, OrderCustomer } from '@/types/local-store';
import { usePhoneCountry } from './use-phone-country';
const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });
const labels: Record<keyof CheckoutDetails, string> = { firstName: 'First name', lastName: 'Last name', phone: 'Phone', address: 'Address', city: 'City', region: 'State', country: 'Country', postalCode: 'PIN code' };
const fieldId = (key: string) => `checkout-${key}`;
export function DetailsForm({ customer, initial, disabled, onContinue, extra }: { customer: OrderCustomer | null; initial?: CheckoutDetails; disabled: boolean; onContinue: (details: CheckoutDetails) => void; extra?: ReactNode }) {
  const [errors, setErrors] = useState<CheckoutFieldErrors>({});
  const [attempted, setAttempted] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const location = usePhoneCountry();
  const savedPhone = initial?.phone ? parsePhoneNumberFromString(initial.phone) : undefined;
  const [chosenCountry, setChosenCountry] = useState<CountryCode | undefined>(savedPhone?.country);
  const country = chosenCountry ?? location.country;
  const names = customer?.name.trim().split(/\s+/) ?? [];
  function values() {
    const value = Object.fromEntries(new FormData(form.current!));
    const number = typeof value.phone === 'string' ? value.phone.trim() : '';
    // Accept a pasted international number; otherwise use the editable dialling country.
    const selected = phoneCountry(value.phoneCountry);
    const parsed = parsePhoneNumberFromString(number, { defaultCountry: selected, extract: false });
    return { ...value, phone: parsed?.number ?? `${diallingCode(selected)}${number}` };
  }
  function validate() {
    const next = checkoutFieldErrors(values());
    setErrors(next);
    return next;
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    const next = validate();
    const first = Object.keys(next)[0];
    if (first) {
      document.getElementById(fieldId(first))?.focus();
      return;
    }
    const details = cleanCheckoutDetails(values());
    if (details) onContinue(details);
  }
  function feedback(key: keyof CheckoutDetails) {
    return errors[key] ? (
      <span id={`${fieldId(key)}-error`} className="cfield__hint is-error">
        <CircleAlert size={14} aria-hidden="true" />
        {errors[key]}
      </span>
    ) : null;
  }
  function accessibility(key: keyof CheckoutDetails) {
    return { id: fieldId(key), 'aria-invalid': !!errors[key], 'aria-describedby': errors[key] ? `${fieldId(key)}-error` : undefined };
  }
  const input = (key: 'firstName' | 'lastName' | 'address' | 'city' | 'postalCode', autoComplete: string, defaultValue: string, maxLength: number, placeholder?: string) => (
    <label htmlFor={fieldId(key)} className={`cfield ${key === 'address' ? 'form-grid__full' : ''}`}>
      <span>{labels[key]}</span>
      <input {...accessibility(key)} name={key} autoComplete={autoComplete} defaultValue={defaultValue} maxLength={maxLength} placeholder={placeholder} inputMode={key === 'postalCode' ? 'numeric' : undefined} required />
      {feedback(key)}
    </label>
  );
  return (
    <form ref={form} onSubmit={submit} noValidate className="addr-form" onBlur={() => { if (attempted) validate(); }} onChange={() => { if (attempted) validate(); }}>
      {Object.keys(errors).length > 0 && (
        <div className="addr-form__errors" role="alert">
          <strong>
            <CircleAlert size={16} aria-hidden="true" />
            Check the fields marked below.
          </strong>
          <ul>
            {(Object.keys(errors) as (keyof CheckoutDetails)[]).map((key) => (
              <li key={key}>
                <a href={`#${fieldId(key)}`} onClick={(event) => { event.preventDefault(); document.getElementById(fieldId(key))?.focus(); }}>
                  {labels[key]}: {errors[key]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      <fieldset className="addr-form__group" disabled={disabled || !customer}>
        <legend className="addr-form__legend">Contact</legend>
        <div className="form-grid">
          <label className="cfield form-grid__full" htmlFor="checkout-email">
            <span>Email</span>
            <input id="checkout-email" type="email" value={customer?.email ?? ''} autoComplete="email" readOnly required aria-describedby="checkout-email-hint" />
            <small id="checkout-email-hint" className="cfield__hint">From your Google account. Order emails go here.</small>
          </label>
          {input('firstName', 'given-name', initial?.firstName ?? names[0] ?? '', 80)}
          {input('lastName', 'family-name', initial?.lastName ?? names.slice(1).join(' '), 80)}
          <div className="cfield form-grid__full">
            <label htmlFor={fieldId('phone')}>
              <span>Phone</span>
            </label>
            <div className={`phone ${errors.phone ? 'has-error' : ''}`}>
              <select className="select phone__code" name="phoneCountry" aria-label="Phone country code" autoComplete="tel-country-code" value={country} onChange={(event) => setChosenCountry(event.target.value as CountryCode)} title={`${countryNames.of(country)} ${diallingCode(country)}`}>
                {phoneCountries.map((code) => (
                  <option key={code} value={code} aria-label={`${countryNames.of(code)} ${diallingCode(code)}`}>
                    {code === country ? `${code} ${diallingCode(code)}` : `${countryNames.of(code)} (${code}) ${diallingCode(code)}`}
                  </option>
                ))}
              </select>
              <input {...accessibility('phone')} aria-describedby={errors.phone ? 'checkout-phone-error checkout-phone-hint' : 'checkout-phone-hint'} name="phone" type="tel" autoComplete="tel-national" placeholder="Phone number" defaultValue={(savedPhone?.country ? savedPhone.nationalNumber : savedPhone?.number) ?? ''} maxLength={25} required />
            </div>
            <small id="checkout-phone-hint" className="cfield__hint">
              {chosenCountry || savedPhone ? 'The courier calls this number if they need to.' : location.detected ? `Country code set for ${countryNames.of(country)}. You can change it.` : 'Country code is set to India. You can change it.'}
            </small>
            {feedback('phone')}
          </div>
        </div>
      </fieldset>
      <fieldset className="addr-form__group" disabled={disabled || !customer}>
        <legend className="addr-form__legend">Delivery</legend>
        <div className="form-grid">
          {input('address', 'street-address', initial?.address ?? '', 300, 'House, street, area')}
          {input('city', 'address-level2', initial?.city ?? '', 100)}
          <label className="cfield" htmlFor={fieldId('region')}>
            <span>{labels.region}</span>
            <select className="select" {...accessibility('region')} name="region" autoComplete="address-level1" defaultValue={initial?.region ?? ''} required>
              <option value="" disabled>
                Choose a state or union territory
              </option>
              {indiaRegions.map((region) => (
                <option key={region}>{region}</option>
              ))}
            </select>
            {feedback('region')}
          </label>
          {input('postalCode', 'postal-code', initial?.postalCode ?? '', 6, '6 digits')}
          <label className="cfield" htmlFor={fieldId('country')}>
            <span>{labels.country}</span>
            <select className="select" {...accessibility('country')} name="country" autoComplete="country-name" defaultValue="India" required>
              <option>India</option>
            </select>
            <small className="cfield__hint">We deliver within India for now.</small>
            {feedback('country')}
          </label>
        </div>
      </fieldset>
      {extra}
      <button type="submit" className="btn btn--primary btn--block addr-form__go" disabled={disabled || !customer}>
        Continue to review
      </button>
    </form>
  );
}
