import type { Row } from './data';
import type { Json } from '@/integrations/supabase/types';
import { addDays, todayLondon } from './time';

export type OfficeRecord = Row<'office_records'>;
export type RecordKind = 'inbox' | 'project' | 'workshop' | 'person' | 'library' | 'playbook' | 'review' | 'note' | 'milestone';
export type Attachment = { path: string; name: string; type: string; size: number };
export type ChecklistStep = { id: string; text: string; done: boolean };
export function recordData(row: { data: Json }): Record<string, Json | undefined> {
 return row.data && typeof row.data === 'object' && !Array.isArray(row.data) ? row.data : {};
}
export function textData(row: { data: Json }, key: string): string {
 const value = recordData(row)[key]; return typeof value === 'string' ? value : '';
}
export function attachments(row: { data: Json }): Attachment[] {
 const value = recordData(row)['attachments'];
 if (!Array.isArray(value)) return [];
 return value.flatMap(x => x && typeof x === 'object' && !Array.isArray(x) && typeof x['path'] === 'string' && typeof x['name'] === 'string' ? [{path:x['path'],name:x['name'],type:typeof x['type']==='string'?x['type']:'',size:typeof x['size']==='number'?x['size']:0}] : []);
}
export function steps(row: { data: Json }): ChecklistStep[] {
 const value = recordData(row)['steps'];
 if (!Array.isArray(value)) return [];
 return value.flatMap(x => x && typeof x === 'object' && !Array.isArray(x) && typeof x['id'] === 'string' && typeof x['text'] === 'string' ? [{id:x['id'],text:x['text'],done:x['done']===true}] : []);
}
export function safeUrl(value: string): string | null {
 try { const url=new URL(value); return ['https:','http:'].includes(url.protocol) ? url.href : null; } catch { return null; }
}
export function projectProgress(tasks: Pick<Row<'tasks'>, 'status'>[], milestones: Pick<OfficeRecord,'status'>[]): number | null {
 const total=tasks.length+milestones.length; if (!total) return null;
 return Math.round((tasks.filter(t=>t.status==='done').length+milestones.filter(m=>m.status==='done').length)/total*100);
}
export function calendarDays(month: string): string[] {
 const first=month.slice(0,7)+'-01'; const day=new Date(first+'T00:00:00Z').getUTCDay();
 const start=addDays(first,-((day+6)%7)); return Array.from({length:42},(_,i)=>addDays(start,i));
}
export function filterRecords(rows: OfficeRecord[], query: string, category: string, status: string) {
 const q=query.trim().toLowerCase();
 return rows.filter(r=>(!q||`${r.title} ${r.body} ${r.tags.join(' ')}`.toLowerCase().includes(q))&&(category==='all'||r.category===category)&&(status==='all'||r.status===status));
}
export function priorities(tasks: Row<'tasks'>[], today=todayLondon()) {
 return tasks.filter(t=>t.status!=='done').sort((a,b)=> {
  const urgency=(t:Row<'tasks'>)=>(t.due_date&&t.due_date<=today?0:1);
  const rank=(s:string)=>s==='high'?0:s==='medium'?1:2;
  return urgency(a)-urgency(b)||rank(a.priority)-rank(b.priority)||(a.due_date??'9999').localeCompare(b.due_date??'9999');
 });
}
export const RECORD_PATHS = {inbox:'/inbox',project:'/projects',workshop:'/workshop',person:'/people',library:'/library',playbook:'/playbooks',review:'/review',note:'/library',milestone:'/projects'} as const;
export const KIND_LABELS: Record<RecordKind,string>={inbox:'capture',project:'project',workshop:'concept',person:'person',library:'resource',playbook:'playbook',review:'review',note:'note',milestone:'milestone'};
export const RECORD_FIELDS: Partial<Record<RecordKind,{key:string;label:string;multiline?:boolean}[]>> = {
 project:[{key:'objectives',label:'Objectives',multiline:true}],
 workshop:[{key:'outcome',label:'Intended outcome'},{key:'audience',label:'Audience'},{key:'direction',label:'Visual direction'},{key:'references',label:'References',multiline:true},{key:'execution',label:'Execution notes',multiline:true}],
 person:[{key:'username',label:'Username'},{key:'platform',label:'Platform'},{key:'contact',label:'Contact details'},{key:'relationship',label:'How you know each other'},{key:'conversations',label:'Previous conversations',multiline:true},{key:'opportunities',label:'Opportunities',multiline:true}],
 library:[{key:'url',label:'Link'},{key:'collection',label:'Collection'}],
 playbook:[{key:'resources',label:'Related resources',multiline:true}],
 review:[{key:'completed',label:'What you completed',multiline:true},{key:'unfinished',label:'What is still open',multiline:true},{key:'wins',label:'What went well',multiline:true},{key:'improve',label:'What needs improving',multiline:true},{key:'learned',label:'What you learned',multiline:true},{key:'decisions',label:'Important decisions',multiline:true},{key:'priorities',label:'Next priorities',multiline:true}],
};
export const CATEGORIES: Partial<Record<RecordKind,string[]>>={inbox:['Idea','Note','Task','Link','Reference','Image','File','Reminder','Research'],project:['Personal','Creative','Website','Business','Learning','Other'],workshop:['Concept','Experiment','Writing','Inspiration'],library:['Document','Photograph','Video','Image','Reference','Link','Template','Note','File'],review:['Weekly','Monthly'],person:['Friend','Work','Community','Other']};
export const STATUSES: Partial<Record<RecordKind,string[]>>={project:['active','planned','paused','done','archived'],workshop:['rough','developing','ready','archived'],inbox:['active','archived'],milestone:['active','done'],person:['active','archived'],library:['active','archived'],playbook:['active','archived'],review:['draft','complete']};
export const PROJECT_TEMPLATES = [
 {name:'Blank project',body:'',objectives:'',milestones:[]},
 {name:'Creative project',body:'',objectives:'',milestones:['Explore the idea','Develop a first version','Review and refine','Finish']},
 {name:'Personal plan',body:'',objectives:'',milestones:['Define the outcome','Choose the next steps','Review progress']},
] as const;
