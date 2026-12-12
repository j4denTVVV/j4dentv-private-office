import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus, Search, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { rowsQuery } from '@/lib/office/workspace';
import { MODULES } from '@/lib/office/fields';
import { useEditor } from './useEditor';
import { Loading, PageHead } from './ui';

export function RecordsWorkspace({moduleKey,create=false,onCreated=()=>{},openId}:{moduleKey:string;create?:boolean;onCreated?:()=>void;openId?:string|undefined}) {
 const config=MODULES[moduleKey];
 if(!config)return null;
 return <Records key={moduleKey} config={config} create={create} onCreated={onCreated} openId={openId}/>;
}
function Records({config,create,onCreated,openId}:{config:NonNullable<(typeof MODULES)[string]>;create:boolean;onCreated:()=>void;openId?:string|undefined}) {
 const {data,isPending,isError}=useQuery(rowsQuery(config.table));
 const editor=useEditor(config.table,config.fields,config.noun,config.defaults);
 const [search,setSearch]=useState('');
 useEffect(()=>{if(openId&&data){const row=data.find(r=>(r as unknown as {id:string}).id===openId);if(row){editor.edit(row as unknown as Record<string,unknown>);onCreated();}}},[openId,data]);
 // useNewParam preserves Quick Add without embedding draft data in URLs.
 useNewParam(create?'create':undefined,()=>editor.create(),onCreated);
 const records=(data??[]).map(row=>row as unknown as Record<string,unknown>).filter(r=>String(r['title']??r['name']??r['metric']??r['week_start']??'').toLowerCase().includes(search.toLowerCase()));
 return <>
 <PageHead label="J4DENTV / PRIVATE OFFICE" title={`${config.title.toUpperCase()}.`} aside={<Button onClick={()=>editor.create()}><Plus/>New {config.noun.toLowerCase()}</Button>}/>
 <div className="mb-6 flex items-center justify-between gap-4"><p className="office-meta text-subtle">{isPending?'LOADING':`${records.length} RECORDS`}</p><label className="relative max-w-xs"><Search className="absolute left-3 top-3 h-4 w-4 text-subtle"/><input aria-label={`Search ${config.title}`} placeholder="Search records" className="oi h-10 pl-10" value={search} onChange={e=>setSearch(e.target.value)}/></label></div>
 {isPending?<Loading/>:isError?<p role="alert" className="py-8 text-muted-foreground">Could not load these records. Refresh to try again.</p>:records.length?<div className="divide-y divide-line border-y border-line">{records.map(r=><div key={String(r['id'])} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-5">
 <div className="min-w-0"><p className="break-words text-base font-medium">{String(r['title']??r['name']??r['metric']??r['week_start']??'Untitled')}</p><p className="office-meta mt-2 break-words text-subtle">{[r['status']??r['stage'],r['platform']??r['category'],r['stream_date']??r['due_date']??r['deadline']??r['recorded_on']].filter(Boolean).join(' / ')}</p>{typeof r['description']==='string'&&r['description']&&<p className="mt-2 text-sm text-muted-foreground">{r['description']}</p>}</div>
 <Button variant="ghost" size="icon" aria-label={`Edit ${String(r['title']??r['name']??config.noun)}`} onClick={()=>editor.edit(r)}><Pencil/></Button>
 </div>)}</div>:<div className="border-y border-line py-12"><p className="text-muted-foreground">{search?'No matching records.':`No ${config.title.toLowerCase()} yet.`}</p><Button variant="outline" className="mt-5" onClick={()=>editor.create()}><Plus/>New {config.noun.toLowerCase()}</Button></div>}
 {config.table==='equipment'&&<div className="mt-8"><EquipmentTotals rows={data??[]}/><a className="mt-5 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground" href="https://www.amazon.co.uk/s?k=streaming+equipment" target="_blank" rel="noreferrer">Search Amazon UK<ArrowUpRight className="h-4 w-4"/></a></div>}
 {editor.dialog}
 </>;
}
import { useNewParam } from './ui';
function EquipmentTotals({rows}:{rows:unknown[]}) {
 const records=rows as {status:string;currency:string;price_gbp:number|null}[];
 return <div className="grid gap-4 sm:grid-cols-3">{['owned','wishlist','ordered'].map(status=>{const matching=records.filter(r=>r.status===status);const known=matching.filter(r=>r.currency==='GBP'&&r.price_gbp!==null);const total=known.reduce((s,r)=>s+(r.price_gbp??0),0);return <div key={status} className="office-stat"><p className="office-meta text-subtle">{status.toUpperCase()} / GBP</p><p className="office-number mt-3">{new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',maximumFractionDigits:0}).format(total)}</p>{known.length<matching.length&&<p className="mt-2 text-xs text-muted-foreground">Some prices missing or in another currency</p>}</div>;})}</div>;
}
