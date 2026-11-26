export type HomeBannerStyle = 'hero' | 'split' | 'overgrip';
export type HomeBannerPlacement = 'hero' | 'after-bestsellers' | 'after-featured';
export type HomeBannerStatus = 'active' | 'hidden' | 'archived';
export interface HomeBanner {
  id: string;
  name: string;
  style: HomeBannerStyle;
  placement: HomeBannerPlacement;
  status: HomeBannerStatus;
  eyebrow: string;
  heading: string;
  description: string;
  cta: string;
  destination: string;
  image: string;
  mobileImage?: string;
  imageAlt: string;
  order: number;
  revision: string;
}
export interface BannerManagerData { version: 1; items: HomeBanner[] }
