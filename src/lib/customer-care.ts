import { CatalogueError } from "./cloud-catalogue";
import { isCareTopic, type CarePages, type CareTopicId, type HelpTopic, type HelpSection } from "../types/customer-care";
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
function text(value: unknown, max: number, required = false): value is string { return typeof value === "string" && value.length <= max && (!required || !!value.trim()); }
function lines(value: unknown, maxLength: number): string[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > 80 || !value.every(v=>text(v,maxLength,true))) throw new CatalogueError("Use up to 80 non-empty paragraphs or bullet points in each section.");
  return value.map(v=>v.trim());
}
export function cleanCareContent(topic: CareTopicId, value: unknown): HelpTopic {
  if (!isCareTopic(topic) || !record(value) || !text(value.title,120,true) || !text(value.description,800) || !Array.isArray(value.sections) || !value.sections.length || value.sections.length>80) throw new CatalogueError("Enter a page title, an optional description, and between 1 and 80 sections.");
  const sections: HelpSection[] = value.sections.map((section,index)=>{
    if (!record(section) || !text(section.id,80,true) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(section.id) || !text(section.title,200,topic==='faq')) throw new CatalogueError(`Check the heading for section ${index+1}. FAQ questions cannot be empty.`);
    const paragraphs=lines(section.paragraphs,10_000), items=lines(section.items,3000);
    if(!section.title.trim()&&!paragraphs.length&&!items.length) throw new CatalogueError(`Section ${index+1} is empty. Add text or remove it.`);
    if(topic==='faq'&&!paragraphs.length&&!items.length) throw new CatalogueError(`Add an answer for question ${index+1}.`);
    return{id:section.id,title:section.title.trim(),...(paragraphs.length?{paragraphs}:{}),...(items.length?{items}:{})};
  });
  if(new Set(sections.map(s=>s.id)).size!==sections.length) throw new CatalogueError("Each section must have a unique identifier.");
  if(!sections.some(s=>s.paragraphs?.length||s.items?.length)) throw new CatalogueError("Add some page content before saving.");
  const result={title:value.title.trim(),description:value.description.trim(),sections};
  if(JSON.stringify(result).length>150_000) throw new CatalogueError("This page is too long. Keep its content below 150,000 characters.",413);
  return result;
}
export function readCarePages(value: unknown): CarePages {
  if(value===undefined||value===null)return{};
  if(!record(value)) throw new CatalogueError("The saved customer-care data is invalid.",502);
  const pages:CarePages={};
  for(const[topic,page]of Object.entries(value)){
    if(!isCareTopic(topic)||!record(page)||!text(page.revision,80,true)||!text(page.updatedAt,40,true)||!Number.isFinite(Date.parse(page.updatedAt))) throw new CatalogueError("The saved customer-care data is invalid.",502);
    pages[topic]={content:cleanCareContent(topic,page.content),revision:page.revision,updatedAt:page.updatedAt};
  }
  return pages;
}
export function updateCarePage(pages:CarePages,input:unknown,revision:string,updatedAt:string):CarePages {
  if(!record(input)||!isCareTopic(input.topic))throw new CatalogueError("Choose one of the five customer-care pages.");
  if(input.expectedRevision!==(pages[input.topic]?.revision??'initial'))throw new CatalogueError("This page was changed by another administrator. Reload the saved page before trying again. Your draft has been kept.",409);
  return{...pages,[input.topic]:{content:cleanCareContent(input.topic,input.content),revision,updatedAt}};
}
