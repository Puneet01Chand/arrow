import publishedPolicies from "./published-policies.json";

import type { HelpSection, HelpTopic } from "../types/customer-care";
export type { HelpSection, HelpTopic } from "../types/customer-care";

export const helpNavigation = [
  { topic: "faq", label: "FAQs" },
  { topic: "shipping", label: "Shipping & delivery" },
  { topic: "returns", label: "Returns & refunds" },
  { topic: "privacy", label: "Privacy policy" },
  { topic: "terms", label: "Terms & conditions" },
];

// Starter policies for review before launch (src/data/published-policies.json).
// Each "Label: text" block becomes a titled section. Admin → Customer Care
// edits and publishes these pages once the store is live.
function publishedSections(blocks: string[]): HelpSection[] {
  const sections: HelpSection[] = [];
  for (const block of blocks) {
    const label = block.match(/^([^:\n]{2,95})\s*:\s*/);
    const contactLine = /^(E-mail id|Phone)\s*:/.test(block);
    if (label && !contactLine) {
      sections.push({
        id: `section-${sections.length + 1}`,
        title: `${label[1].trim()}:`,
        paragraphs: [block.slice(label[0].length)],
      });
    } else if (block === "Shipping Policy") {
      sections.push({ id: "shipping-policy", title: block, paragraphs: [] });
    } else {
      if (!sections.length) sections.push({ id: "introduction", title: "", paragraphs: [] });
      sections[sections.length - 1].paragraphs!.push(block);
    }
  }
  return sections;
}

export const helpTopics: Record<string, HelpTopic> = {
  faq: {
    title: publishedPolicies.faq.title,
    description: publishedPolicies.faq.description,
    sections: publishedPolicies.faq.questions.map((entry, index) => ({
      id: `question-${index + 1}`,
      title: entry.question,
      paragraphs: [entry.answer],
    })),
  },
  shipping: { title: "Shipping policy", description: "", sections: publishedSections(publishedPolicies.shipping.blocks) },
  returns: { title: "Refund policy", description: "", sections: publishedSections(publishedPolicies.returns.blocks) },
  privacy: { title: "Privacy policy", description: "", sections: publishedSections(publishedPolicies.privacy.blocks) },
  terms: { title: "Terms & conditions", description: "", sections: publishedSections(publishedPolicies.terms.blocks) },
};
