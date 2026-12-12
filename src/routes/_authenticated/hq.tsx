import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight, Check, Pencil, Plus, Radio, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { tasksQuery } from "@/lib/office/queries";
import { rowsQuery } from "@/lib/office/workspace";
import { db, useTable, type Row } from "@/lib/office/data";
import { getLiveStatus } from "@/lib/twitch.functions";
import { supabase } from "@/integrations/supabase/client";
import { Stagger } from "@/components/office/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { OverviewStats, DailySchedule, GrowthSnapshot, WorkSnapshot } from "@/components/office/OverviewSummary";
import { LiveIndicator, useOfficeLive } from "@/components/office/LiveIndicator";
import { openPriorities, onAirSegments } from "@/lib/office/home";

export const Route = createFileRoute("/_authenticated/hq")({
  loader: ({ context }) => context.queryClient.ensureQueryData(tasksQuery),
  head: () => ({
    meta: [
      { title: "Office Control — The Private Office" },
      { name: "description", content: "J4denTV's private command centre." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Office Control — J4denTV Private Office" },
      { property: "og:description", content: "Private workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Hq,
});

const STATUS = { upcoming: "Upcoming", in_progress: "In progress", completed: "Completed" } as const;
type SegStatus = keyof typeof STATUS;

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/London" }).format(new Date()));
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
function elapsed(iso: string, now: number) {
  const m = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}
const london = (iso: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" }).format(new Date(iso));

function Hq() {
 const {data:tasks}=useSuspenseQuery(tasksQuery);const open=openPriorities(tasks);
 const [date,setDate]=useState('');useEffect(()=>setDate(new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Europe/London'}).format(new Date())),[]);
 return <div>
  <header className="mb-8 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4"><div className="min-w-0"><p className="office-meta text-subtle">J4DENTV / PRIVATE OFFICE</p><h1 className="office-title mt-3">OFFICE CONTROL.</h1><p className="mt-4 text-muted-foreground">Everything behind the content.</p></div><div className="text-right"><p className="office-meta mb-4 hidden text-subtle md:block">{date}</p><Button variant="outline" onClick={()=>window.dispatchEvent(new Event('office-quick-add'))}><Plus/><span className="hidden sm:inline">Quick Add</span></Button></div></header>
  <OverviewStats/>
  <div className="my-7 flex flex-wrap gap-2">{[{label:'Plan stream',to:'/plan',type:'stream'},{label:'New content',to:'/studio',type:'content'},{label:'Add task',to:'/tasks',type:'Task'},{label:'Add idea',to:'/studio',type:'idea'},{label:'Update goal',to:'/growth',type:'goal'},{label:'Add equipment',to:'/equipment',type:'equipment'}].map(a=><Button asChild key={a.label} variant="outline" size="sm"><Link to={a.to} search={{new:a.type}}><Plus/>{a.label}</Link></Button>)}</div>
  <div className="office-grid"><div className="min-w-0"><DailySchedule/><RunOfShow/><WorkSnapshot/></div><div className="min-w-0"><LivePanel/><ActivityPanel tasks={open}/><TaskPanel open={open} done={tasks.length-open.length}/><GrowthSnapshot/></div></div>
 </div>;
}

function Panel({ title, action, children, className = "" }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <section className={`office-home-section ${className}`}>
    <div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-base font-semibold">{title}</h2>{action}</div>{children}
  </section>;
}

const useLive = useOfficeLive;

export function LivePanel() {
  const { data, isLoading, isError } = useLive();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t); }, []);
  const state = isError ? "unavailable" : data?.state;
  const link = <a href="https://www.twitch.tv/j4denTV" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">twitch.tv/j4denTV <ArrowUpRight className="h-4 w-4" /></a>;
  return <Panel title="Stream status" action={link} className="relative overflow-hidden">
    {isLoading ? <p className="text-muted-foreground">Checking Twitch…</p> : state === "live" && data?.state === "live" ? <div>
      <span className="inline-flex items-center gap-2 rounded-full bg-live/15 px-3 py-1 text-sm font-semibold text-live"><LiveIndicator /> · {elapsed(data.startedAt, now)}</span>
      <p className="mt-4 break-words text-2xl font-semibold">{data.title || "Untitled stream"}</p>
      {data.game && <p className="mt-1 text-muted-foreground">{data.game}</p>}
    </div> : state === "offline" && data?.state === "offline" ? <div>
      <span className="inline-flex items-center gap-2 rounded-full bg-elevated px-3 py-1 text-sm font-semibold text-muted-foreground"><span className="h-2 w-2 rounded-full bg-subtle" />OFFLINE</span>
      {data.next ? <><p className="mt-4 text-sm text-muted-foreground">Next on the Twitch schedule</p><p className="mt-1 break-words text-2xl font-semibold">{data.next.title || "Scheduled stream"}</p><p className="mt-1 text-muted-foreground">{london(data.next.start)}{data.next.category ? ` · ${data.next.category}` : ""}</p></>
        : <p className="mt-4 text-muted-foreground">No stream is scheduled on Twitch. Prepare your run of show below.</p>}
    </div> : <div>
      <span className="inline-flex items-center gap-2 rounded-full bg-elevated px-3 py-1 text-sm font-semibold text-muted-foreground"><Radio className="h-4 w-4" />LIVE STATUS UNAVAILABLE</span>
      <p className="mt-4 text-muted-foreground">Twitch couldn't be reached right now. This will retry automatically.</p>
    </div>}
  </Panel>;
}

type Settings = Row<"office_settings">;
function ActivityPanel({ tasks }: { tasks: Row<"tasks">[] }) {
  const qc = useQueryClient();
  const { data } = useQuery(rowsQuery("office_settings"));
  const s = data?.[0] as Settings | undefined;
  const [edit, setEdit] = useState(false);
  const [text, setText] = useState(""); const [task, setTask] = useState("");
  const [busy, setBusy] = useState(false);
  const linked = tasks.find(t => t.id === s?.current_task_id);
  function start() { setText(s?.current_activity ?? ""); setTask(s?.current_task_id ?? ""); setEdit(true); }
  async function save(clear = false) {
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) { setBusy(false); toast.error("Please sign in again."); return; }
    const { error } = await db.from("office_settings").upsert({ owner_id: u.user.id, current_activity: clear ? null : text.trim() || null, current_task_id: clear ? null : task || null, activity_updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["office_settings"] }); setEdit(false);
  }
  return <Panel title="Working on" action={!edit && <Button size="sm" variant="ghost" onClick={start}><Pencil />{s?.current_activity ? "Update" : "Set"}</Button>}>
    {edit ? <form onSubmit={e => { e.preventDefault(); save(); }} className="space-y-3">
      <input autoFocus aria-label="Current activity" className="oi h-11" placeholder="e.g. Editing Friday's highlights" value={text} onChange={e => setText(e.target.value)} />
      <select aria-label="Linked task" className="oi h-11" value={task} onChange={e => setTask(e.target.value)}><option value="">No linked task</option>{tasks.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}</select>
      <div className="flex flex-wrap gap-2"><Button type="submit" size="sm" disabled={busy}>Save</Button><Button type="button" size="sm" variant="ghost" onClick={() => setEdit(false)}>Cancel</Button>{s?.current_activity && <Button type="button" size="sm" variant="ghost" onClick={() => save(true)}>Clear</Button>}</div>
    </form> : s?.current_activity || linked ? <div>
      <p className="break-words text-2xl font-semibold">{s?.current_activity ?? linked?.title}</p>
      {linked && <Link to="/tasks" search={{}} className="mt-3 inline-flex items-center gap-2 rounded-md bg-elevated px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"><Check className="h-4 w-4 text-champagne" />{linked.title}</Link>}
      {s?.activity_updated_at && <p className="mt-3 text-xs text-subtle">Updated {london(s.activity_updated_at)}</p>}
    </div> : <Button variant="outline" onClick={start} className="h-auto min-h-20 w-full justify-start whitespace-normal text-left text-muted-foreground"><Plus/>Set your current activity</Button>}
  </Panel>;
}

type Seg = Row<"stream_segments">;
export function RunOfShow() {
  const qc = useQueryClient();
  const live = useLive().data?.state === "live";
  const { data: streams } = useQuery(rowsQuery("streams"));
  const { data: segs } = useQuery(rowsQuery("stream_segments"));
  const stream = (streams ?? []).filter(s => !s.is_template && !["done", "completed", "cancelled"].includes(s.status)).sort((a, b) => (a.stream_date ?? "9").localeCompare(b.stream_date ?? "9"))[0];
  const list = (segs ?? []).filter(s => s.stream_id === stream?.id).sort((a, b) => a.position - b.position);
  const segT = useTable("stream_segments"); const strT = useTable("streams");
  const [form, setForm] = useState<Partial<Seg> | null>(null);
  const [plan, setPlan] = useState<{ title: string; date: string; time: string } | null>(null);
  const { current, next } = onAirSegments(list, live);

  async function ensureStream() {
    if (stream) return stream.id;
    const r = await strT.insert.mutateAsync({ title: "Next stream", platform: "Twitch", status: "planned" });
    return r[0]?.id;
  }
  async function saveSeg(e: React.FormEvent) {
    e.preventDefault(); if (!form?.name?.trim()) return;
    const v = { name: form.name.trim(), description: form.description || null, duration_min: Number(form.duration_min) || 0, planned_start: form.planned_start || null, status: form.status ?? "upcoming" };
    if (form.id) await segT.update.mutateAsync({ id: form.id, ...v });
    else { const sid = await ensureStream(); if (!sid) return; await segT.insert.mutateAsync({ ...v, stream_id: sid, position: (list.at(-1)?.position ?? -1) + 1 }); }
    setForm(null);
  }
  async function move(i: number, d: -1 | 1) {
    const a = list[i], b = list[i + d]; if (!a || !b) return;
    const results = await Promise.all([db.from("stream_segments").update({ position: b.position }).eq("id", a.id), db.from("stream_segments").update({ position: a.position === b.position ? b.position + d : a.position }).eq("id", b.id)]);
    if (results.some(r => r.error)) { toast.error("Could not reorder segments. Please try again."); }
    qc.invalidateQueries({ queryKey: ["stream_segments"] });
  }
  async function savePlan(e: React.FormEvent) {
    e.preventDefault(); if (!plan) return;
    const v = { title: plan.title.trim() || "Next stream", stream_date: plan.date || null, start_time: plan.time || null };
    if (stream) await strT.update.mutateAsync({ id: stream.id, ...v }); else await strT.insert.mutateAsync({ ...v, platform: "Twitch", status: "planned" });
    setPlan(null);
  }
  const when = stream?.stream_date ? `${new Date(stream.stream_date + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}${stream.start_time ? ` · ${stream.start_time.slice(0, 5)}` : ""}` : "No date set";
  return <Panel title="Run of show" action={<Button size="sm" onClick={() => setForm({ status: "upcoming", duration_min: 15 })}><Plus />Segment</Button>}>
    <Button variant="secondary" onClick={() => setPlan({ title: stream?.title ?? "", date: stream?.stream_date ?? "", time: stream?.start_time?.slice(0, 5) ?? "" })} className="mb-5 flex h-auto w-full items-center justify-between gap-3 rounded-lg bg-elevated px-4 py-3 text-left hover:bg-hover">
      <span className="min-w-0"><span className="block truncate font-medium">{stream?.title ?? "Plan your next stream"}</span><span className="text-sm text-muted-foreground">{stream ? when : "Set a title, date and time"}</span></span><Pencil className="h-4 w-4 shrink-0 text-subtle" />
    </Button>
    {live && (current || next) && <div className="mb-5 grid gap-3 sm:grid-cols-2">
      {current && <div className="rounded-lg border border-champagne/40 p-4"><p className="text-xs font-semibold text-champagne">NOW</p><p className="mt-1 text-lg font-semibold">{current.name}</p></div>}
      {next && <div className="rounded-lg bg-elevated p-4"><p className="text-xs font-semibold text-muted-foreground">UP NEXT</p><p className="mt-1 text-lg font-semibold">{next.name}</p></div>}
    </div>}
    {list.length ? <ol className="space-y-2">{list.map((s, i) => <li key={s.id} className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-3 py-3 ${s.status === "in_progress" ? "bg-elevated" : ""}`}>
      <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-semibold ${s.status === "completed" ? "bg-elevated text-subtle" : s.status === "in_progress" ? "bg-champagne text-background" : "bg-hover text-foreground"}`}>{s.status === "completed" ? <Check className="h-4 w-4" /> : i + 1}</span>
      <div className="min-w-0"><p className={`truncate font-medium ${s.status === "completed" ? "text-subtle line-through" : ""}`}>{s.name}</p><p className="truncate text-sm text-muted-foreground">{[s.planned_start, s.duration_min ? `${s.duration_min} min` : null, s.description].filter(Boolean).join(" · ") || "No details"}</p></div>
      <div className="col-start-2 flex flex-wrap items-center gap-1 sm:col-start-auto">
        <select aria-label={`Status of ${s.name}`} className="oi h-8 w-auto px-2 text-xs" value={s.status} onChange={e => segT.update.mutate({ id: s.id, status: e.target.value })}>{Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <span className="contents">
          <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp /></Button>
          <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Move down" disabled={i === list.length - 1} onClick={() => move(i, 1)}><ArrowDown /></Button>
        </span>
        <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={`Edit ${s.name}`} onClick={() => setForm(s)}><Pencil /></Button>
      </div>
    </li>)}</ol> : <p className="rounded-lg border border-dashed border-line-strong p-5 text-muted-foreground">No segments yet. Add your opener, main game and outro to build the run of show.</p>}

    <Dialog open={!!form} onOpenChange={o => !o && setForm(null)}><DialogContent className="office max-w-md"><DialogTitle className="text-xl font-semibold">{form?.id ? "Edit segment" : "New segment"}</DialogTitle>
      <form onSubmit={saveSeg} className="mt-2 space-y-4">
        <label className="block text-sm">Name<input required autoFocus className="oi mt-2 h-11" value={form?.name ?? ""} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
        <div className="grid grid-cols-2 gap-3"><label className="block text-sm">Start time<input type="time" className="oi mt-2 h-11" value={form?.planned_start ?? ""} onChange={e => setForm({ ...form, planned_start: e.target.value })} /></label><label className="block text-sm">Minutes<input type="number" min={0} className="oi mt-2 h-11" value={form?.duration_min ?? 0} onChange={e => setForm({ ...form, duration_min: Number(e.target.value) })} /></label></div>
        <label className="block text-sm">Description<textarea rows={2} className="oi mt-2 py-2" value={form?.description ?? ""} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
        <label className="block text-sm">Status<select className="oi mt-2 h-11" value={form?.status ?? "upcoming"} onChange={e => setForm({ ...form, status: e.target.value as SegStatus })}>{Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <div className="flex justify-between gap-2">{form?.id ? <Button type="button" variant="ghost" onClick={async () => { if (form.id) await segT.remove.mutateAsync(form.id); setForm(null); }}><Trash2 />Remove</Button> : <span />}<Button type="submit">Save segment</Button></div>
      </form></DialogContent></Dialog>
    <Dialog open={!!plan} onOpenChange={o => !o && setPlan(null)}><DialogContent className="office max-w-md"><DialogTitle className="text-xl font-semibold">Next stream</DialogTitle>
      <form onSubmit={savePlan} className="mt-2 space-y-4">
        <label className="block text-sm">Title<input autoFocus className="oi mt-2 h-11" value={plan?.title ?? ""} onChange={e => plan && setPlan({ ...plan, title: e.target.value })} /></label>
        <div className="grid grid-cols-2 gap-3"><label className="block text-sm">Date<input type="date" className="oi mt-2 h-11" value={plan?.date ?? ""} onChange={e => plan && setPlan({ ...plan, date: e.target.value })} /></label><label className="block text-sm">Time<input type="time" className="oi mt-2 h-11" value={plan?.time ?? ""} onChange={e => plan && setPlan({ ...plan, time: e.target.value })} /></label></div>
        <div className="flex justify-end"><Button type="submit">Save</Button></div>
      </form></DialogContent></Dialog>
  </Panel>;
}

function TaskPanel({ open, done }: { open: Row<"tasks">[]; done: number }) {
  const t = useTable("tasks");
  return <Panel title="Priorities" action={<Link to="/tasks" search={{}} className="text-sm text-muted-foreground hover:text-foreground">All tasks</Link>}>
    <div className="mb-5 flex gap-6 text-sm"><span><b className="text-2xl font-semibold">{open.length}</b> <span className="text-muted-foreground">open</span></span><span><b className="text-2xl font-semibold">{done}</b> <span className="text-muted-foreground">done</span></span></div>
    {open.length ? <ul className="space-y-1">{open.slice(0, 6).map(x => <li key={x.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-elevated">
      <Button variant="outline" size="icon" disabled={t.update.isPending} aria-label={`Complete ${x.title}`} onClick={() => t.update.mutate({ id: x.id, status: "done", completed_at: new Date().toISOString() }, { onSuccess: () => toast.success("Task completed") })} className="h-6 w-6 rounded-full border-line-strong hover:border-champagne" />
      <span className="truncate">{x.title}</span>
      <span className={`rounded px-2 py-0.5 text-xs capitalize ${x.priority === "high" ? "bg-champagne/15 text-champagne" : "text-subtle"}`}>{x.priority}</span>
    </li>)}</ul> : <p className="text-muted-foreground">No open tasks.</p>}
    <Button asChild variant="outline" className="mt-5 w-full"><Link to="/tasks" search={{ new: "Task" }}><Plus />Quick add task</Link></Button>
  </Panel>;
}
