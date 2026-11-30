import type { Metadata } from "next";
import Link from "next/link";
import { AssetImage } from "@/components/shared/asset-image";
import { ContactForm } from "@/components/storefront/contact-form";
import { assets } from "@/data/assets";
import { brand } from "@/data/brand";

export const metadata: Metadata = {
  title: "Contact us",
  description: `Get in touch with ${brand.name}: product questions, order support and bulk prices for clubs and academies.`,
};

export default function ContactPage() {
  return (
    <main id="main-content" className="court page">
      <header className="wrap page-hero" data-enter>
        <p className="eyebrow">CONTACT {brand.name.toUpperCase()}</p>
        <h1 className="page-hero__title">Let’s talk.</h1>
        <p className="page-hero__lede">Questions about speeds, pack sizes or an order? Write to us and we will get back to you.</p>
      </header>

      <div className="wrap contact">
        <aside className="contact__side" aria-label="Contact details">
          <dl className="contact__list">
            <div>
              <dt>Email</dt>
              <dd>
                <a className="link" href={`mailto:${brand.supportEmail}`}>
                  {brand.supportEmail}
                </a>
              </dd>
            </div>
            {brand.phones.length > 0 && (
              <div>
                <dt>Phone</dt>
                <dd>
                  {brand.phones.map((phone) => (
                    <a key={phone.tel} className="link" href={`tel:${phone.tel}`}>
                      {phone.label}
                    </a>
                  ))}
                </dd>
              </div>
            )}
            {brand.address.length > 0 && (
              <div>
                <dt>Address</dt>
                <dd>
                  <address>
                    {brand.address.map((line) => (
                      <span key={line}>{line}</span>
                    ))}
                  </address>
                </dd>
              </div>
            )}
            <div>
              <dt>Clubs and academies</dt>
              <dd>Buying shuttles by the box? Choose “Bulk order for a club or academy” in the form and tell us roughly how many tubes a month you use.</dd>
            </div>
            <div>
              <dt>An order</dt>
              <dd>
                Put the order number in your message. You can find it in <Link className="link" href="/account">My orders</Link>.
              </dd>
            </div>
          </dl>
          <figure className="page-photo page-photo--side">
            <AssetImage src={assets.contact} alt="AR No. 9 feather shuttlecocks on a blue badminton court" sizes="(max-width: 900px) 100vw, 35vw" />
          </figure>
        </aside>
        <ContactForm />
      </div>

      <section className="wrap page-section quick" aria-labelledby="contact-quick">
        <h2 id="contact-quick" className="page-h3">
          A quick answer might already be here
        </h2>
        <ul className="quick__links">
          <li>
            <Link className="cats__link" href="/help/shipping">
              Shipping and delivery
            </Link>
          </li>
          <li>
            <Link className="cats__link" href="/help/returns">
              Returns and refunds
            </Link>
          </li>
          <li>
            <Link className="cats__link" href="/help/faq">
              FAQs
            </Link>
          </li>
        </ul>
      </section>
    </main>
  );
}
