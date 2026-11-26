import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MapPin, Phone, ArrowUpRight, Users } from "lucide-react";
import { Container } from "@/components/shared/container";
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
    <main id="main-content" className="contact-page">
      <header className="editorial-heading"><Container><p className="eyebrow">CONTACT {brand.name.toUpperCase()}</p><h1>Let’s talk.</h1><p>Questions about speeds, pack sizes or an order? We’re here to help.</p></Container></header>
      <section className="contact-main"><Container className="contact-layout">
        <aside className="contact-details" aria-label="Contact details">
          <div className="contact-detail"><Mail size={21} /><div><h2>Email us</h2><a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a></div></div>
          {brand.phones.length > 0 && <div className="contact-detail"><Phone size={21} /><div><h2>Give us a call</h2>{brand.phones.map(phone => <a key={phone.tel} href={`tel:${phone.tel}`}>{phone.label}</a>)}</div></div>}
          {brand.address.length > 0 && <div className="contact-detail"><MapPin size={21} /><div><h2>Find us</h2><address>{brand.address.map((line, index) => <span key={line}>{index > 0 && <br />}{line}</span>)}</address></div></div>}
          <div className="contact-detail"><Users size={21} /><div><h2>Clubs and academies</h2><p>Buying shuttles by the box? Choose “Bulk order for a club or academy” in the form and tell us roughly how many tubes a month you use.</p></div></div>
          <div className="contact-court-photo"><AssetImage src={assets.contact} alt="AR No. 9 feather shuttlecocks on a blue badminton court" sizes="(max-width: 800px) 100vw, 35vw" /></div>
        </aside>
        <ContactForm />
      </Container></section>
      <section className="contact-help"><Container><div><p className="eyebrow">A QUICK ANSWER</p><h2>Looking for the details?</h2></div><div><Link className="text-link" href="/help/shipping">Shipping & delivery <ArrowUpRight size={17} /></Link><Link className="text-link" href="/help/returns">Returns & refunds <ArrowUpRight size={17} /></Link><Link className="text-link" href="/help/faq">FAQs <ArrowUpRight size={17} /></Link></div></Container></section>
    </main>
  );
}
