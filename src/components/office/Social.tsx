import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Pencil, Plus, Unplug } from 'lucide-react';
import { SOCIALS } from '@/lib/site';
import { rowsQuery } from '@/lib/office/workspace';
import { MODULES } from '@/lib/office/fields';
import { todayLondon, fmtDate } from '@/lib/office/time';
import { latestMetric, metricChange } from '@/lib/office/social';
import { useEditor } from './useEditor';
import { PageHead, Panel } from './ui';
import { useOfficeLive } from './LiveIndicator';
import { Button } from '@/components/ui/button';

export function Social({ create, openId, view, onView, clearAction }: { create?: string; openId?: string; view: string; onView: (view: string) => void; clearAction: () => void }) {
  const analytics = useQuery(rowsQuery('analytics_entries'));
  const collabs = useQuery(rowsQuery('collabs'));
  const metricEditor = useEditor('analytics_entries', MODULES['analytics']?.fields ?? [], 'statistic', MODULES['analytics']?.defaults ?? {});
  const collabEditor = useEditor('collabs', MODULES['collabs']?.fields ?? [], 'collaboration', MODULES['collabs']?.defaults ?? {});
  const live = useOfficeLive();
  const activeView = ['accounts', 'analytics', 'collabs'].includes(view) ? view : 'accounts';
  useEffect(() => { if (create === 'collab') { onView('collabs'); collabEditor.create(); clearAction(); } }, [create]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (openId && collabs.data) { const row = collabs.data.find(item => item.id === openId); if (row) { collabEditor.edit(row as unknown as Record<string, unknown>); clearAction(); } } }, [openId, collabs.data]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>
    <PageHead label="J4DENTV / SOCIAL" title="SOCIAL." aside={<Button onClick={() => metricEditor.create({ recorded_on: todayLondon() })}><Plus />Enter statistics</Button>}>Your platforms, real recorded figures and collaboration pipeline—without invented analytics.</PageHead>
    <div className="office-subnav">{[['accounts', 'Accounts & Metricool'], ['analytics', 'Manual analytics'], ['collabs', 'Collaborations']].map(([key, label]) => <Button key={key} variant="ghost" aria-pressed={activeView === key} onClick={() => onView(key ?? 'accounts')}>{label}</Button>)}</div>
    {activeView === 'accounts' && <div className="space-y-6"><Panel title="Metricool" action={<a href="https://metricool.com/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">Open Metricool <ArrowUpRight /></a>}>
      <div className="flex flex-col gap-5 rounded-md bg-elevated p-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="flex items-center gap-2 font-medium"><Unplug />Not connected</p><p className="mt-2 max-w-2xl text-sm text-muted-foreground">No authorised Metricool integration is configured. Use your external Metricool calendar and reports, then enter supported figures here. Scheduled posts, publishing and performance are not claimed by the Office.</p></div><Button variant="outline" onClick={() => onView('analytics')}>Manual workflow</Button></div>
    </Panel><Panel title="Platform Accounts">{<div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{SOCIALS.map(social => {
      const metric = social.name === 'YouTube' || social.name === 'Discord' ? 'subscribers' : 'followers';
      const latest = latestMetric(analytics.data ?? [], social.name, metric);
      const change = metricChange(analytics.data ?? [], social.name, metric);
      return <article key={social.name} className="rounded-md bg-elevated p-5"><div className="flex items-start justify-between gap-3"><div><h3 className="text-xl font-semibold">{social.name}</h3><p className="mt-1 text-sm text-muted-foreground">{social.handle}</p></div><a href={social.url} target="_blank" rel="noreferrer" aria-label={`Open ${social.name}`} className="text-subtle hover:text-foreground"><ArrowUpRight /></a></div>
        <p className="mt-5 font-display text-4xl">{latest?.value ?? '—'}<span className="office-meta ml-2 text-subtle">{latest ? metric.toUpperCase() : 'NO SAVED COUNT'}</span></p>
        <p className="office-meta mt-2 text-subtle">{latest ? `${change === null ? 'ONE ENTRY' : `${change >= 0 ? '+' : ''}${change} CHANGE`} / UPDATED ${fmtDate(latest.recorded_on).toUpperCase()}` : social.name === 'Twitch' && live.data?.state !== 'unavailable' ? 'LIVE STATUS AVAILABLE' : 'MANUAL STATISTICS ONLY'}</p>
        <Button size="sm" variant="ghost" className="mt-4 px-0" onClick={() => metricEditor.create({ platform: social.name, metric, recorded_on: todayLondon() })}>{latest ? 'Update statistics' : 'Enter statistics'}</Button>
      </article>;
    })}</div>}</Panel></div>}
    {activeView === 'analytics' && <Panel title="Manual Analytics" action={<Button size="sm" onClick={() => metricEditor.create({ recorded_on: todayLondon() })}><Plus />Add entry</Button>}><p className="mb-5 text-sm text-muted-foreground">Use figures from authorised platform dashboards or Metricool exports. Every row is something you entered.</p>{analytics.data?.length ? <div className="divide-y divide-line">{[...analytics.data].sort((a, b) => b.recorded_on.localeCompare(a.recorded_on)).map(row => <button key={row.id} onClick={() => metricEditor.edit(row as unknown as Record<string, unknown>)} className="grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 py-4 text-left"><span><span className="block font-medium">{row.platform} / {row.metric}</span><span className="office-meta mt-1 block text-subtle">{fmtDate(row.recorded_on).toUpperCase()}</span></span><span className="font-display text-3xl">{row.value}</span><Pencil className="text-subtle" /></button>)}</div> : <p className="text-muted-foreground">No manual statistics recorded.</p>}</Panel>}
    {activeView === 'collabs' && <Panel title="Collaborations" action={<Button size="sm" onClick={() => collabEditor.create()}><Plus />New collaboration</Button>}>{collabs.data?.length ? <div className="divide-y divide-line">{collabs.data.map(row => <button key={row.id} onClick={() => collabEditor.edit(row as unknown as Record<string, unknown>)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4 text-left"><span><span className="block text-lg font-medium">{row.name}</span><span className="office-meta mt-2 block text-subtle">{[row.platform, row.stage, row.planned_date ? fmtDate(row.planned_date) : null].filter(Boolean).join(' / ')}</span>{row.idea && <span className="mt-2 block text-sm text-muted-foreground">{row.idea}</span>}</span><Pencil className="text-subtle" /></button>)}</div> : <p className="text-muted-foreground">No collaborations saved yet.</p>}</Panel>}
    {metricEditor.dialog}{collabEditor.dialog}
  </>;
}
