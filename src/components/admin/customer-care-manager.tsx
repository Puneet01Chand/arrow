"use client";
import { SaveFeedback } from "./use-deferred-image";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUp, ArrowDown, ArrowUpRight, Plus, Trash2, ChevronDown, CheckCircle2, CircleDot } from "lucide-react";
import { helpNavigation } from "@/data/help";
import { cleanCareContent } from "@/lib/customer-care";
import type { CareTopicId, CarePageRecord, HelpTopic } from "@/types/customer-care";
import { AdminLoading } from "./admin-loading";
import { AdminHeading } from "./admin-heading";
import { useAdminToast } from "./admin-toast";
import "./customer-care-manager.css";
type SectionDraft={id:string;title:string;body:string;bullets:string};
type Draft={title:string;description:string;sections:SectionDraft[]};
type Pages=Record<CareTopicId,CarePageRecord>;
type Drafts=Record<CareTopicId,Draft>;
function toDraft(content:HelpTopic):Draft{return{title:content.title,description:content.description,sections:content.sections.map(s=>({id:s.id,title:s.title,body:(s.paragraphs??[]).join('\n\n'),bullets:(s.items??[]).join('\n')}))};}
function toContent(draft:Draft):HelpTopic{return{title:draft.title,description:draft.description,sections:draft.sections.map(s=>({id:s.id,title:s.title,paragraphs:s.body.split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean),items:s.bullets.split('\n').map(p=>p.trim()).filter(Boolean)}))};}
export function CustomerCareManager(){
  const notify=useAdminToast();
  const[topic,setTopic]=useState<CareTopicId>('faq');
  const[pages,setPages]=useState<Pages|null>(null);
  const[drafts,setDrafts]=useState<Drafts|null>(null);
  const[loading,setLoading]=useState(true);
  const[saving,setSaving]=useState(false);
  const[error,setError]=useState('');
  const[message,setMessage]=useState('');
  const[expandedId,setExpandedId]=useState('');
  const load=useCallback(async(signal?:AbortSignal)=>{
    try{const response=await fetch('/api/admin/customer-care',{cache:'no-store',signal});const body=await response.json();if(!response.ok)throw new Error(body.error||'Customer-care pages could not be loaded.');if(signal?.aborted)return;setError('');setPages(body.pages);setDrafts(Object.fromEntries(helpNavigation.map(({topic})=>[topic,toDraft(body.pages[topic].content)])) as Drafts);}
    catch(failure){if(!signal?.aborted)setError(failure instanceof Error?failure.message:'Customer-care pages could not be loaded.');}
    finally{if(!signal?.aborted)setLoading(false);}
  },[]);
  useEffect(()=>{const controller=new AbortController();const start=window.setTimeout(()=>void load(controller.signal),0);return()=>{window.clearTimeout(start);controller.abort();};},[load]);
  const draft=drafts?.[topic];
  const dirty=!!draft&&!!pages&&JSON.stringify(draft)!==JSON.stringify(toDraft(pages[topic].content));
  function change(update:(draft:Draft)=>Draft){setDrafts(current=>current?{...current,[topic]:update(current[topic])}:current);setError('');setMessage('');}
  function section(id:string,key:keyof Omit<SectionDraft,'id'>,value:string){change(d=>({...d,sections:d.sections.map(s=>s.id===id?{...s,[key]:value}:s)}));}
  function move(index:number,by:number){change(d=>{const sections=[...d.sections];[sections[index],sections[index+by]]=[sections[index+by],sections[index]];return{...d,sections};});}
  function addSection(){const id=`section-${crypto.randomUUID()}`;change(d=>({...d,sections:[...d.sections,{id,title:'',body:'',bullets:''}]}));setExpandedId(id);}
  async function save(event:React.FormEvent){
    event.preventDefault();if(!draft||!pages||saving)return;
    setError('');setMessage('');
    let content:HelpTopic;
    try{content=cleanCareContent(topic,toContent(draft));}catch(failure){setError(failure instanceof Error?failure.message:'Check the page content.');return;}
    setSaving(true);
    try{
      const response=await fetch('/api/admin/customer-care',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({topic,content,expectedRevision:pages[topic].revision})});const body=await response.json();
      if(!response.ok)throw new Error(body.error||'The page could not be saved. Your draft has been kept.');
      const saved:CarePageRecord=body.pages[topic];
      setPages(current=>current?{...current,[topic]:saved}:current);setDrafts(current=>current?{...current,[topic]:toDraft(saved.content)}:current);
      setMessage('Changes saved to Firebase and published on the website.');notify(`${saved.content.title} updated successfully.`);
    }catch(failure){setError(failure instanceof Error?failure.message:'The page could not be saved. Your draft has been kept.');}
    finally{setSaving(false);}
  }
  return<>
    <AdminHeading title="Customer Care" description="Manage the five customer-care pages linked from your website footer." note="Saving publishes this page immediately. Existing wording stays in place until you save changes."/>
    {loading?<AdminLoading kind="editor" label="Loading customer-care pages…"/>:!draft||!pages?<div className="admin-panel"><p className="form-error" role="alert">{error}</p><button type="button" className="button button-outline" onClick={()=>{setLoading(true);setError('');void load();}}>Retry loading</button></div>:<div className="customer-care-admin">
      <nav className="customer-care-tabs" aria-label="Customer care editor pages">{helpNavigation.map(({topic:id,label})=>{const key=id as CareTopicId;const changed=JSON.stringify(drafts![key])!==JSON.stringify(toDraft(pages[key].content));return<button key={id} type="button" aria-pressed={topic===id} disabled={saving} className={topic===id?'active':''} onClick={()=>{setTopic(key);setError('');setMessage('');}}>{label}{changed&&<small>Unsaved</small>}</button>;})}</nav>
      <form className="editor-form admin-panel customer-care-form" onSubmit={save}>
        <div className="panel-heading"><div><p className="admin-kicker">{topic==='faq'?'QUESTIONS & ANSWERS':'POLICY CONTENT'}</p><h2>{helpNavigation.find(p=>p.topic===topic)?.label}</h2><p>{pages[topic].updatedAt?`Last saved ${new Date(pages[topic].updatedAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}`:'Using the existing published content.'}</p></div><Link className="text-link" href={`/help/${topic}`} target="_blank" rel="noopener noreferrer">View live page<ArrowUpRight size={16}/></Link></div>
        <label>Page title<input required maxLength={120} value={draft.title} disabled={saving} onChange={e=>change(d=>({...d,title:e.target.value}))}/></label>
        <label>Page description <small>(optional)</small><textarea rows={2} maxLength={800} value={draft.description} disabled={saving} onChange={e=>change(d=>({...d,description:e.target.value}))}/></label>
        <div className="customer-care-sections">{draft.sections.map((entry,index)=><details className="customer-care-section" key={entry.id} open={index===0||entry.id===expandedId}>
          <summary><span>{String(index+1).padStart(2,'0')}</span><strong>{entry.title||`Section ${index+1}`}</strong><ChevronDown size={17} aria-hidden="true"/></summary>
          <div className="customer-care-section-fields">
            <div className="customer-care-section-actions"><button type="button" className="text-button" disabled={saving||index===0} aria-label={`Move section ${index+1} up`} onClick={()=>move(index,-1)}><ArrowUp size={15}/>Move up</button><button type="button" className="text-button" disabled={saving||index===draft.sections.length-1} aria-label={`Move section ${index+1} down`} onClick={()=>move(index,1)}><ArrowDown size={15}/>Move down</button><button type="button" className="text-button" disabled={saving||draft.sections.length===1} aria-label={`Remove section ${index+1}`} onClick={()=>change(d=>({...d,sections:d.sections.filter(s=>s.id!==entry.id)}))}><Trash2 size={15}/>Remove</button></div>
            <label>{topic==='faq'?'Question':'Section heading'}<input required={topic==='faq'} maxLength={200} value={entry.title} disabled={saving} onChange={e=>section(entry.id,'title',e.target.value)}/></label>
            <label>{topic==='faq'?'Answer':'Paragraphs'}<textarea rows={topic==='faq'?4:7} maxLength={100_000} value={entry.body} disabled={saving} onChange={e=>section(entry.id,'body',e.target.value)}/><small>Separate paragraphs with a blank line. Text is displayed exactly as text, without HTML.</small></label>
            <label>Bullet points <small>(optional)</small><textarea rows={3} maxLength={60_000} value={entry.bullets} disabled={saving} onChange={e=>section(entry.id,'bullets',e.target.value)}/><small>One bullet point per line.</small></label>
          </div>
        </details>)}</div>
        <button type="button" className="button button-outline" disabled={saving||draft.sections.length>=80} onClick={addSection}><Plus size={16}/>{topic==='faq'?'Add question':'Add section'}</button>
        {error&&<p className="customer-care-error" role="alert">{error}</p>}{message&&<p className="form-success" role="status">{message}</p>}
        <SaveFeedback stage={saving?"Saving and publishing page…":""}/>
        <div className="customer-care-actions"><span className="customer-care-save-status" role="status">{dirty?<CircleDot size={17} aria-hidden="true"/>:<CheckCircle2 size={17} aria-hidden="true"/>}{dirty?'Unsaved changes':'All changes saved'}</span><div className="customer-care-action-buttons"><button type="button" className="button button-outline" disabled={saving||!dirty} onClick={()=>{setDrafts(current=>current?{...current,[topic]:toDraft(pages[topic].content)}:current);setError('');setMessage('');}}>Discard changes</button><button type="submit" className="button button-dark" disabled={saving||!dirty}>{saving?'Saving…':'Save & publish'}</button></div></div>
      </form>
    </div>}
  </>;
}
