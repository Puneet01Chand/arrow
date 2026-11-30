import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { helpTopics } from "@/data/help";
import { getWorkspace, transactWorkspace } from "./firebase-workspace";
import { updateCarePage } from "./customer-care";
import { careTopicIds, type CareTopicId, type CarePageRecord } from "@/types/customer-care";
import { randomUUID } from "node:crypto";
export async function getCareEditorPages() {
  const stored=(await getWorkspace()).customerCare??{};
  return Object.fromEntries(careTopicIds.map(topic=>[topic,stored[topic]??{content:helpTopics[topic],revision:'initial',updatedAt:''}])) as Record<CareTopicId,CarePageRecord>;
}
export async function saveCarePage(input:unknown) {
  const revision=randomUUID(),updatedAt=new Date().toISOString();
  const{data}=await transactWorkspace(current=>({data:{...current,customerCare:updateCarePage(current.customerCare??{},input,revision,updatedAt)},result:null}));
  return data.customerCare!;
}
// Local design previews without Firebase (NEXT_PUBLIC_STARTER_CATALOGUE=1, as for
// the shop) show the starter policies. Never active in production.
const starterPreview=process.env.NODE_ENV==='development'&&process.env.NEXT_PUBLIC_STARTER_CATALOGUE==='1';
export const getPublishedCarePage=cache(async(topic:CareTopicId)=>{
  await connection();
  try {
    const saved=(await getWorkspace()).customerCare?.[topic];
    return saved?.content??helpTopics[topic];
  } catch(error) {
    if(starterPreview)return helpTopics[topic];
    throw error;
  }
});
