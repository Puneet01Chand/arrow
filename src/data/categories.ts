import type { Category } from "../types/product";
import { assets } from "./assets";
// Starter collections. Admin → Categories can rename, add or remove them once
// the catalogue is in Firebase.
export const categories: Category[] = [
  {
    id: "feather-shuttlecocks",
    name: "Feather shuttlecocks",
    description: "Tournament feel, tube after tube.",
    image: assets.featherCategory,
  },
  {
    id: "nylon-shuttlecocks",
    name: "Nylon shuttlecocks",
    description: "Built for drills and long sessions.",
    image: assets.nylonCategory,
  },
  {
    id: "overgrips",
    name: "Overgrips",
    description: "A fresh, tacky hold in seconds.",
    image: assets.overgripCategory,
  },
  {
    id: "replacement-grips",
    name: "Base grips",
    description: "Cushioned Aerowrap basegrips in every colour.",
    image: assets.replacementGripCategory,
  },
];

/** Grip photos are trimmed at the image CDN; see productDisplayImage. */
export const gripCategory = (id: string) => id.includes("grip");
