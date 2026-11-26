import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/min';
export const phoneCountries=getCountries();
export function phoneCountry(value:unknown):CountryCode {
  const code=typeof value==='string'?value.toUpperCase():'';
  return phoneCountries.includes(code as CountryCode)?code as CountryCode:'IN';
}
export function diallingCode(country:CountryCode) { return `+${getCountryCallingCode(country)}`; }

// Keep the saved international number intact; add a visible boundary for display.
export function displayPhone(value: string | undefined) {
  if (!value) return '';
  const phone = parsePhoneNumberFromString(value);
  return phone ? `+${phone.countryCallingCode} ${phone.nationalNumber}` : value;
}
