import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Menu, Plus, Search, LayoutDashboard, CalendarDays, Clapperboard, Share2, TrendingUp, Wrench, Library, Globe, Settings, ArrowUpRight, LockKeyhole } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { LOGO } from '@/lib/site';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from '@/components/ui/command';
import { OFFICE_SECTIONS, QUICK_ADD } from '@/lib/office/nav';
import { rowsQuery, INTRO_PENDING, shouldPlayIntro } from '@/lib/office/workspace';
import { Opening } from './Opening';
import { AccountMenu } from './AccountMenu';
import { LiveIndicator } from './LiveIndicator';
const icons={overview:LayoutDashboard,plan:CalendarDays,content:Clapperboard,social:Share2,growth:TrendingUp,equipment:Wrench,resources:Library,website:Globe,settings:Settings};
const searchTables=['tasks','streams','content_projects','ideas','goals','equipment'] as const;
const searchPaths=['/tasks','/plan','/studio','/studio','/growth','/equipment'] as const;
const searchLabels=['Tasks','Streams','Content','Ideas','Goals','Equipment'];
export function OfficeShell({children}:{children:ReactNode}) {
 const [drawer,setDrawer]=useState(false),[quick,setQuick]=useState(false),[search,setSearch]=useState(false),[intro,setIntro]=useState(false),[replaying,setReplaying]=useState(false),[preferences,setPreferences]=useState(false);
 const systemReduce=useReducedMotion();const navigate=useNavigate();const qc=useQueryClient();const path=useLocation({select:l=>l.pathname});
 const {data:settings}=useQuery(rowsQuery('office_settings'));
 const reduce=!!systemReduce||!!settings?.[0]?.reduce_motion;
 const closeIntro=useCallback(()=>{setIntro(false);setReplaying(false)},[]);
 useEffect(()=>{if(!settings)return;const pending=sessionStorage.getItem(INTRO_PENDING)==='1';sessionStorage.removeItem(INTRO_PENDING);if(shouldPlayIntro(pending,settings[0]?.play_opening??true,reduce))setIntro(true)},[settings,reduce]);
 useEffect(()=>{setDrawer(false)},[path]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setSearch(s=>!s)}};const replay=()=>{setReplaying(true);setIntro(true)};const quickAdd=()=>setQuick(true);window.addEventListener('office-quick-add',quickAdd);window.addEventListener('keydown',key);window.addEventListener('office-replay',replay);return()=>{window.removeEventListener('keydown',key);window.removeEventListener('office-replay',replay);window.removeEventListener('office-quick-add',quickAdd)}},[]);
 async function lock(){await qc.cancelQueries();qc.clear();await supabase.auth.signOut();await navigate({to:'/office',replace:true})}
 const nav=<nav aria-label="Office navigation" className="office-tabs max-lg:flex-col">{OFFICE_SECTIONS.map(item=>{const Icon=icons[item.icon];const active=path===item.to||(item.to==='/plan'&&path==='/tasks');return <Link key={item.to} to={item.to} search={{}} className="office-tab" data-active={active} aria-current={active?'page':undefined}><Icon/><span>{item.label}</span></Link>})}</nav>;
 return <div className="office min-h-screen" data-reduce-motion={reduce}>
 <header className="border-b border-line bg-navigation">
 <div className="mx-auto grid min-h-20 max-w-[1600px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 md:px-10">
 <div className="flex min-w-0 items-center gap-3"><Button variant="ghost" size="icon" aria-label="Office menu" onClick={()=>setDrawer(true)} className="shrink-0 lg:hidden"><Menu/></Button><Link to="/hq" className="flex min-w-0 items-center gap-3"><img src={LOGO} alt="4TV" className="h-8 w-auto shrink-0"/><span className="min-w-0"><span className="block truncate font-display text-xl font-bold">J4DENTV</span><span className="office-meta hidden text-subtle sm:block">PRIVATE OFFICE</span></span></Link></div>
 <div className="flex shrink-0 items-center gap-2"><Button variant="ghost" size="icon" aria-label="Global search" onClick={()=>setSearch(true)}><Search/></Button><Button variant="outline" onClick={()=>setQuick(true)} aria-label="Quick Add" className="px-2 sm:px-3"><Plus/><span className="hidden sm:inline">Quick Add</span></Button><Link to="/plan" search={{}} className="ml-3 hidden border-l border-line pl-5 md:inline-flex"><LiveIndicator/></Link><AccountMenu lock={lock} settingsOpen={preferences} setSettingsOpen={setPreferences}/></div>
 </div>
 <div className="mx-auto hidden max-w-[1600px] px-10 pb-5 pt-1 lg:block">{nav}</div>
 </header>
 <Dialog open={drawer} onOpenChange={setDrawer}><DialogContent className="office inset-y-0 left-0 top-0 h-dvh max-w-xs translate-x-0 translate-y-0 overflow-y-auto rounded-none bg-navigation p-6"><DialogTitle className="office-h">PRIVATE OFFICE</DialogTitle>{nav}<Button asChild variant="ghost"><Link to="/"><ArrowUpRight/>Public website</Link></Button><Button variant="ghost" onClick={lock}><LockKeyhole/>Lock Office</Button></DialogContent></Dialog>
 <main className="mx-auto max-w-[1600px] px-5 py-9 md:px-10 md:py-10"><motion.div key={path} initial={reduce?false:{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{duration:.22}}>{children}</motion.div></main>
 <footer className="mx-auto flex max-w-[1600px] items-center justify-between border-t border-line px-5 py-6 md:px-10"><span className="office-meta text-subtle">J4DENTV / THE PRIVATE OFFICE</span><Button asChild variant="ghost" size="sm"><Link to="/">Public website<ArrowUpRight/></Link></Button></footer>
 <Dialog open={quick} onOpenChange={setQuick}><DialogContent className="office max-w-lg"><DialogTitle className="office-h">QUICK ADD.</DialogTitle><div className="mt-4 grid gap-2 sm:grid-cols-2">{QUICK_ADD.map(q=><Button asChild variant="outline" key={q.type} className="h-14 justify-start"><Link to={q.to} search={{new:q.type}} onClick={()=>setQuick(false)}><Plus/>New {q.label.toLowerCase()}</Link></Button>)}</div></DialogContent></Dialog>
 <Dialog open={search} onOpenChange={setSearch}><DialogContent className="office p-0"><DialogTitle className="sr-only">Global search</DialogTitle><OfficeSearch close={()=>setSearch(false)} enabled={search}/></DialogContent></Dialog>
 <AnimatePresence>{intro&&<Opening close={closeIntro} replay={replaying}/>}</AnimatePresence>
 </div>;
}
function OfficeSearch({close,enabled}:{close:()=>void;enabled:boolean}) {
 return <Command><CommandInput placeholder="Search the Office…"/><CommandList><CommandEmpty>No matching records.</CommandEmpty>{searchTables.map((table,i)=><SearchGroup key={table} table={table} index={i} enabled={enabled} close={close}/>)}</CommandList></Command>;
}
function SearchGroup({table,index,enabled,close}:{table:(typeof searchTables)[number];index:number;enabled:boolean;close:()=>void}) {
 const {data,isError}=useQuery({...rowsQuery(table),enabled});const navigate=useNavigate();const to=searchPaths[index];
 return <CommandGroup heading={searchLabels[index]}>{isError&&<p className="p-3 text-sm text-muted-foreground">Could not load {searchLabels[index]?.toLowerCase()}.</p>}{data?.map(row=>{const r=row as unknown as Record<string,unknown>;const label=String(r['title']??r['name']??'Untitled');return <CommandItem key={String(r['id'])} value={`${searchLabels[index]} ${label}`} onSelect={()=>{close();if(to)void navigate({to,search:{new:undefined,open:String(r['id']),view:table==='ideas'?'ideas':undefined}})}}>{label}</CommandItem>})}</CommandGroup>;
}
