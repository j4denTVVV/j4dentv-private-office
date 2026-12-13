import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Check, ChevronRight, Pencil, Plus, Radio, Users } from 'lucide-react';
import { toast } from 'sonner';
import { SOCIALS } from '@/lib/site';
import { db, useTable, type Row } from '@/lib/office/data';
import { rowsQuery } from '@/lib/office/workspace';
import { fmt, fmtDate, todayLondon, addDays, londonDay } from '@/lib/office/time';
import { calendarDays } from '@/lib/office/personal';
import { openPriorities } from '@/lib/office/home';
import { goalProgress } from '@/lib/office/goals';
import { latestMetric, metricChange } from '@/lib/office/social';
import { supabase } from '@/integrations/supabase/client';
import { LiveIndicator, useOfficeLive } from './LiveIndicator';
import { Panel, ProgressBar, Pill } from './ui';
import { Button } from '@/components/ui/button';

export function LivePanel() {
  const { data, isPending } = useOfficeLive();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(timer); }, []);
  const elapsed = data?.state === 'live' ? Math.max(0, Math.floor((now - new Date(data.startedAt).getTime()) / 60_000)) : 0;
  const link = <a href="https://www.twitch.tv/j4denTV" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">Open Twitch <ArrowUpRight /></a>;
  return <Panel title="Stream status" action={link} className="office-glow-panel">
    {isPending ? <p className="text-muted-foreground">Checking Twitch…</p> : data?.state === 'live' ? <div>
      <div className="flex items-center justify-between gap-3"><LiveIndicator /><span className="office-meta text-muted-foreground">{Math.floor(elapsed / 60)}H {String(elapsed % 60).padStart(2, '0')}M LIVE</span></div>
      <p className="mt-5 break-words text-xl font-semibold">{data.title || 'Untitled stream'}</p>
      <p className="mt-2 text-sm text-muted-foreground">{[data.game || null, data.viewers === null ? null : `${data.viewers} watching`].filter(Boolean).join(' · ') || 'Live now on Twitch'}</p>
    </div> : data?.state === 'offline' ? <div>
      <LiveIndicator />
      {data.next ? <><p className="office-meta mt-5 text-subtle">NEXT ON TWITCH</p><p className="mt-2 break-words text-lg font-semibold">{data.next.title || 'Scheduled stream'}</p><p className="mt-2 text-sm text-muted-foreground">{fmt(data.next.start)}{data.next.category ? ` · ${data.next.category}` : ''}</p></> : <p className="mt-4 text-sm text-muted-foreground">No Twitch-scheduled stream. Your private plan is still available below.</p>}
    </div> : <div>
      <span className="office-live"><Radio className="h-4 w-4" />LIVE STATUS UNAVAILABLE</span>
      <p className="mt-4 text-sm text-muted-foreground">Twitch could not be reached. The Office will retry automatically; no offline status is being assumed.</p>
    </div>}
  </Panel>;
}

export function WorkingOnPanel({ tasks }: { tasks: Row<'tasks'>[] }) {
  const qc = useQueryClient();
  const { data } = useQuery(rowsQuery('office_settings'));
  const settings = data?.[0];
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');
  const [task, setTask] = useState('');
  const [busy, setBusy] = useState(false);
  const linked = tasks.find(item => item.id === settings?.current_task_id);
  function start() { setText(settings?.current_activity ?? ''); setTask(settings?.current_task_id ?? ''); setEditing(true); }
  async function save(clear = false) {
    setBusy(true);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { setBusy(false); toast.error('Please sign in again.'); return; }
    const { error } = await db.from('office_settings').upsert({ owner_id: auth.user.id, current_activity: clear ? null : text.trim() || null, current_task_id: clear ? null : task || null, activity_updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    await qc.invalidateQueries({ queryKey: ['office_settings'] });
    setEditing(false);
    toast.success(clear ? 'Current activity cleared' : 'Current activity saved');
  }
  return <Panel title="Working on" action={!editing && <Button size="sm" variant="ghost" onClick={start}><Pencil />{settings?.current_activity ? 'Update' : 'Set'}</Button>}>
    {editing ? <form onSubmit={event => { event.preventDefault(); void save(); }} className="space-y-3">
      <input autoFocus aria-label="Current activity" className="oi h-11" placeholder="What are you working on?" value={text} onChange={event => setText(event.target.value)} />
      <select aria-label="Linked task" className="oi h-11" value={task} onChange={event => setTask(event.target.value)}><option value="">No linked task</option>{openPriorities(tasks).map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select>
      <div className="flex flex-wrap gap-2"><Button type="submit" size="sm" disabled={busy}>Save</Button><Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>{settings?.current_activity && <Button type="button" size="sm" variant="ghost" onClick={() => void save(true)}>Clear</Button>}</div>
    </form> : settings?.current_activity || linked ? <div>
      <p className="break-words text-xl font-semibold">{settings?.current_activity ?? linked?.title}</p>
      {linked && <Link to="/tasks" search={{}} className="mt-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><Check />{linked.title}</Link>}
      {settings?.activity_updated_at && <p className="office-meta mt-4 text-subtle">UPDATED {fmt(settings.activity_updated_at).toUpperCase()}</p>}
    </div> : <button onClick={start} className="flex w-full items-center justify-between rounded-md bg-elevated p-4 text-left text-muted-foreground transition-colors hover:bg-hover hover:text-foreground">Set your current activity<Plus /></button>}
  </Panel>;
}

export function FocusPanel({ tasks, onEdit }: { tasks: Row<'tasks'>[]; onEdit?: (task: Row<'tasks'>) => void }) {
  const table = useTable('tasks');
  const focus = openPriorities(tasks).slice(0, 5);
  return <Panel title="Today’s Focus" action={<Button asChild size="sm" variant="ghost"><Link to="/tasks" search={{ new: 'Task' }}><Plus />Add task</Link></Button>}>
    {focus.length ? <ul className="space-y-1">{focus.map(task => <li key={task.id} className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-elevated">
      <Button variant="outline" size="icon" aria-label={`Complete ${task.title}`} className="h-6 w-6 rounded-full" onClick={() => table.update.mutate({ id: task.id, status: 'done', completed_at: new Date().toISOString() }, { onSuccess: () => toast.success('Task completed') })} />
      <button className="min-w-0 text-left" onClick={() => onEdit?.(task)} disabled={!onEdit}><span className="block truncate font-medium">{task.title}</span><span className="office-meta mt-1 block truncate text-subtle">{[task.due_date ? fmtDate(task.due_date, { day: 'numeric', month: 'short' }) : 'No date', task.category || 'General', task.priority].join(' / ')}</span></button>
      {onEdit ? <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)}><Pencil /></Button> : <span className="office-meta text-subtle">{task.priority.toUpperCase()}</span>}
    </li>)}</ul> : <div className="rounded-md bg-elevated p-5"><p className="text-muted-foreground">Nothing needs your attention right now.</p><Button asChild size="sm" variant="outline" className="mt-4"><Link to="/tasks" search={{ new: 'Task' }}><Plus />Add task</Link></Button></div>}
  </Panel>;
}

type TimelineItem = { id: string; title: string; kind: string; at: string; allDay?: boolean; table: 'events' | 'streams' | 'content_projects' | 'collabs' };
export type TimetableView = 'today' | 'tomorrow' | 'week' | 'calendar';
export function Timetable({ view, onView, onEditEvent }: { view: TimetableView; onView: (view: TimetableView) => void; onEditEvent?: (event: Row<'events'>) => void }) {
  const navigate = useNavigate();
  const events = useQuery(rowsQuery('events'));
  const streams = useQuery(rowsQuery('streams'));
  const content = useQuery(rowsQuery('content_projects'));
  const collabs = useQuery(rowsQuery('collabs'));
  const today = todayLondon();
  const selected = view === 'tomorrow' ? addDays(today, 1) : today;
  const items = useMemo<TimelineItem[]>(() => [
    ...(events.data ?? []).map(row => ({ id: row.id, title: row.title, kind: row.kind, at: row.starts_at, table: 'events' as const })),
    ...(streams.data ?? []).filter(row => !row.is_template && row.stream_date).map(row => ({ id: row.id, title: row.title, kind: 'stream', at: `${row.stream_date}T${row.start_time?.slice(0, 5) ?? '20:00'}:00Z`, table: 'streams' as const })),
    ...(content.data ?? []).filter(row => row.publish_date || row.due_date).map(row => ({ id: row.id, title: row.title, kind: row.publish_date ? 'upload deadline' : 'content session', at: `${row.publish_date ?? row.due_date}T12:00:00Z`, allDay: true, table: 'content_projects' as const })),
    ...(collabs.data ?? []).filter(row => row.planned_date).map(row => ({ id: row.id, title: row.name, kind: 'collaboration', at: `${row.planned_date}T12:00:00Z`, allDay: true, table: 'collabs' as const })),
  ], [events.data, streams.data, content.data, collabs.data]);
  const inRange = (item: TimelineItem) => {
    const day = londonDay(item.at);
    if (view === 'calendar') return day.slice(0, 7) === today.slice(0, 7);
    if (view === 'week') return day >= today && day <= addDays(today, 6);
    return day === selected;
  };
  const visible = items.filter(inRange).sort((a, b) => a.at.localeCompare(b.at));
  function open(item: TimelineItem) {
    if (item.table === 'events') { const row = events.data?.find(event => event.id === item.id); if (row) onEditEvent?.(row); return; }
    if (item.table === 'streams') void navigate({ to: '/plan', search: { open: item.id } });
    else if (item.table === 'content_projects') void navigate({ to: '/studio', search: { open: item.id } });
    else void navigate({ to: '/social', search: { open: item.id, view: 'collabs' } });
  }
  const loading = events.isPending || streams.isPending || content.isPending || collabs.isPending;
  const failed = events.isError || streams.isError || content.isError || collabs.isError;
  return <Panel title="Today’s Timetable" action={<Button size="sm" variant="ghost" onClick={() => onView('today')}><Plus onClick={event => { event.preventDefault(); }} className="hidden" />{view === 'today' ? 'London time' : fmtDate(selected, { day: 'numeric', month: 'short' })}</Button>}>
    <div className="mb-5 flex flex-wrap gap-1" role="group" aria-label="Timetable range">{(['today', 'tomorrow', 'week', 'calendar'] as const).map(option => <Button key={option} size="sm" variant={view === option ? 'secondary' : 'ghost'} aria-pressed={view === option} onClick={() => onView(option)}>{option === 'week' ? 'This week' : option === 'calendar' ? 'Full calendar' : option[0]?.toUpperCase() + option.slice(1)}</Button>)}</div>
    {loading ? <p className="text-muted-foreground">Loading your schedule…</p> : failed ? <p role="alert" className="text-muted-foreground">Part of the schedule is unavailable. Your saved records have not been changed.</p> : view === 'calendar' ? <div className="grid grid-cols-7 gap-1">{calendarDays(today).map(day => { const count = items.filter(item => londonDay(item.at) === day).length; return <button key={day} onClick={() => { const item = items.find(row => londonDay(row.at) === day); if (item) open(item); }} className={`min-h-16 rounded-md border p-2 text-left ${day.slice(0, 7) === today.slice(0, 7) ? 'border-line bg-elevated' : 'border-transparent text-subtle'} ${day === today ? 'outline-1 outline-foreground' : ''}`}><span className="office-meta">{Number(day.slice(-2))}</span>{count > 0 && <span className="mt-2 block h-1.5 w-1.5 rounded-full bg-foreground shadow-[0_0_8px_rgba(255,255,255,.65)]" aria-label={`${count} scheduled`} />}</button>; })}</div> : visible.length ? <ol className="office-timeline">{visible.map((item, index) => <li key={`${item.table}-${item.id}`}>
      <button onClick={() => open(item)} className="group grid w-full grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-4 rounded-md px-2 py-3 text-left transition-colors hover:bg-elevated">
        <span className="office-meta text-muted-foreground">{item.allDay ? 'ALL DAY' : fmt(item.at, { hour: '2-digit', minute: '2-digit' })}</span>
        <span className="min-w-0"><span className="block truncate font-medium">{item.title}</span><span className="office-meta mt-1 block text-subtle">{view === 'week' ? `${fmtDate(londonDay(item.at), { weekday: 'short' })} / ` : ''}{item.kind}</span></span>
        <ChevronRight className="h-4 w-4 text-subtle transition-transform group-hover:translate-x-1" />
      </button>
      {view === 'today' && index === 0 && <div className="office-now-line" aria-label={`Current time ${fmt(new Date().toISOString(), { hour: '2-digit', minute: '2-digit' })}`}><span />NOW</div>}
    </li>)}</ol> : <div className="rounded-md bg-elevated p-5"><p className="text-muted-foreground">A clear {view === 'week' ? 'week ahead' : 'day'}. Make space for what matters.</p><Button asChild size="sm" variant="outline" className="mt-4"><Link to="/plan" search={{ new: 'event' }}><Plus />Add to timetable</Link></Button></div>}
  </Panel>;
}

export const SUBSCRIBER_REWARDS = [
  { subs: 10, reward: 'Chat chooses my profile picture for 24 hours' },
  { subs: 20, reward: 'Mystery food challenge' },
  { subs: 30, reward: 'Call any person' },
  { subs: 40, reward: 'Horror stream with lights off' },
  { subs: 50, reward: 'Bring a guest onto stream' },
  { subs: 100, reward: '24-hour stream' },
  { subs: 200, reward: '48-hour stream' },
] as const;

export function RoadTo1K({ manage = false }: { manage?: boolean }) {
  const goals = useQuery(rowsQuery('goals'));
  const table = useTable('goals');
  const road = goals.data?.find(goal => goal.platform?.toLowerCase() === 'twitch' && goal.kind.toLowerCase().includes('follower') && goal.status === 'active');
  const progress = road ? goalProgress(road.current, road.target) : null;
  async function createRoad() {
    await table.insert.mutateAsync({ title: 'Road to 1K', kind: 'Follower goal', platform: 'Twitch', target: 1000, current: null, unit: 'followers', deadline: '2026-12-31', status: 'active' });
  }
  return <Panel title="Road to 1K" action={<Button asChild size="sm" variant="ghost"><Link to="/growth" search={{}}>{manage ? 'Goal tracking' : 'Open Growth'}<ArrowUpRight /></Link></Button>}>
    <div className="flex items-end justify-between gap-4"><div><span className="office-number">{road?.current ?? '—'}</span><span className="office-meta ml-3 text-subtle">/ {road?.target ?? 1000} FOLLOWERS</span></div>{progress && <span className="office-meta text-muted-foreground">{progress.pct.toFixed(1)}%</span>}</div>
    {progress ? <><ProgressBar value={progress.pct} label="Road to 1K progress" /><p className="office-meta mt-3 text-muted-foreground">{progress.remaining} TO GO{road?.deadline ? ` / TARGET ${fmtDate(road.deadline).toUpperCase()}` : ''}</p></> : <div className="mt-4 rounded-md bg-elevated p-4"><p className="text-sm text-muted-foreground">{goals.isError ? 'Follower goal unavailable.' : road ? 'Your current follower count has not been recorded.' : 'Create the goal, then enter your real Twitch follower count when you are ready.'}</p>{manage && !road && <Button size="sm" variant="outline" className="mt-4" onClick={() => void createRoad()}><Plus />Create Road to 1K</Button>}{manage && road && <Button asChild size="sm" variant="outline" className="mt-4"><Link to="/growth" search={{ open: road.id }}><Pencil />Update count or target date</Link></Button>}</div>}
  </Panel>;
}

export function MilestonesPanel({ manage = false }: { manage?: boolean }) {
  const milestones = useQuery(rowsQuery('milestones'));
  const analytics = useQuery(rowsQuery('analytics_entries'));
  const table = useTable('milestones');
  const current = latestMetric(analytics.data ?? [], 'Twitch', 'subscribers')?.value ?? null;
  const rows = SUBSCRIBER_REWARDS.map(reward => ({ ...reward, saved: milestones.data?.find(item => item.subs === reward.subs) }));
  const next = rows.find(item => !['completed', 'achieved'].includes(item.saved?.status ?? ''));
  const target = next?.subs ?? 200;
  const progress = current === null ? null : Math.min(100, current / target * 100);
  return <Panel title="Subscriber Milestones" action={<Button asChild size="sm" variant="ghost"><Link to="/growth" search={{ view: 'milestones' }}>{manage ? 'Rewards' : 'View all'}<ArrowUpRight /></Link></Button>}>
    <div className="mb-5 flex items-center justify-between gap-4"><div><p className="office-meta text-subtle">CURRENT SUBSCRIBERS</p><p className="office-number mt-2">{current ?? '—'}</p></div>{next && <div className="text-right"><p className="office-meta text-subtle">NEXT</p><p className="mt-2 font-display text-3xl">{next.subs}</p></div>}</div>
    {progress !== null && <ProgressBar value={progress} label="Progress to next subscriber milestone" />}
    <div className="mt-5 space-y-1">{(manage ? rows : next ? [next] : []).map(item => <div key={item.subs} className="grid grid-cols-[42px_minmax(0,1fr)_auto] items-center gap-3 rounded-md bg-elevated px-3 py-3"><span className="font-display text-2xl">{item.subs}</span><span className="min-w-0 text-sm text-muted-foreground">{item.reward}</span>{manage && <Button size="sm" variant="ghost" disabled={table.insert.isPending || table.update.isPending} onClick={() => { const status = ['completed', 'achieved'].includes(item.saved?.status ?? '') ? 'pending' : 'completed'; if (item.saved) table.update.mutate({ id: item.saved.id, status }); else table.insert.mutate({ subs: item.subs, reward: item.reward, status }); }}>{['completed', 'achieved'].includes(item.saved?.status ?? '') ? 'Reopen' : 'Mark complete'}</Button>}</div>)}</div>
    {!next && <p className="mt-4 text-muted-foreground">Every listed milestone is marked complete.</p>}
  </Panel>;
}

export function SocialPulse() {
  const analytics = useQuery(rowsQuery('analytics_entries'));
  return <Panel title="Social Pulse" action={<Button asChild size="sm" variant="ghost"><Link to="/social" search={{}}>Manage<ArrowUpRight /></Link></Button>}>
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{SOCIALS.map(social => {
      const metric = social.name === 'YouTube' || social.name === 'Discord' ? 'subscribers' : 'followers';
      const latest = latestMetric(analytics.data ?? [], social.name, metric);
      const change = metricChange(analytics.data ?? [], social.name, metric);
      return <a key={social.name} href={social.url} target="_blank" rel="noreferrer" className="group rounded-md bg-elevated p-4 transition-colors hover:bg-hover"><div className="flex items-center justify-between"><span className="font-medium">{social.name}</span><ArrowUpRight className="h-4 w-4 text-subtle" /></div><p className="mt-1 truncate text-xs text-muted-foreground">{social.handle}</p><p className="mt-4 font-display text-2xl">{latest?.value ?? '—'}<span className="office-meta ml-2 text-subtle">{latest ? metric.toUpperCase() : 'NO DATA'}</span></p><p className="office-meta mt-2 text-subtle">{latest ? `${change === null ? 'SINGLE ENTRY' : `${change >= 0 ? '+' : ''}${change} SINCE LAST ENTRY`} / ${fmtDate(latest.recorded_on, { day: 'numeric', month: 'short' }).toUpperCase()}` : social.name === 'Twitch' ? 'LIVE STATUS CONNECTED' : 'MANUAL STATISTICS'}</p></a>;
    })}</div>
  </Panel>;
}

export function RecentActivity() {
  const activity = useQuery(rowsQuery('activity'));
  const rows = [...(activity.data ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6);
  return <Panel title="Recent Activity" action={<span className="office-meta text-subtle">LIVE RECORD</span>}>
    {activity.isError ? <p className="text-muted-foreground">Activity unavailable.</p> : rows.length ? <ul className="divide-y divide-line">{rows.map(item => <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 py-3"><span className="min-w-0 break-words text-sm">{item.label}</span><span className="office-meta text-subtle">{fmt(item.created_at, { day: 'numeric', month: 'short' }).toUpperCase()}</span></li>)}</ul> : <p className="text-muted-foreground">Your saved Office actions will appear here.</p>}
  </Panel>;
}
