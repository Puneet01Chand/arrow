import type { Product, ProductVariant } from "../types/product";
import { assets } from "./assets";
// Starter catalogue, built from the supplied Aerovate product photography and the
// Aerovate brochure (assets-source/products). Names, pack sizes and specifications
// come from the packaging; feature copy comes from the brochure. PRICES ARE
// PLACEHOLDERS: confirm them in Admin → Products after loading this catalogue.
// AR No. 3 specifications and every speed were confirmed by Aerovate (Nov 2026).
// AR No. 7 and No. 9 tube counts are not printed in the photos and are left out.

// AR No. 3 comes in speeds 76 and 77. Every other Aerovate shuttle is speed 76
// only, so it carries a single variant that names the speed (no picker shows).
const no3Speeds = (): ProductVariant[] => [
  { id: "speed-76", label: "Speed 76 · slower" },
  { id: "speed-77", label: "Speed 77 · faster" },
];
const speed76 = (): ProductVariant[] => [{ id: "speed-76", label: "Speed 76" }];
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
      "Natural goose feathers set in a 100% solid cork base, for a stable, consistent trajectory and reliable shot accuracy. Made for club players and competitive sessions, and durable enough for regular practice. Twelve white shuttlecocks to a tube, in speed 76 or 77.",
    category: "feather-shuttlecocks",
    price: 2349,
    tag: "Top durability",
    featured: true,
    popular: true,
    status: "active",
    addedAt: "2026-11-24T00:00:00.000Z",
    hasVariants: true,
    variants: no3Speeds(),
    image: assets.arNo3,
    images: [assets.arNo3Court, assets.arNo3CourtWide, assets.arNo3Shuttles],
    information: info(
      [
        "Natural goose feathers, premium A+ grade.",
        "100% solid cork base.",
        "Stable, consistent trajectory and reliable shot accuracy.",
        "Durable enough for regular practice.",
        "Speed 76 or 77, to suit your hall.",
      ],
      [
        ["Range", "AR No. 3"],
        ["Shuttle type", "Feather"],
        ["Feather", "Natural goose, premium A+ grade"],
        ["Base", "100% solid cork"],
        ["Colour", "White"],
        ["Pack", "12 shuttlecocks per tube"],
        ["Speeds", "76, 77"],
        ["Ideal for", "Club players and competitive sessions"],
      ],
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
    variants: speed76(),
    image: assets.arNo7,
    images: [assets.arNo7Tubes],
    information: info(
      ["Durable build for drills and practice sessions.", "Select-grade feather.", "Stable flight to help improve control, accuracy and game consistency."],
      [["Range", "AR No. 7"], ["Feather", "Select grade"], ["Shuttle type", "Feather"], ["Speed", "76"]],
    ),
  },
  {
    slug: "ar-no-9-feather-shuttlecocks",
    name: "Aerovate AR No. 9 Feather Shuttlecocks",
    description:
      "Designed specially for training sessions. AR No. 9 pairs select-grade feathers with a durable build and stable flight, so coaches and academies can feed by the basket without losing flight quality.",
    category: "feather-shuttlecocks",
    price: 1449,
    tag: "For training feeds",
    featured: true,
    popular: false,
    status: "active",
    addedAt: "2026-11-24T00:00:02.000Z",
    variants: speed76(),
    image: assets.arNo9,
    images: [assets.arNo9Tube, assets.arNo9Shuttles, assets.arNo9Top],
    information: info(
      ["Durable build for academy and coaching volumes.", "Select-grade feather.", "Stable flight to help improve control, accuracy and game consistency."],
      [["Range", "AR No. 9"], ["Feather", "Select grade"], ["Shuttle type", "Feather"], ["Speed", "76"]],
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
      [["Range", "AR No. 3000 · Club Series"], ["Material", "Nylon skirt"], ["Head", "Natural cork base"], ["Quantity", "6 shuttlecocks"], ["Speed", "76"], ["Usage", "Club / practice"]],
    ),
  },
  {
    slug: "tec-overgrip-10-pcs",
    name: "Aerovate Tec Overgrip · 10 pcs",
    description:
      "Synthetic overgrips in a resealable ten-piece pack of assorted colours. Tec Overgrip balances tackiness, softness and durability, and suits competitive players, league regulars and anyone who wants a reliable overgrip in all conditions.",
    category: "overgrips",
    price: 499,
    featured: true,
    popular: true,
    status: "active",
    addedAt: "2026-11-24T00:00:04.000Z",
    variants: [{ id: "standard", label: "10 pcs, assorted" }],
    image: assets.tecOvergrip10,
    information: info(
      ["Balanced tackiness for enhanced control and a secure, comfortable feel.", "Superior sweat absorption keeps your hand dry and your grip firm when it matters most.", "Exceptional durability: resists wear and tear for long-lasting performance.", "Unbeatable value: premium features at a price that makes sense for serious players.", "Assorted colours in a resealable pack."],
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
      ["Balanced tackiness for enhanced control and a secure, comfortable feel.", "Superior sweat absorption keeps your hand dry and your grip firm when it matters most.", "Exceptional durability: resists wear and tear for long-lasting performance.", "Unbeatable value: premium features at a price that makes sense for serious players.", "Sixty overgrips per jar, with wrapping steps printed on the lid."],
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
      ["Balanced tackiness for enhanced control and a secure, comfortable feel.", "Superior sweat absorption keeps your hand dry and your grip firm when it matters most.", "Exceptional durability: resists wear and tear for long-lasting performance.", "Unbeatable value: premium features at a price that makes sense for serious players.", "Made in Japan to the highest quality standards. Sixty grips per jar."],
      [["Grip type", "Synthetic overgrip"], ["Pack", "60 pieces"], ["Country of origin", "Japan"]],
    ),
  },
  {
    slug: "aero-wrap-replacement-grip-40-pcs",
    name: "Aerovate Aerowrap Basegrip · 40 pcs",
    description:
      "Forty Aerowrap basegrips in assorted colours, with illustrated fitting steps on the box. Tacky, cushioned and durable: enough to re-grip a whole club's rackets.",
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
      ["Balanced tackiness for enhanced control and a secure, comfortable feel.", "Cushioned base that absorbs sweat and keeps your grip firm.", "Exceptional durability: resists wear and tear.", "Assorted colours, with fitting steps printed on the box."],
      [["Grip type", "Basegrip (replacement grip)"], ["Pack", "40 pieces"], ["Country of origin", "China"]],
    ),
  },
  {
    slug: "aero-wrap-replacement-grip",
    name: "Aerovate Aerowrap Basegrip",
    description:
      "A single Aerowrap basegrip with a perforated, cushioned surface for tackiness, cushioning and durability. Pick the colour that matches your racket.",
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
      [["Grip type", "Basegrip (replacement grip)"], ["Pack", "1 grip"], ["Country of origin", "China"]],
    ),
  },
];
