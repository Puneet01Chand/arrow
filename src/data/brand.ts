// Every customer-visible business detail lives here. Edit this file to change
// the store's name, contact details or social links; pages, emails, receipts
// and the Razorpay checkout all read from it.
//
// PLACEHOLDERS: the email address, phone numbers, postal address, WhatsApp
// number and social links below must be replaced with the business's own
// before launch. Empty lists and empty strings hide the matching UI.
export const brand = {
  name: "Arrow",
  /** Shown on receipts, the Razorpay sheet and the footer copyright line. */
  legalName: "Arrow",
  tagline: "Built to fly true.",
  description:
    "Feather and nylon badminton shuttlecocks, overgrips and replacement grips. Shop AR No. 3, No. 7, No. 9 and No. 3000 shuttles by the tube.",
  /** The manufacturer printed on the products. */
  manufacturer: "Aerovate",
  website: "arrow.example",
  supportEmail: "hello@arrow.example",
  phones: [] as { label: string; tel: string }[],
  address: [] as string[],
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

export const brandLogo = { src: "/brand/arrow-logo.svg", badge: "/brand/arrow-badge.svg", width: 530, height: 110 } as const;
