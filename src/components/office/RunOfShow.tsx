import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { db, useTable, type Row } from '@/lib/office/data';
import { rowsQuery } from '@/lib/office/workspace';
import { onAirSegments } from '@/lib/office/home';
import { fmtDate } from '@/lib/office/time';
import { useOfficeLive } from './LiveIndicator';
import { Panel } from './ui';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

const STATUS = { upcoming: 'Upcoming', in_progress: 'In progress', completed: 'Completed' } as const;
type SegStatus = keyof typeof STATUS;
type Segment = Row<'stream_segments'>;

export function RunOfShow() {
  const qc = useQueryClient();
  const live = useOfficeLive().data?.state === 'live';
  const { data: streams } = useQuery(rowsQuery('streams'));
  const { data: segments } = useQuery(rowsQuery('stream_segments'));
  const stream = (streams ?? []).filter(item => !item.is_template && !['done', 'completed', 'cancelled'].includes(item.status)).sort((a, b) => (a.stream_date ?? '9999').localeCompare(b.stream_date ?? '9999'))[0];
  const list = (segments ?? []).filter(item => item.stream_id === stream?.id).sort((a, b) => a.position - b.position);
  const segmentTable = useTable('stream_segments');
  const streamTable = useTable('streams');
  const [form, setForm] = useState<Partial<Segment> | null>(null);
  const [plan, setPlan] = useState<{ title: string; date: string; time: string } | null>(null);
  const { current, next } = onAirSegments(list, live);
  async function ensureStream() {
    if (stream) return stream.id;
    const inserted = await streamTable.insert.mutateAsync({ title: 'Next stream', platform: 'Twitch', status: 'planned' });
    return inserted[0]?.id;
  }
  async function saveSegment(event: React.FormEvent) {
    event.preventDefault();
    if (!form?.name?.trim()) return;
    const values = { name: form.name.trim(), description: form.description || null, duration_min: Number(form.duration_min) || 0, planned_start: form.planned_start || null, status: form.status ?? 'upcoming' };
    if (form.id) await segmentTable.update.mutateAsync({ id: form.id, ...values });
    else { const streamId = await ensureStream(); if (!streamId) return; await segmentTable.insert.mutateAsync({ ...values, stream_id: streamId, position: (list.at(-1)?.position ?? -1) + 1 }); }
    setForm(null);
  }
  async function move(index: number, direction: -1 | 1) {
    const first = list[index], second = list[index + direction];
    if (!first || !second) return;
    const results = await Promise.all([
      db.from('stream_segments').update({ position: second.position }).eq('id', first.id),
      db.from('stream_segments').update({ position: first.position === second.position ? second.position + direction : first.position }).eq('id', second.id),
    ]);
    if (results.some(result => result.error)) toast.error('Could not reorder segments. Please try again.');
    await qc.invalidateQueries({ queryKey: ['stream_segments'] });
  }
  async function savePlan(event: React.FormEvent) {
    event.preventDefault();
    if (!plan) return;
    const values = { title: plan.title.trim() || 'Next stream', stream_date: plan.date || null, start_time: plan.time || null };
    if (stream) await streamTable.update.mutateAsync({ id: stream.id, ...values });
    else await streamTable.insert.mutateAsync({ ...values, platform: 'Twitch', status: 'planned' });
    setPlan(null);
  }
  const when = stream?.stream_date ? `${fmtDate(stream.stream_date, { weekday: 'short', day: 'numeric', month: 'short' })}${stream.start_time ? ` · ${stream.start_time.slice(0, 5)}` : ''}` : 'No date set';
  return <Panel title="Run of Show" action={<Button size="sm" onClick={() => setForm({ status: 'upcoming', duration_min: 15 })}><Plus />Segment</Button>}>
    <Button variant="secondary" onClick={() => setPlan({ title: stream?.title ?? '', date: stream?.stream_date ?? '', time: stream?.start_time?.slice(0, 5) ?? '' })} className="mb-5 flex h-auto w-full items-center justify-between gap-3 rounded-lg bg-elevated px-4 py-3 text-left hover:bg-hover">
      <span className="min-w-0"><span className="block truncate font-medium">{stream?.title ?? 'Plan your next stream'}</span><span className="text-sm text-muted-foreground">{stream ? when : 'Set a title, date and time'}</span></span><Pencil className="h-4 w-4 shrink-0 text-subtle" />
    </Button>
    {live && (current || next) && <div className="mb-5 grid gap-3 sm:grid-cols-2">
      {current && <div className="rounded-md border border-line-strong bg-elevated p-4"><p className="office-meta text-foreground">NOW</p><p className="mt-2 text-lg font-semibold">{current.name}</p></div>}
      {next && <div className="rounded-md bg-elevated p-4"><p className="office-meta text-muted-foreground">UP NEXT</p><p className="mt-2 text-lg font-semibold">{next.name}</p></div>}
    </div>}
    {list.length ? <ol className="space-y-2">{list.map((segment, index) => <li key={segment.id} className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md px-3 py-3 ${segment.status === 'in_progress' ? 'bg-elevated shadow-[inset_0_1px_rgba(255,255,255,.08)]' : ''}`}>
      <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-semibold ${segment.status === 'completed' ? 'bg-elevated text-subtle' : segment.status === 'in_progress' ? 'bg-primary text-primary-foreground' : 'bg-hover text-foreground'}`}>{segment.status === 'completed' ? <Check /> : index + 1}</span>
      <div className="min-w-0"><p className={`truncate font-medium ${segment.status === 'completed' ? 'text-subtle line-through' : ''}`}>{segment.name}</p><p className="truncate text-sm text-muted-foreground">{[segment.planned_start, segment.duration_min ? `${segment.duration_min} min` : null, segment.description].filter(Boolean).join(' · ') || 'No details'}</p></div>
      <div className="col-start-2 flex flex-wrap items-center gap-1 sm:col-start-auto">
        <select aria-label={`Status of ${segment.name}`} className="oi h-8 w-auto px-2 text-xs" value={segment.status} onChange={event => segmentTable.update.mutate({ id: segment.id, status: event.target.value })}>{Object.entries(STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={`Move ${segment.name} up`} disabled={index === 0} onClick={() => void move(index, -1)}><ArrowUp /></Button>
        <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={`Move ${segment.name} down`} disabled={index === list.length - 1} onClick={() => void move(index, 1)}><ArrowDown /></Button>
        <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={`Edit ${segment.name}`} onClick={() => setForm(segment)}><Pencil /></Button>
      </div>
    </li>)}</ol> : <div className="rounded-md bg-elevated p-5 text-muted-foreground">No segments yet. Add your opener, main segment and outro before going live.</div>}
    <Dialog open={!!form} onOpenChange={open => !open && setForm(null)}><DialogContent className="office max-w-md"><DialogTitle className="text-xl font-semibold">{form?.id ? 'Edit segment' : 'New segment'}</DialogTitle>
      <form onSubmit={saveSegment} className="mt-2 space-y-4">
        <label className="block text-sm">Name<input required autoFocus className="oi mt-2 h-11" value={form?.name ?? ''} onChange={event => setForm({ ...form, name: event.target.value })} /></label>
        <div className="grid grid-cols-2 gap-3"><label className="block text-sm">Start time<input type="time" className="oi mt-2 h-11" value={form?.planned_start ?? ''} onChange={event => setForm({ ...form, planned_start: event.target.value })} /></label><label className="block text-sm">Minutes<input type="number" min={0} className="oi mt-2 h-11" value={form?.duration_min ?? 0} onChange={event => setForm({ ...form, duration_min: Number(event.target.value) })} /></label></div>
        <label className="block text-sm">Description<textarea rows={2} className="oi mt-2 py-2" value={form?.description ?? ''} onChange={event => setForm({ ...form, description: event.target.value })} /></label>
        <label className="block text-sm">Status<select className="oi mt-2 h-11" value={form?.status ?? 'upcoming'} onChange={event => setForm({ ...form, status: event.target.value as SegStatus })}>{Object.entries(STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <div className="flex justify-between gap-2">{form?.id ? <Button type="button" variant="ghost" onClick={async () => { if (form.id) await segmentTable.remove.mutateAsync(form.id); setForm(null); }}><Trash2 />Remove</Button> : <span />}<Button type="submit">Save segment</Button></div>
      </form></DialogContent></Dialog>
    <Dialog open={!!plan} onOpenChange={open => !open && setPlan(null)}><DialogContent className="office max-w-md"><DialogTitle className="text-xl font-semibold">Next stream</DialogTitle>
      <form onSubmit={savePlan} className="mt-2 space-y-4">
        <label className="block text-sm">Title<input autoFocus className="oi mt-2 h-11" value={plan?.title ?? ''} onChange={event => plan && setPlan({ ...plan, title: event.target.value })} /></label>
        <div className="grid grid-cols-2 gap-3"><label className="block text-sm">Date<input type="date" className="oi mt-2 h-11" value={plan?.date ?? ''} onChange={event => plan && setPlan({ ...plan, date: event.target.value })} /></label><label className="block text-sm">Time<input type="time" className="oi mt-2 h-11" value={plan?.time ?? ''} onChange={event => plan && setPlan({ ...plan, time: event.target.value })} /></label></div>
        <div className="flex justify-end"><Button type="submit">Save</Button></div>
      </form></DialogContent></Dialog>
  </Panel>;
}
