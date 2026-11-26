'use client';
import { useEffect, useState } from 'react';
import { phoneCountry } from '@/lib/phone-country';
export function usePhoneCountry() {
  const [location,setLocation]=useState({country:phoneCountry('IN'),detected:false});
  useEffect(()=>{
    const controller=new AbortController();
    void fetch('/api/checkout/location',{signal:controller.signal,cache:'no-store'}).then(async response=>{
      if(!response.ok)return;
      const value=await response.json();
      if(!controller.signal.aborted)setLocation({country:phoneCountry(value.country),detected:value.detected===true});
    }).catch(()=>{});
    return ()=>controller.abort();
  },[]);
  return location;
}
