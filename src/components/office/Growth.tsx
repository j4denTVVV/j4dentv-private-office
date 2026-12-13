import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus } from 'lucide-react';
import { rowsQuery } from '@/lib/office/workspace';
import { MODULES } from '@/lib/office/fields';
import { goalProgress } from '@/lib/office/goals';
import { fmtDate } from '@/lib/office/time';
import { useEditor } from './useEditor';
import { PageHead, Panel, ProgressBar } from './ui';
import { MilestonesPanel, RoadTo1K } from './HomePanels';
import { Button } from '@/components/ui/button';

export function Growth({ create, openId, view, onView, clearAction }: { create?: string; openId?: string; view: string; onView: (view: string) => void; clearAction: () => void }) {
  const goals = useQuery(rowsQuery('goals'));
  const analytics = useQuery(rowsQuery('analytics_entries'));
  const goalEditor = useEditor('goals', MODULES['goals']?.fields ?? [], 'goal', MODULES['goals']?.defaults ?? {});
  const metricEditor = useEditor('analytics_entries', MODULES['analytics']?.fields ?? [], 'statistic', MODULES['analytics']?.defaults ?? {});
  const activeView = ['overview', 'goals', 'milestones', 'history'].includes(view) ? view : 'overview';
  useEffect(() => { if (create === 'goal') { goalEditor.create(); clearAction(); } }, [create]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (openId && goals.data) { const row = goals.data.find(item => item.id === openId); if (row) { goalEditor.edit(row as unknown as Record<string, unknown>); clearAction(); } } }, [openId, goals.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const history = [...(analytics.data ?? [])].sort((a, b) => b.recorded_on.localeCompare(a.recorded_on));
  return <>
    <PageHead label="J4DENTV / GROWTH" title="GROWTH." aside={<><Button variant="outline" onClick={() => metricEditor.create()}><Plus />Enter statistics</Button><Button onClick={() => goalEditor.create()}><Plus />New goal</Button></>}>Set meaningful targets, record real numbers and keep the next milestone in sight.</PageHead>
    <div className="office-subnav">{[['overview', 'Overview'], ['goals', 'Goals'], ['milestones', 'Subscriber milestones'], ['history', 'Growth history']].map(([key, label]) => <Button key={key} variant="ghost" aria-pressed={activeView === key} onClick={() => onView(key ?? 'overview')}>{label}</Button>)}</div>
    {activeView === 'overview' && <div className="grid gap-6 xl:grid-cols-2"><RoadTo1K manage /><MilestonesPanel /><Panel title="Active Goals" action={<Button size="sm" variant="ghost" onClick={() => onView('goals')}>View all</Button>}><GoalList rows={goals.data?.filter(goal => goal.status === 'active').slice(0, 3) ?? []} onEdit={row => goalEditor.edit(row as unknown as Record<string, unknown>)} /></Panel><Panel title="Latest Recorded Growth" action={<Button size="sm" variant="ghost" onClick={() => onView('history')}>Full history</Button>}>{history.length ? <MetricList rows={history.slice(0, 5)} /> : <p className="text-muted-foreground">No statistics entered. Add real figures from each platform to begin your history.</p>}</Panel></div>}
    {activeView === 'goals' && <Panel title="Goal Tracking" action={<Button size="sm" onClick={() => goalEditor.create()}><Plus />New goal</Button>}><GoalList rows={goals.data ?? []} onEdit={row => goalEditor.edit(row as unknown as Record<string, unknown>)} /></Panel>}
    {activeView === 'milestones' && <MilestonesPanel manage />}
    {activeView === 'history' && <Panel title="Follower Growth History" action={<Button size="sm" onClick={() => metricEditor.create()}><Plus />Enter statistics</Button>}>{history.length ? <MetricList rows={history} /> : <p className="text-muted-foreground">No recorded statistics yet. Nothing is estimated or imported without your say-so.</p>}</Panel>}
    {goalEditor.dialog}{metricEditor.dialog}
  </>;
}
function GoalList({ rows, onEdit }: { rows: import('@/lib/office/data').Row<'goals'>[]; onEdit: (row: import('@/lib/office/data').Row<'goals'>) => void }) {
  if (!rows.length) return <p className="text-muted-foreground">No goals here yet.</p>;
  return <div className="space-y-3">{rows.map(goal => { const progress = goalProgress(goal.current, goal.target); return <button key={goal.id} onClick={() => onEdit(goal)} className="group block w-full rounded-md bg-elevated p-4 text-left hover:bg-hover"><div className="flex items-center justify-between gap-3"><div className="min-w-0"><p className="truncate text-lg font-medium">{goal.title}</p><p className="office-meta mt-2 text-subtle">{[goal.platform, goal.kind, goal.deadline ? `TARGET ${fmtDate(goal.deadline).toUpperCase()}` : null, goal.status].filter(Boolean).join(' / ')}</p></div><Pencil className="shrink-0 text-subtle group-hover:text-foreground" /></div>{progress ? <><ProgressBar value={progress.pct} label={`${goal.title} progress`} /><p className="office-meta mt-3 text-muted-foreground">{goal.current ?? 0} / {goal.target} {goal.unit ?? ''} · {progress.remaining} REMAINING</p></> : <p className="mt-3 text-sm text-muted-foreground">Current progress not recorded.</p>}</button>; })}</div>;
}
function MetricList({ rows }: { rows: import('@/lib/office/data').Row<'analytics_entries'>[] }) {
  return <div className="divide-y divide-line">{rows.map(row => <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 py-3"><div><p className="font-medium">{row.platform} / {row.metric}</p><p className="office-meta mt-1 text-subtle">{fmtDate(row.recorded_on).toUpperCase()}</p></div><span className="font-display text-3xl">{row.value}</span></div>)}</div>;
}
