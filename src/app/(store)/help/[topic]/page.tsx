import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowUpRight, Plus } from "lucide-react";
import { getPublishedCarePage } from "@/lib/firebase-customer-care";
import { isCareTopic } from "@/types/customer-care";
import { helpNavigation, helpTopics } from "@/data/help";
import { Container } from "@/components/shared/container";
import { brand } from "@/data/brand";

type Props = { params: Promise<{ topic: string }> };
export function generateStaticParams() {
  return [...Object.keys(helpTopics), "contact"].map((topic) => ({ topic }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topic } = await params;
  const page = isCareTopic(topic) ? await getPublishedCarePage(topic) : undefined;
  return { title: page?.title ?? "Customer care", description: page?.description };
}
export default async function HelpPage({ params }: Props) {
  const { topic } = await params;
  if (topic === "contact") redirect("/contact");
  if (!isCareTopic(topic)) notFound();
  const page = await getPublishedCarePage(topic);
  return (
    <main id="main-content" className="care-page">
      <header className="editorial-heading"><Container><p className="eyebrow">{brand.name.toUpperCase()} / CUSTOMER CARE</p><h1>{page.title}</h1>{page.description && <p>{page.description}</p>}</Container></header>
      <Container className="care-layout">
        <aside className="care-sidebar">
          <nav aria-label="Customer care pages"><p className="eyebrow">HOW CAN WE HELP?</p>{helpNavigation.map(({ topic: id, label }) => <Link key={id} href={`/help/${id}`} aria-current={topic === id ? "page" : undefined}>{label}<ArrowUpRight size={15} /></Link>)}</nav>
          <div className="care-support"><h2>Still have a question?</h2><p>Talk to our team about your order or the right shuttle for your hall.</p><Link className="text-link" href="/contact">Contact us <ArrowUpRight size={16} /></Link></div>
        </aside>
        <div className="care-content">
          {topic !== "faq" && <details className="care-policy-index"><summary>On this page <Plus size={16} aria-hidden="true" /></summary><nav className="care-contents" aria-label="On this page">{page.sections.filter(section => section.title).map(section => <a key={section.id} href={`#${section.id}`}>{section.title}</a>)}</nav></details>}
          {page.sections.map((section, index) => topic === "faq" ? (
            <details className="care-question" key={section.id} open={index === 0}><summary>{section.title}<Plus size={18} aria-hidden="true" /></summary><div>{section.paragraphs?.map((text,i) => <p key={i} style={{whiteSpace:"pre-line"}}>{text}</p>)}{section.items && <ul>{section.items.map((text,i)=><li key={i}>{text}</li>)}</ul>}</div></details>
          ) : (
            <section className="care-section" id={section.id} key={section.id}><span className="care-number">{String(index + 1).padStart(2, "0")}</span>{section.title && <h2>{section.title}</h2>}{section.paragraphs?.map((text,i) => <p key={i} style={{whiteSpace:"pre-line"}}>{text}</p>)}{section.items && <ul>{section.items.map(text => <li key={text}>{text}</li>)}</ul>}</section>
          ))}
          <div className="care-contact-note"><p>Need help with a specific order?</p><a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail} <ArrowUpRight size={15} /></a>{brand.phones.slice(0, 1).map(phone => <a key={phone.tel} href={`tel:${phone.tel}`}>{phone.label}</a>)}</div>
        </div>
      </Container>
    </main>
  );
}
