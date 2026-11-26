import type { CampaignSlide } from "../types/banner";
import { assets } from "./assets";

// Starter homepage carousel. Desktop artwork is 2:1 with the product on the right, so
// the desktop copy can sit over the dark left-hand scrim. Once the store is
// live, Admin → Banners replaces these. Mobile uses a portrait photo of the product.
export const heroSlides: CampaignSlide[] = [
  {
    id: "ar-no-3-feather",
    eyebrow: "AR NO. 3 / PREMIUM A+ GRADE FEATHER",
    headline: "Fly true.\nEvery single rally.",
    description: "Premium feather shuttlecocks with top durability, in speeds 76, 77 and 78.",
    cta: "Shop AR No. 3",
    label: "Shop AR No. 3 feather shuttlecocks",
    href: "/products/ar-no-3-feather-shuttlecocks",
    image: assets.heroArNo3,
    mobileImage: assets.arNo3Court,
    imageAlt: "Two AR No. 3 feather shuttlecocks on a green badminton court beside their tube",
  },
  {
    id: "ar-no-9-training",
    eyebrow: "AR NO. 9 / BUILT FOR TRAINING FEEDS",
    headline: "Feed the basket.\nKeep the flight.",
    description: "Great flight and durability for multi-shuttle coaching sessions.",
    cta: "Shop AR No. 9",
    label: "Shop AR No. 9 feather shuttlecocks",
    href: "/products/ar-no-9-feather-shuttlecocks",
    image: assets.heroArNo9,
    mobileImage: assets.arNo9,
    imageAlt: "A green AR No. 9 tube and four feather shuttlecocks on a blue court",
  },
  {
    id: "ar-no-3000-nylon",
    eyebrow: "AR NO. 3000 / CLUB SERIES NYLON",
    headline: "Club nights,\nsorted.",
    description: "Engineered nylon skirt, natural cork base, six shuttles a tube.",
    cta: "Shop nylon shuttles",
    label: "Shop nylon shuttlecocks",
    href: "/categories/nylon-shuttlecocks",
    image: assets.heroArNo3000,
    mobileImage: assets.arNo3000Group,
    imageAlt: "AR No. 3000 nylon shuttlecock tubes with two yellow nylon shuttlecocks",
  },
  {
    id: "hyper-wrap-overgrip",
    eyebrow: "HYPER WRAP / MADE IN JAPAN",
    headline: "Get a grip.\nKeep your rhythm.",
    description: "Next-gen synthetic overgrips, sixty to a jar.",
    cta: "Explore overgrips",
    label: "Shop overgrips",
    href: "/categories/overgrips",
    image: assets.heroHyperWrap,
    mobileImage: assets.hyperWrapBlack,
    imageAlt: "A jar of Hyper Wrap next-gen synthetic overgrips with three black grip rolls",
  },
];
