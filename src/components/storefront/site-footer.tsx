"use client";
import { useLocalStore } from "@/components/local/local-store";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/shared/container";
import { helpNavigation } from "@/data/help";
import { BrandLogo } from "@/components/shared/brand-logo";
import { brand } from "@/data/brand";

const shopLinks = [
  ["Feather shuttlecocks", "/categories/feather-shuttlecocks"], ["Nylon shuttlecocks", "/categories/nylon-shuttlecocks"],
  ["Overgrips", "/categories/overgrips"], ["Replacement grips", "/categories/replacement-grips"],
  ["Shop all", "/products"],
  [`About ${brand.name}`, "/about"], ["Contact us", "/contact"],
];

// Payment is collected by Razorpay, which accepts these methods in India.
const paymentMethods = ["UPI", "Visa", "Mastercard", "RuPay", "Net banking", "Wallets"];

export function SiteFooter() {
  const {state}=useLocalStore();
  const visibleLinks=shopLinks.filter(([,href])=>!href.startsWith("/categories/")||!state.categories||state.categories.some(c=>href===`/categories/${c.id}`));
  return (
    <footer className="site-footer footer-clean">
      <Container>
        <div className="footer-brand-row"><BrandLogo eager={false} /><p>{brand.tagline}</p></div>
        <div className="footer-columns">
          <nav className="footer-column" aria-label="Footer shop links"><h2>Explore</h2>{visibleLinks.map(([name, href]) => <Link key={href} href={href}>{name}</Link>)}</nav>
          <nav className="footer-column" aria-label="Footer customer care"><h2>Customer care</h2>{helpNavigation.map(({ label: name, topic }) => <Link key={topic} href={`/help/${topic}`}>{name}</Link>)}<Link href="/cart">Your shopping bag</Link></nav>
          <div className="footer-column footer-contact"><h2>Get in touch</h2>
            {brand.address.length > 0 && <address>{brand.address.map((line, index) => <span key={line}>{index > 0 && <br />}{line}</span>)}</address>}
            <a className="footer-email" href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a>
            {brand.phones.length > 0 && <div className="footer-phones">{brand.phones.map(phone => <a key={phone.tel} href={`tel:${phone.tel}`}>{phone.label}</a>)}</div>}
            <Link href="/contact">Send us a message</Link>
          </div>
          <nav className="footer-column footer-social" aria-label="Social media"><h2>Follow the game</h2>{brand.social.map(link => <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">{link.label}<ArrowUpRight size={13} /></a>)}<p>Fresh tubes.<br />New grips.<br />More rallies.</p></nav>
        </div>
        <div className="footer-payment-row"><div><p>Secure payments by Razorpay</p></div><ul className="footer-payments footer-payment-names" aria-label="Accepted payment methods">{paymentMethods.map(name => <li key={name}>{name}</li>)}</ul></div>
        <div className="footer-legal"><p>© 2026 {brand.legalName}</p><div><span>Made for the game.</span></div></div>
      </Container>
    </footer>
  );
}
