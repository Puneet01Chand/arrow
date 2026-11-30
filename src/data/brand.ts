// Every customer-visible business detail lives here. Edit this file to change
// the store's name, contact details or social links; pages, emails, receipts
// and the Razorpay checkout all read from it.
//
// Website, email, tagline and address come from the Aerovate brochure
// (assets-source/products). "Aerovate" is a trademark of Skywarriors Sports
// Private Limited. Phone numbers, WhatsApp and social links are still to be
// added; empty lists and empty strings hide the matching UI.
export const brand = {
  name: "Aerovate",
  /** Shown on receipts, the Razorpay sheet and the footer copyright line. */
  legalName: "Aerovate",
  /** The company that owns the Aerovate trademark. */
  company: "Skywarriors Sports Private Limited",
  tagline: "Speed meets innovation.",
  description:
    "Feather and nylon badminton shuttlecocks, overgrips and base grips from Aerovate, an India-born badminton brand. Shop AR No. 3, No. 7, No. 9 and No. 3000 shuttles by the tube.",
  /** The manufacturer printed on the products. */
  manufacturer: "Aerovate",
  website: "aerovate.in",
  supportEmail: "support@aerovate.in",
  phones: [] as { label: string; tel: string }[],
  /** India branch office. */
  address: ["146/1, Mohammadpur, R.K. Puram", "New Delhi, India"] as string[],
  /** International format without "+" or spaces, e.g. "919800000000". */
  whatsapp: "",
  whatsappMessage:
    "Hi, could you share details on your shuttlecocks and grips, including speeds, pack sizes and pricing?",
  social: [] as { label: string; href: string }[],
  /** Free-delivery threshold shown in the announcement bar (₹). */
  freeShippingFrom: 1999,
  /** Delivery charge below the free-delivery threshold (₹). */
  deliveryCharge: 49,
} as const;

export const brandLogo = { src: "/brand/aerovate-logo.svg", badge: "/brand/aerovate-badge.svg", width: 530, height: 110 } as const;
