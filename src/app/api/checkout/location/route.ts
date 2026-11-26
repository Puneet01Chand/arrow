import type { NextRequest } from 'next/server';
import { phoneCountry, phoneCountries } from '@/lib/phone-country';
export function GET(request:NextRequest) {
  const hint=request.headers.get('x-vercel-ip-country')?.toUpperCase();
  // This is an editable UI hint only, never an authorization or shipping decision.
  const country=phoneCountry(hint);
  return Response.json({country,detected:!!hint&&phoneCountries.includes(hint as typeof country)},
    {headers:{'Cache-Control':'private, no-store','Vary':'X-Vercel-IP-Country'}});
}
