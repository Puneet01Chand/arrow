// Product photography supplied for the store (originals in assets-source/products),
// resized to WebP in /public/catalogue. Banner artwork lives in /public/banners.
const c = (name: string) => `/catalogue/${name}.webp`;
const b = (name: string) => `/banners/${name}.webp`;
export const assets = {
  // Category cards
  featherCategory: c("feather-range"),
  nylonCategory: c("ar-no-3000-group"),
  overgripCategory: c("hyper-wrap-60-rolls"),
  replacementGripCategory: c("aero-wrap-colours"),
  // Feather shuttlecocks
  arNo3: c("ar-no-3-studio"), arNo3Court: c("ar-no-3-court"), arNo3CourtWide: c("ar-no-3-court-wide"), arNo3Shuttles: c("ar-no-3-shuttles"),
  arNo7: c("ar-no-7-trio"), arNo7Tubes: c("ar-no-7-tubes"),
  arNo9: c("ar-no-9-court"), arNo9Tube: c("ar-no-9-court-tube"), arNo9Shuttles: c("ar-no-9-shuttles"), arNo9Top: c("ar-no-9-top"),
  featherRange: c("feather-range"),
  // Nylon shuttlecocks
  arNo3000: c("ar-no-3000"), arNo3000Tubes: c("ar-no-3000-tubes"), arNo3000Top: c("ar-no-3000-top"), arNo3000Side: c("ar-no-3000-side"), arNo3000Group: c("ar-no-3000-group"),
  // Overgrips
  tecOvergrip10: c("tec-overgrip-10"),
  tecOvergripJar: c("tec-overgrip-jar"), tecOvergripJarClear: c("tec-overgrip-jar-clear"), tecOvergripJarBlack: c("tec-overgrip-jar-hand"), tecOvergripJarTable: c("tec-overgrip-jar-table"),
  aeroLast: c("aero-last-60"), aeroLastStudio: c("aero-last-60-studio"), aeroLastDesk: c("aero-last-desk"), overgripRolls: c("overgrip-rolls"),
  hyperWrap: c("hyper-wrap-60"), hyperWrapFront: c("hyper-wrap-60-front"), hyperWrapRed: c("hyper-wrap-60-red"), hyperWrapBlack: c("hyper-wrap-60-rolls"),
  // Replacement grips
  aeroWrap40: c("aero-wrap-40"), aeroWrap40Pack: c("aero-wrap-40-pack"), aeroWrapColours: c("aero-wrap-colours"), aeroWrapNeon: c("aero-wrap-neon"),
  // Banners and editorial pages
  heroArNo3: b("hero-ar-no-3"), heroArNo9: b("hero-ar-no-9"), heroArNo3000: b("hero-ar-no-3000"), heroHyperWrap: b("hero-hyper-wrap"),
  promoFeatherCourt: b("promo-feather-court"), promoHyperWrap: b("promo-hyper-wrap"),
  aboutStory: c("ar-no-3-court-wide"),
  aboutPhilosophy: c("ar-no-9-top"),
  contact: c("ar-no-9-shuttles"),
};
