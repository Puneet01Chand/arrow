"use client";
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Container } from '@/components/shared/container';
import { AssetImage } from '@/components/shared/asset-image';
import { CampaignCarousel } from './campaign-carousel';
import { useLocalStore } from '@/components/local/local-store';
import { activeHomeBanners, initialHomeBanners } from '@/lib/home-banners';
import type { HomeBanner, HomeBannerPlacement } from '@/types/home-banner';
export function HomeBannerView({banner}:{banner:HomeBanner}) {
  if(banner.style==='hero')return <CampaignCarousel slides={[{id:banner.id,label:banner.name,eyebrow:banner.eyebrow,headline:banner.heading,description:banner.description,cta:banner.cta,href:banner.destination,image:banner.image,mobileImage:banner.mobileImage,imageAlt:banner.imageAlt}]}/>;
  if(banner.style==='overgrip')return <section className="home-brand-story home-overgrip-feature"><Container>
    <Link className="home-brand-photo" href={banner.destination} aria-label={banner.cta}><AssetImage src={banner.image} alt={banner.imageAlt} sizes="(max-width: 700px) 100vw, 60vw"/></Link>
    <div className="home-brand-copy"><p className="eyebrow">{banner.eyebrow}</p><h2 style={{whiteSpace:'pre-line'}}>{banner.heading}</h2><p>{banner.description}</p><Link className="text-link" href={banner.destination}>{banner.cta} <ArrowUpRight size={17}/></Link></div>
  </Container></section>;
  return <section className="home-campaign" aria-label="Featured collection"><Container><div className="home-campaign-grid">
    <Link className="home-campaign-photo" href={banner.destination} aria-label={banner.cta}><AssetImage src={banner.image} alt={banner.imageAlt} sizes="(max-width: 700px) 100vw, 60vw"/></Link>
    <div className="home-campaign-copy"><p className="eyebrow">{banner.eyebrow}</p><h2 style={{whiteSpace:'pre-line'}}>{banner.heading}</h2><p>{banner.description}</p><Link className="home-campaign-link" href={banner.destination}>{banner.cta}<ArrowUpRight size={19}/></Link></div>
  </div></Container></section>;
}
export function ManagedHomeHero({initial}:{initial?:HomeBanner[]}) {
  const {state}=useLocalStore();
  const banners=activeHomeBanners(state.homeBanners??initial??initialHomeBanners(state.banner),'hero');
  return <CampaignCarousel slides={banners.map(b=>({id:b.id,label:b.name,eyebrow:b.eyebrow,headline:b.heading,description:b.description,cta:b.cta,href:b.destination,image:b.image,mobileImage:b.mobileImage,imageAlt:b.imageAlt}))}/>;
}
export function ManagedHomePromos({placement,initial}:{placement:HomeBannerPlacement;initial?:HomeBanner[]}) {
  const {state}=useLocalStore();
  return <>{activeHomeBanners(state.homeBanners??initial??initialHomeBanners(state.banner),placement).map(b=><HomeBannerView key={b.id} banner={b}/>)}</>;
}
