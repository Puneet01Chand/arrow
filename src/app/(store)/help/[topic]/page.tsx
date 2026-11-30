import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getPublishedCarePage } from "@/lib/firebase-customer-care";
import { isCareTopic } from "@/types/customer-care";
import { helpNavigation, helpTopics } from "@/data/help";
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

// Help topics: the FAQ as folding questions, the policies as numbered
// sections with an index beside them. The text is what the admin publishes
// under Customer care.
export default async function HelpPage({ params }: Props) {
  const { topic } = await params;
  if (topic === "contact") redirect("/contact");
  if (!isCareTopic(topic)) notFound();
  const page = await getPublishedCarePage(topic);
  const faq = topic === "faq";
  const titled = page.sections.filter((section) => section.title);
  return (
    <main id="main-content" className="court page">
      <header className="wrap page-hero" data-enter>
        <p className="eyebrow">HELP</p>
        <h1 className="page-hero__title">{page.title}</h1>
        {page.description && <p className="page-hero__lede">{page.description}</p>}
      </header>

      <div className="wrap help">
        <aside className="help__side">
          <nav aria-label="Help topics" className="help__topics">
            {helpNavigation.map(({ topic: id, label }) => (
              <Link key={id} href={`/help/${id}`} aria-current={topic === id ? "page" : undefined}>
                {label}
              </Link>
            ))}
          </nav>
          {!faq && titled.length > 1 && (
            <nav aria-label="On this page" className="help__index">
              <p className="help__index-title">On this page</p>
              {titled.map((section) => (
                <a key={section.id} href={`#${section.id}`}>
                  {section.title.replace(/:$/, "")}
                </a>
              ))}
            </nav>
          )}
        </aside>

        <div className="help__body">
          {faq ? (
            <div className="folds help__faq">
              {page.sections.map((section, index) => (
                <details key={section.id} open={index === 0}>
                  <summary>{section.title}</summary>
                  <div className="folds__body help__answer">
                    {section.paragraphs?.map((text, i) => (
                      <p key={i}>{text}</p>
                    ))}
                    {section.items && (
                      <ul>
                        {section.items.map((text, i) => (
                          <li key={i}>{text}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </details>
              ))}
            </div>
          ) : (
            page.sections.map((section, index) => (
              <section className="help__section" id={section.id} key={section.id} aria-labelledby={section.title ? `${section.id}-title` : undefined}>
                <span className="help__num" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  {section.title && (
                    <h2 id={`${section.id}-title`} className="help__h2">
                      {section.title.replace(/:$/, "")}
                    </h2>
                  )}
                  {section.paragraphs?.map((text, i) => (
                    <p key={i}>{text}</p>
                  ))}
                  {section.items && (
                    <ul>
                      {section.items.map((text) => (
                        <li key={text}>{text}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            ))
          )}
          <div className="help__more">
            <p className="page-h3">Still have a question?</p>
            <p>Write to us about your order or the right shuttle for your hall.</p>
            <div className="help__more-actions">
              <Link className="btn btn--primary" href="/contact">
                Contact us
              </Link>
              <a className="btn btn--ghost" href={`mailto:${brand.supportEmail}`}>
                {brand.supportEmail}
              </a>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
