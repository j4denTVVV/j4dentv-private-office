import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, Pencil, Plus } from 'lucide-react';
import { rowsQuery } from '@/lib/office/workspace';
import { MODULES, EVENT_FIELDS } from '@/lib/office/fields';
import { useTable, type Row } from '@/lib/office/data';
import { fmtDate } from '@/lib/office/time';
import { useEditor } from './useEditor';
import { PageHead, Panel } from './ui';
import { LivePanel, Timetable, type TimetableView } from './HomePanels';
import { RunOfShow } from './RunOfShow';
import { Button } from '@/components/ui/button';

export function Planner({ create, openId, view, onView, clearAction }: { create?: string; openId?: string; view: string; onView: (view: string) => void; clearAction: () => void }) {
  const streams = useQuery(rowsQuery('streams'));
  const streamEditor = useEditor('streams', MODULES['live']?.fields ?? [], 'stream', MODULES['live']?.defaults ?? {});
  const eventEditor = useEditor('events', EVENT_FIELDS, 'calendar event', { kind: 'personal' });
  const activeView = ['planner', 'timetable', 'operations'].includes(view) ? view : 'planner';
  useEffect(() => {
    if (create === 'stream') { streamEditor.create(); clearAction(); }
    if (create === 'event') { eventEditor.create(); clearAction(); }
  }, [create]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (openId && streams.data) { const row = streams.data.find(item => item.id === openId); if (row) { streamEditor.edit(row as unknown as Record<string, unknown>); clearAction(); } }
  }, [openId, streams.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const timetableView: TimetableView = ['today', 'tomorrow', 'week', 'calendar'].includes(view) ? view as TimetableView : 'today';
  return <>
    <PageHead label="J4DENTV / PLAN" title="LIVE PLANNER." aside={<Button onClick={() => streamEditor.create()}><Plus />Plan stream</Button>}>Schedule broadcasts, prepare the rundown and keep every streaming detail together.</PageHead>
    <div className="office-subnav">{[['planner', 'Live Planner'], ['timetable', 'Timetable'], ['operations', 'Streamer Operations']].map(([key, label]) => <Button key={key} variant="ghost" aria-pressed={activeView === key} onClick={() => onView(key ?? 'planner')}>{label}</Button>)}</div>
    {activeView === 'planner' && <div className="space-y-6"><div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,.7fr)]"><Panel title="Planned Streams" action={<Button size="sm" variant="ghost" onClick={() => eventEditor.create()}><Plus />Calendar event</Button>}>
      {streams.isPending ? <p className="text-muted-foreground">Loading streams…</p> : streams.data?.length ? <div className="divide-y divide-line">{streams.data.filter(stream => !stream.is_template).map(stream => <button key={stream.id} onClick={() => streamEditor.edit(stream as unknown as Record<string, unknown>)} className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4 text-left"><span className="min-w-0"><span className="block truncate text-lg font-medium">{stream.title}</span><span className="office-meta mt-2 block text-subtle">{[stream.stream_date ? fmtDate(stream.stream_date, { weekday: 'short', day: 'numeric', month: 'short' }) : 'NO DATE', stream.start_time?.slice(0, 5), stream.stream_type, stream.status].filter(Boolean).join(' / ')}</span></span><Pencil className="text-subtle group-hover:text-foreground" /></button>)}</div> : <div className="rounded-md bg-elevated p-5"><p className="text-muted-foreground">No streams planned yet.</p><Button className="mt-4" variant="outline" onClick={() => streamEditor.create()}><Plus />Plan your first stream</Button></div>}
    </Panel><LivePanel /></div><RunOfShow /></div>}
    {activeView === 'timetable' && <Timetable view={timetableView} onView={next => onView(next)} onEditEvent={row => eventEditor.edit(row as unknown as Record<string, unknown>)} />}
    {activeView === 'operations' && <StreamOperations streams={streams.data ?? []} onPlan={() => streamEditor.create()} />}
    {streamEditor.dialog}{eventEditor.dialog}
  </>;
}

const CHECKS = ['Microphone', 'Camera', 'OBS scenes', 'Game and desktop audio', 'Alerts', 'Stream title and category', 'Internet connection', 'Chat moderation', 'Recording or clip settings'] as const;
type ChecklistEntry = { label: string; done: boolean };
function checklist(value: Row<'streams'>['checklist']): ChecklistEntry[] {
  const saved = Array.isArray(value) ? value : [];
  return CHECKS.map(label => { const entry = saved.find(item => item && typeof item === 'object' && !Array.isArray(item) && item['label'] === label); return { label, done: !!(entry && typeof entry === 'object' && !Array.isArray(entry) && entry['done'] === true) }; });
}
function StreamOperations({ streams, onPlan }: { streams: Row<'streams'>[]; onPlan: () => void }) {
  const stream = streams.filter(item => !item.is_template && !['completed', 'cancelled'].includes(item.status)).sort((a, b) => (a.stream_date ?? '9999').localeCompare(b.stream_date ?? '9999'))[0];
  if (!stream) return <Panel title="Streamer Operations"><p className="text-muted-foreground">Plan a stream before preparing its checks and review.</p><Button className="mt-4" variant="outline" onClick={onPlan}><Plus />Plan stream</Button></Panel>;
  return <OperationsForStream key={stream.id} stream={stream} />;
}
function OperationsForStream({ stream }: { stream: Row<'streams'> }) {
  const table = useTable('streams');
  const [checks, setChecks] = useState(() => checklist(stream.checklist));
  const review = stream.review && typeof stream.review === 'object' && !Array.isArray(stream.review) ? stream.review : {};
  const text = (key: string) => typeof review[key] === 'string' || typeof review[key] === 'number' ? String(review[key]) : '';
  const [reviewForm, setReviewForm] = useState<Record<string, string>>(() => Object.fromEntries(['duration', 'average_viewers', 'peak_viewers', 'new_followers', 'new_subscribers', 'best_moments', 'clips', 'went_well', 'improve'].map(key => [key, text(key)])));
  const checked = checks.filter(item => item.done).length;
  return <div className="grid gap-6 xl:grid-cols-2"><Panel title="Pre-stream Checklist" action={<span className="office-meta text-subtle">{checked}/{CHECKS.length} READY</span>}>
    <p className="mb-4 text-sm text-muted-foreground">{stream.title}</p><div className="space-y-2">{checks.map(item => <label key={item.label} className="flex cursor-pointer items-center gap-3 rounded-md bg-elevated p-3"><input type="checkbox" className="h-4 w-4 accent-foreground" checked={item.done} onChange={event => { const next = checks.map(check => check.label === item.label ? { ...check, done: event.target.checked } : check); setChecks(next); table.update.mutate({ id: stream.id, checklist: next }); }} /><span className={item.done ? 'text-subtle line-through' : ''}>{item.label}</span></label>)}</div>
  </Panel><Panel title="Post-stream Review" action={<Button size="sm" onClick={() => table.update.mutate({ id: stream.id, review: { ...reviewForm, duration: numberOrNull(reviewForm['duration']), average_viewers: numberOrNull(reviewForm['average_viewers']), peak_viewers: numberOrNull(reviewForm['peak_viewers']), new_followers: numberOrNull(reviewForm['new_followers']), new_subscribers: numberOrNull(reviewForm['new_subscribers']) } })}>Save review</Button>}>
    <div className="grid gap-4 sm:grid-cols-2">{[['duration', 'Duration (minutes)'], ['average_viewers', 'Average viewers'], ['peak_viewers', 'Peak viewers'], ['new_followers', 'New followers'], ['new_subscribers', 'New subscribers']].map(([key, label]) => <label key={key} className="text-sm text-muted-foreground">{label}<input type="number" min="0" className="oi mt-2 h-10" value={reviewForm[key ?? ''] ?? ''} onChange={event => setReviewForm({ ...reviewForm, [key ?? '']: event.target.value })} /></label>)}</div>
    {[['best_moments', 'Best moments'], ['clips', 'Clips to create'], ['went_well', 'What went well'], ['improve', 'What to improve next time']].map(([key, label]) => <label key={key} className="mt-4 block text-sm text-muted-foreground">{label}<textarea className="oi mt-2 min-h-20 py-3" value={reviewForm[key ?? ''] ?? ''} onChange={event => setReviewForm({ ...reviewForm, [key ?? '']: event.target.value })} /></label>)}
  </Panel></div>;
}
function numberOrNull(value: string | undefined) { return value ? Number(value) : null; }
