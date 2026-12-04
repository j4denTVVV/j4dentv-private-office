import { createContext, useContext, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { officeQuery } from '@/lib/office/personal-queries';
import { recordData, RECORD_FIELDS, CATEGORIES, STATUSES, KIND_LABELS, PROJECT_TEMPLATES, attachments, steps, type OfficeRecord, type RecordKind, type Attachment } from '@/lib/office/personal';
import type { Row, Ins } from '@/lib/office/data';
import type { Json } from '@/integrations/supabase/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Plus, Trash2, Paperclip, Loader2, X } from 'lucide-react';

function usePersonalState() {
 const records=useQuery(officeQuery('office_records')),tasks=useQuery(officeQuery('tasks')),events=useQuery(officeQuery('events')),recent=useQuery(officeQuery('office_recent')),links=useQuery(officeQuery('office_links')),activity=useQuery(officeQuery('activity')),settings=useQuery(officeQuery('office_settings'));
 const qc=useQueryClient();const navigate=useNavigate();
 const [editor,setEditor]=useState<{kind:RecordKind;row?:OfficeRecord;projectId?:string;category?:string}|null>(null);
 const refresh=async()=>{await Promise.all(['office_records','tasks','events','office_recent','office_links','activity','office_settings'].map(t=>qc.invalidateQueries({queryKey:[t]})))};
 async function saveRecord(value:Ins<'office_records'>,id?:string) {
  const request=id?supabase.from('office_records').update(value).eq('id',id).select().single():supabase.from('office_records').insert(value).select().single();
  const {data,error}=await request;if(error)throw error;await refresh();return data;
 }
 async function updateRecord(row:OfficeRecord,patch:Partial<OfficeRecord>) {try{await saveRecord({...patch,kind:row.kind,title:patch.title??row.title},row.id)}catch(e){notifyError(e)}}
 async function deleteRecord(row:OfficeRecord) {
  if(!confirm(`Delete “${row.title}”? Linked records will be kept.`))return;
  try {
   // Unlink first; the existing schema intentionally preserves related work.
   const {error:taskError}=await supabase.from('tasks').update({project_id:null}).eq('project_id',row.id);if(taskError)throw taskError;
   const {error:eventError}=await supabase.from('events').update({project_id:null}).eq('project_id',row.id);if(eventError)throw eventError;
   const {error:focusError}=await supabase.from('focus_sessions').update({project_id:null}).eq('project_id',row.id);if(focusError)throw focusError;
   const {error:recordError}=await supabase.from('office_records').update({project_id:null}).eq('project_id',row.id);if(recordError)throw recordError;
   const {error}=await supabase.from('office_records').delete().eq('id',row.id);if(error)throw error;
   const paths=attachments(row).map(a=>a.path);if(paths.length){const {error:fileError}=await supabase.storage.from('office-files').remove(paths);if(fileError)toast.error('Record deleted; its stored file could not be removed.');}
   setEditor(null);await refresh();toast.success('Deleted');
   return true;
  }catch(e){notifyError(e);return false;}
 }
 async function markRecent(row:OfficeRecord,view='overview') {
  const {error}=await supabase.from('office_recent').upsert({record_id:row.id,view,opened_at:new Date().toISOString()},{onConflict:'owner_id,record_id'});
  if(error)notifyError(error);else await qc.invalidateQueries({queryKey:['office_recent']});
 }
 function openRecord(row:OfficeRecord) {
  void markRecent(row);
  if(row.kind==='project'){void navigate({to:'/projects/$projectId',params:{projectId:row.id}});return;}
  setEditor({kind:row.kind as RecordKind,row});
 }
 function createRecord(kind:RecordKind,projectId?:string,category?:string) {setEditor({kind,...(projectId?{projectId}:{}),...(category?{category}:{})});}
 async function toggleTask(task:Row<'tasks'>) {
  const {error}=await supabase.from('tasks').update({status:task.status==='done'?'todo':'done',completed_at:task.status==='done'?null:new Date().toISOString()}).eq('id',task.id);
  if(error)notifyError(error);else await refresh();
 }
 return {records:records.data??[],tasks:tasks.data??[],events:events.data??[],recent:recent.data??[],links:links.data??[],activity:activity.data??[],settings:settings.data??[],loading:records.isPending||tasks.isPending||events.isPending,error:records.error??tasks.error??events.error,editor,setEditor,refresh,saveRecord,updateRecord,deleteRecord,markRecent,openRecord,createRecord,toggleTask};
}
export function notifyError(e:unknown){toast.error(e instanceof Error?e.message:typeof e==='object'&&e&&'message'in e?String(e.message):'Could not save. Please try again.');}
type PersonalState=ReturnType<typeof usePersonalState>;
const PersonalContext=createContext<PersonalState|null>(null);
export function usePersonal(){const context=useContext(PersonalContext);if(!context)throw new Error('Office provider missing');return context;}
export function PersonalProvider({children}:{children:ReactNode}) {const value=usePersonalState();return <PersonalContext.Provider value={value}>{children}{value.editor&&<OfficeRecordEditor key={value.editor.row?.id??`${value.editor.kind}-${value.editor.projectId??''}`} />}</PersonalContext.Provider>;}

function OfficeRecordEditor() {
 const office=usePersonal();const state=office.editor;
 const row=state?.row;const kind=state?.kind??'inbox';const data= row?recordData(row):{};
 const [title,setTitle]=useState(row?.title??'');const [body,setBody]=useState(row?.body??'');const [category,setCategory]=useState(row?.category??state?.category??CATEGORIES[kind]?.[0]??'');
 const [status,setStatus]=useState(row?.status??STATUSES[kind]?.[0]??'active');const [tags,setTags]=useState(row?.tags.join(', ')??'');const [due,setDue]=useState(row?.due_date??'');const [project,setProject]=useState(row?.project_id??state?.projectId??'');
 const [extra,setExtra]=useState<Record<string,Json|undefined>>({...data});const [checklist,setChecklist]=useState(row?steps(row):[]);const [pendingFiles,setPendingFiles]=useState<File[]>([]);const [keptFiles,setKeptFiles]=useState<Attachment[]>(row?attachments(row):[]);const [busy,setBusy]=useState(false);const [failure,setFailure]=useState('');
 const [newStep,setNewStep]=useState('');
 const stringValue=(key:string)=>typeof extra[key]==='string'?extra[key] as string:'';
 async function save(e:React.FormEvent) {
  e.preventDefault();if(!title.trim()||busy)return;setBusy(true);setFailure('');const uploaded:Attachment[]=[];
  try {
   const {data:auth,error:authError}=await supabase.auth.getUser();if(authError)throw authError;if(!auth.user)throw new Error('Please sign in again.');
   for(const file of pendingFiles){if(file.size>50*1024*1024)throw new Error('Files must be 50 MB or smaller.');const path=`${auth.user.id}/${crypto.randomUUID()}/${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;const {error}=await supabase.storage.from('office-files').upload(path,file);if(error)throw error;uploaded.push({path,name:file.name,type:file.type,size:file.size});}
   const json:Record<string,Json>={};for(const [key,value]of Object.entries(extra))if(value!==undefined)json[key]=value;
   json['attachments']=[...keptFiles,...uploaded];json['steps']=checklist;
   const saved=await office.saveRecord({title:title.trim(),body,kind,category,status,tags:tags.split(',').map(t=>t.trim()).filter(Boolean),due_date:due||null,project_id:kind==='project'?null:project||null,data:json},row?.id);
   const removed=row?attachments(row).filter(a=>!keptFiles.some(k=>k.path===a.path)):[];
   if(removed.length){const {error}=await supabase.storage.from('office-files').remove(removed.map(a=>a.path));if(error)toast.error('Saved, but an old attachment could not be removed.');}
   office.setEditor(null);toast.success(row?'Changes saved':'Saved');
   if(kind==='project'&&!row)office.openRecord(saved);
  }catch(e){if(uploaded.length)await supabase.storage.from('office-files').remove(uploaded.map(a=>a.path));setFailure(e instanceof Error?e.message:typeof e==='object'&&e&&'message'in e?String(e.message):'Could not save.');}finally{setBusy(false);}
 }
 return <Dialog open onOpenChange={o=>{if(!o&&!busy)office.setEditor(null)}}><DialogContent className="office max-h-[92dvh] max-w-3xl overflow-y-auto bg-surface"><DialogTitle className="text-xl font-semibold">{row?'Edit':'New'} {KIND_LABELS[kind]}</DialogTitle><DialogDescription className="sr-only">Private workspace record</DialogDescription><form onSubmit={save} className="space-y-5">
 {!row&&kind==='project'&&<label className="block text-sm text-muted-foreground">Starting point<select className="oi mt-2 h-10" onChange={e=>{const template=PROJECT_TEMPLATES[Number(e.target.value)];if(template)setChecklist(template.milestones.map(text=>({id:crypto.randomUUID(),text,done:false})))}}>{PROJECT_TEMPLATES.map((t,i)=><option key={t.name} value={i}>{t.name}</option>)}</select></label>}
 <label className="block text-sm text-muted-foreground">{kind==='person'?'Name':'Title'}<input required maxLength={200} autoFocus className="oi mt-2 h-11" value={title} onChange={e=>setTitle(e.target.value)}/></label>
 <label className="block text-sm text-muted-foreground">{kind==='workshop'?'Concept / draft':kind==='person'?'Notes':kind==='playbook'?'Description':'Notes / description'}<textarea className="oi mt-2 min-h-36 py-3" maxLength={100000} value={body} onChange={e=>setBody(e.target.value)}/></label>
 <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm text-muted-foreground">Category<select className="oi mt-2 h-10" value={category} onChange={e=>setCategory(e.target.value)}><option value="">None</option>{Array.from(new Set([...(CATEGORIES[kind]??[]),category].filter(Boolean))).map(c=><option key={c}>{c}</option>)}</select></label><label className="text-sm text-muted-foreground">Status<select className="oi mt-2 h-10" value={status} onChange={e=>setStatus(e.target.value)}>{Array.from(new Set([...(STATUSES[kind]??['active','archived']),status])).map(c=><option key={c}>{c}</option>)}</select></label>
 <label className="text-sm text-muted-foreground">{kind==='person'?'Follow-up date':kind==='review'?'Period starting':'Date / deadline'}<input type="date" className="oi mt-2 h-10" value={due} onChange={e=>setDue(e.target.value)}/></label>
 {kind!=='project'&&<label className="text-sm text-muted-foreground">Project<select className="oi mt-2 h-10" value={project} onChange={e=>setProject(e.target.value)}><option value="">Unlinked</option>{office.records.filter(r=>r.kind==='project').map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label>}
 <label className="text-sm text-muted-foreground sm:col-span-2">Tags<input className="oi mt-2 h-10" value={tags} onChange={e=>setTags(e.target.value)} placeholder="Separated by commas"/></label></div>
 {RECORD_FIELDS[kind]?.map(f=><label key={f.key} className="block text-sm text-muted-foreground">{f.label}{f.multiline?<textarea className="oi mt-2 min-h-24 py-3" value={stringValue(f.key)} onChange={e=>setExtra({...extra,[f.key]:e.target.value})}/>:<input className="oi mt-2 h-10" type={f.key==='url'?'url':'text'} value={stringValue(f.key)} onChange={e=>setExtra({...extra,[f.key]:e.target.value})}/>}</label>)}
 {kind==='workshop'&&<label className="block text-sm text-muted-foreground">Experiment log / versions<textarea className="oi mt-2 min-h-28 py-3" value={stringValue('experiments')} onChange={e=>setExtra({...extra,experiments:e.target.value})}/></label>}
 {(kind==='playbook'||kind==='project')&&<div className="space-y-2"><p className="text-sm font-medium">{kind==='project'?'Milestones':'Steps'}</p>{checklist.map((step,i)=><div key={step.id} className="flex items-center gap-2"><input aria-label={`Complete ${step.text}`} type="checkbox" checked={step.done} onChange={e=>setChecklist(checklist.map(s=>s.id===step.id?{...s,done:e.target.checked}:s))}/><input aria-label={`Step ${i+1}`} className="oi h-10" value={step.text} onChange={e=>setChecklist(checklist.map(s=>s.id===step.id?{...s,text:e.target.value}:s))}/><Button type="button" variant="ghost" size="icon" aria-label={`Remove step ${i+1}`} onClick={()=>setChecklist(checklist.filter(s=>s.id!==step.id))}><X/></Button></div>)}<div className="flex gap-2"><input className="oi h-10" aria-label="New step" placeholder="Add a step…" value={newStep} onChange={e=>setNewStep(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(newStep.trim()){setChecklist([...checklist,{id:crypto.randomUUID(),text:newStep.trim(),done:false}]);setNewStep('')}}}}/><Button type="button" variant="outline" size="icon" aria-label="Add step" disabled={!newStep.trim()} onClick={()=>{setChecklist([...checklist,{id:crypto.randomUUID(),text:newStep.trim(),done:false}]);setNewStep('')}}><Plus/></Button></div></div>}
 <div className="border-t border-line pt-4"><p className="mb-2 text-sm font-medium">Attachments</p>{keptFiles.map(a=><div key={a.path} className="flex items-center justify-between gap-2 py-1 text-sm"><span className="truncate">{a.name}</span><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${a.name}`} onClick={()=>setKeptFiles(keptFiles.filter(k=>k.path!==a.path))}><X/></Button></div>)}{pendingFiles.map((a,i)=><div key={i} className="flex items-center justify-between text-sm"><span className="truncate">{a.name}</span><Button type="button" variant="ghost" size="icon" aria-label={`Remove upload ${a.name}`} onClick={()=>setPendingFiles(pendingFiles.filter((_,j)=>i!==j))}><X/></Button></div>)}<label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted-foreground"><Paperclip className="h-4 w-4"/>Add private files<input type="file" multiple className="sr-only" onChange={e=>{setPendingFiles([...pendingFiles,...Array.from(e.target.files??[])]);e.target.value=''}}/></label></div>
 {failure&&<p role="alert" className="text-sm text-destructive">{failure}</p>}
 <div className="flex justify-between gap-2 border-t border-line pt-4">{row?<Button type="button" disabled={busy} variant="ghost" className="text-destructive" onClick={()=>void office.deleteRecord(row)}><Trash2/>Delete</Button>:<span/>}<div className="flex gap-2"><Button type="button" disabled={busy} variant="ghost" onClick={()=>office.setEditor(null)}>Cancel</Button><Button disabled={busy||!title.trim()} type="submit">{busy?<Loader2 className="animate-spin"/>:null}{busy?'Saving':'Save'}</Button></div></div>
 </form></DialogContent></Dialog>;
}
