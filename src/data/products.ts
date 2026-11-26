import type { Product, ProductVariant } from "../types/product";
import { assets } from "./assets";
// Starter catalogue, built from the supplied Aerovate product photography.
// Names, pack sizes and specifications come from the packaging. PRICES ARE
// PLACEHOLDERS: confirm them in Admin → Products after loading this catalogue.
// Feather tube counts are not printed in the photos and are left out.

const speeds = (): ProductVariant[] => [
  { id: "speed-76", label: "Speed 76 · slower" },
  { id: "speed-77", label: "Speed 77 · medium" },
  { id: "speed-78", label: "Speed 78 · faster" },
];
const info = (features: string[], specifications: [string, string][]): Product["information"] => ({
  version: 1,
  features,
  specifications: [...specifications, ["Manufacturer", "Aerovate"]],
});

export const products: Product[] = [
  {
    slug: "ar-no-3-feather-shuttlecocks",
    name: "Aerovate AR No. 3 Feather Shuttlecocks",
    description:
      "The top of the AR feather range. Premium A+ grade feathers are set for a true, stable flight and built to last longer at match pace, so the tube stays consistent from the first rally to the last.",
    category: "feather-shuttlecocks",
    price: 2349,
    tag: "Top durability",
    featured: true,
    popular: true,
    status: "active",
    addedAt: "2026-11-24T00:00:00.000Z",
    hasVariants: true,
    variants: speeds(),
    image: assets.arNo3,
    images: [assets.arNo3Court, assets.arNo3CourtWide, assets.arNo3Shuttles],
    information: info(
      ["Premium A+ grade feather.", "Built for top durability at match pace.", "Choose the speed that suits your hall's temperature and altitude."],
      [["Range", "AR No. 3"], ["Feather", "Premium A+ grade"], ["Shuttle type", "Feather"], ["Speeds", "76, 77, 78"]],
    ),
  },
  {
    slug: "ar-no-7-feather-shuttlecocks",
    name: "Aerovate AR No. 7 Feather Shuttlecocks",
    description:
      "Select-grade feathers with a durable build and a stable flight path. AR No. 7 is made for drills and practice sessions, where a tube has to survive a lot of hitting.",
    category: "feather-shuttlecocks",
    price: 1849,
    tag: "Practice favourite",
    featured: true,
    popular: true,
    status: "active",
    addedAt: "2026-11-24T00:00:01.000Z",
    hasVariants: true,
    variants: speeds(),
    image: assets.arNo7,
    images: [assets.arNo7Tubes],
    information: info(
      ["Enhanced durability for drills and practice sessions.", "Select-grade feather.", "Stable flight for repeatable practice."],
      [["Range", "AR No. 7"], ["Feather", "Select grade"], ["Shuttle type", "Feather"], ["Speeds", "76, 77, 78"]],
    ),
  },
  {
    slug: "ar-no-9-feather-shuttlecocks",
    name: "Aerovate AR No. 9 Feather Shuttlecocks",
    description:
      "Great flight and durability for multi-shuttle training feeds. AR No. 9 gives coaches and academies a feather shuttle they can feed by the basket without losing flight quality.",
    category: "feather-shuttlecocks",
    price: 1449,
    tag: "For training feeds",
    featured: true,
    popular: false,
    status: "active",
    addedAt: "2026-11-24T00:00:02.000Z",
    hasVariants: true,
    variants: speeds(),
    image: assets.arNo9,
    images: [assets.arNo9Tube, assets.arNo9Shuttles, assets.arNo9Top],
    information: info(
      ["Great flight for multi-shuttle feeding.", "Durable enough for academy and coaching volumes.", "Feather feel at a training price."],
      [["Range", "AR No. 9"], ["Shuttle type", "Feather"], ["Speeds", "76, 77, 78"]],
    ),
  },
  {
    slug: "ar-no-3000-nylon-shuttlecocks",
    name: "Aerovate AR No. 3000 Nylon Shuttlecocks · 6 pcs",
    description:
      "Club Series nylon shuttlecocks with an engineered nylon skirt and a natural cork base. A durable build and stable flight make them the everyday choice for club nights, practice and play at home.",
    category: "nylon-shuttlecocks",
    price: 649,
    tag: "Club Series",
    featured: true,
    popular: true,
    status: "active",
    addedAt: "2026-11-24T00:00:03.000Z",
    variants: [{ id: "standard", label: "Tube of 6" }],
    image: assets.arNo3000,
    images: [assets.arNo3000Group, assets.arNo3000Tubes, assets.arNo3000Top, assets.arNo3000Side],
    information: info(
      ["Durable build, made to last longer in practice.", "Engineered nylon skirt for consistent play.", "Stable flight with balanced control."],
      [["Range", "AR No. 3000 · Club Series"], ["Material", "Nylon skirt"], ["Head", "Natural cork base"], ["Quantity", "6 shuttlecocks"], ["Usage", "Club / practice"]],
    ),
  },
  {
    slug: "tec-overgrip-10-pcs",
    name: "Aerovate Tec Overgrip · 10 pcs",
    description:
      "Synthetic overgrips in a resealable ten-piece pack of assorted colours. Tec Overgrip balances tackiness, durability and softness for badminton, tennis and squash rackets.",
    category: "overgrips",
    price: 499,
    featured: true,
    popular: true,
    status: "active",
    addedAt: "2026-11-24T00:00:04.000Z",
    variants: [{ id: "standard", label: "10 pcs, assorted" }],
    image: assets.tecOvergrip10,
    information: info(
      ["Tacky synthetic surface for a secure hold.", "Soft feel with durable wear.", "Assorted colours in a resealable pack."],
      [["Grip type", "Synthetic overgrip"], ["Pack", "10 pieces"], ["Colour", "Assorted"], ["Country of origin", "China"]],
    ),
  },
  {
    slug: "tec-overgrip-60-pcs-jar",
    name: "Aerovate Tec Overgrip · 60 pcs jar",
    description:
      "Sixty Tec synthetic overgrips in a club jar. Enough for a whole squad or a season of fresh grips, with wrapping steps printed on the lid.",
    category: "overgrips",
    price: 2499,
    tag: "Club jar",
    featured: false,
    popular: true,
    status: "active",
    addedAt: "2026-11-24T00:00:05.000Z",
    hasVariants: true,
    variants: [
      { id: "assorted", label: "Assorted colours", image: assets.tecOvergripJar },
      { id: "black", label: "Black", color: "#1a1a1a", image: assets.tecOvergripJarBlack },
    ],
    image: assets.tecOvergripJar,
    images: [assets.tecOvergripJarClear, assets.tecOvergripJarTable],
    information: info(
      ["Sixty synthetic overgrips per jar.", "Wrapping steps printed on the lid.", "Assorted or all-black jars."],
      [["Grip type", "Synthetic overgrip"], ["Pack", "60 pieces"], ["Country of origin", "China"]],
    ),
  },
  {
    slug: "aero-last-overgrip-60-pcs",
    name: "Aerovate Aero-Last Synthetic Overgrip · 60 pcs",
    description:
      "Aero-Last synthetic overgrips are built around durability first, with a soft, tacky finish. Sixty grips in a flat club tin.",
    category: "overgrips",
    price: 2299,
    featured: true,
    popular: false,
    status: "active",
    addedAt: "2026-11-24T00:00:06.000Z",
    variants: [{ id: "standard", label: "60 pcs" }],
    image: assets.aeroLast,
    images: [assets.aeroLastStudio, assets.aeroLastDesk, assets.overgripRolls],
    information: info(
      ["Long-lasting synthetic overgrip.", "Soft, tacky finish.", "Sixty grips per tin."],
      [["Grip type", "Synthetic overgrip"], ["Pack", "60 pieces"], ["Country of origin", "China"]],
    ),
  },
  {
    slug: "hyper-wrap-overgrip-60-pcs",
    name: "Aerovate Hyper Wrap Next-Gen Synthetic Overgrip · 60 pcs",
    description:
      "Hyper Wrap is the next-generation synthetic overgrip in the Aerovate range, made in Japan to the highest quality standards for tackiness, durability and softness.",
    category: "overgrips",
    price: 3499,
    tag: "Made in Japan",
    featured: true,
    popular: true,
    status: "active",
    addedAt: "2026-11-24T00:00:07.000Z",
    hasVariants: true,
    variants: [
      { id: "white", label: "White", color: "#f4f4f0", image: assets.hyperWrap },
      { id: "black", label: "Black", color: "#1a1a1a", image: assets.hyperWrapBlack },
      { id: "red", label: "Red", color: "#c8202f", image: assets.hyperWrapRed },
    ],
    image: assets.hyperWrap,
    images: [assets.hyperWrapFront],
    information: info(
      ["Next-gen synthetic overgrip.", "Made in Japan to the highest quality standards.", "Sixty grips per jar."],
      [["Grip type", "Synthetic overgrip"], ["Pack", "60 pieces"], ["Country of origin", "Japan"]],
    ),
  },
  {
    slug: "aero-wrap-replacement-grip-40-pcs",
    name: "Aerovate Aero-Wrap Replacement Grip · 40 pcs",
    description:
      "Forty Aero-Wrap replacement grips in assorted colours, with illustrated fitting steps on the box. A cushioned base grip for re-gripping a whole club's rackets.",
    category: "replacement-grips",
    price: 3999,
    tag: "Bulk box",
    featured: false,
    popular: true,
    status: "active",
    addedAt: "2026-11-24T00:00:08.000Z",
    variants: [{ id: "standard", label: "40 pcs, assorted" }],
    image: assets.aeroWrap40,
    images: [assets.aeroWrap40Pack],
    information: info(
      ["Cushioned replacement grip.", "Assorted colours.", "Fitting steps printed on the box."],
      [["Grip type", "Replacement grip"], ["Pack", "40 pieces"], ["Country of origin", "China"]],
    ),
  },
  {
    slug: "aero-wrap-replacement-grip",
    name: "Aerovate Aero-Wrap Replacement Grip",
    description:
      "A single Aero-Wrap replacement grip with a perforated, cushioned surface. Pick the colour that matches your racket.",
    category: "replacement-grips",
    price: 149,
    featured: true,
    popular: false,
    status: "active",
    addedAt: "2026-11-24T00:00:09.000Z",
    hasVariants: true,
    variants: [
      { id: "sky-blue", label: "Sky blue", color: "#6fb4e3" },
      { id: "navy", label: "Navy", color: "#22409a" },
      { id: "green", label: "Green", color: "#46d16a" },
      { id: "black", label: "Black", color: "#1a1a1a" },
      { id: "red", label: "Red", color: "#d12a35" },
      { id: "neon-yellow", label: "Neon yellow", color: "#d8f53a", image: assets.aeroWrapNeon },
    ],
    image: assets.aeroWrapColours,
    information: info(
      ["Perforated surface for sweat control.", "Cushioned base grip.", "Six colours."],
      [["Grip type", "Replacement grip"], ["Pack", "1 grip"], ["Country of origin", "China"]],
    ),
  },
];
