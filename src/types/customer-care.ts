export const careTopicIds = ["faq", "shipping", "returns", "privacy", "terms"] as const;
export type CareTopicId = typeof careTopicIds[number];
export interface HelpSection { id: string; title: string; paragraphs?: string[]; items?: string[] }
export interface HelpTopic { title: string; description: string; sections: HelpSection[] }
export interface CarePageRecord { content: HelpTopic; revision: string; updatedAt: string }
export type CarePages = Partial<Record<CareTopicId, CarePageRecord>>;
export function isCareTopic(value: unknown): value is CareTopicId { return typeof value === "string" && (careTopicIds as readonly string[]).includes(value); }
