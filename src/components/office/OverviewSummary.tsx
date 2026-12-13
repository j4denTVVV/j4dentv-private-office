import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { CalendarDays, Check, CheckSquare, Clapperboard, Target, ArrowUpRight } from 'lucide-react';
import { useTable, type Row } from '@/lib/office/data';
import { rowsQuery } from '@/lib/office/workspace';
import { nextPlannedStream, goalProgress } from '@/lib/office/overview';
import { openPriorities } from '@/lib/office/home';
import { todayLondon, fmt, fmtDate, londonDay } from '@/lib/office/time';
import { Button } from '@/components/ui/button';
import { ProgressBar } from './ui';

export function OverviewStats() {
  const tasks = useQuery(rowsQuery('tasks'));
  const projects = useQuery(rowsQuery('content_projects'));
  const goals = useQuery(rowsQuery('goals'));
  const streams = useQuery(rowsQuery('streams'));
  const taskTable = useTable('tasks');
  const next = nextPlannedStream(streams.data ?? []);
  const today = todayLondon();
  const allTasks = tasks.data ?? [];
  const dueToday = allTasks.filter(task => task.due_date === today && task.status !== 'done');
  const doneToday = allTasks.filter(task => task.completed_at && londonDay(task.completed_at) === today);
  const nextTask = openPriorities(dueToday)[0] ?? openPriorities(allTasks)[0];
  const activeContent = (projects.data ?? []).filter(project => !['published', 'archived', 'cancelled'].includes(project.status));
  const goal = goals.data?.find(item => item.status === 'active');
  const progress = goal ? goalProgress(goal.current, goal.target) : null;
  return <div className="office-stat-grid">
    <section className="office-stat"><div className="flex items-center justify-between"><span className="office-meta text-muted-foreground">NEXT STREAM</span><CalendarDays /></div>
      <p className="office-number mt-5">{streams.isPending ? '—' : next?.stream_date ? fmtDate(next.stream_date, { day: 'numeric', month: 'short' }).toUpperCase() : 'NOT SET'}</p>
      <p className="mt-2 truncate text-sm font-medium">{next?.title ?? 'Nothing scheduled'}</p><p className="office-meta mt-2 truncate text-subtle">{next ? `${next.start_time?.slice(0, 5) ?? 'TIME NOT SET'} / ${next.platform ?? 'TWITCH'}` : 'PLAN YOUR NEXT STREAM'}</p>
      <Button asChild size="sm" variant="ghost" className="mt-4 px-0"><Link to="/plan" search={next ? {} : { new: 'stream' }}>{next ? 'Open Live Planner' : 'Plan stream'}<ArrowUpRight /></Link></Button>
    </section>
    <section className="office-stat"><div className="flex items-center justify-between"><span className="office-meta text-muted-foreground">TASKS TODAY</span><CheckSquare /></div>
      <p className="office-number mt-5">{dueToday.length}<span className="ml-3 text-xl text-subtle">DUE</span></p><p className="office-meta mt-2 text-subtle">{doneToday.length} COMPLETED TODAY</p>
      {nextTask ? <div className="mt-3 flex items-center gap-2"><Button size="icon" variant="outline" className="h-6 w-6 shrink-0 rounded-full" aria-label={`Complete ${nextTask.title}`} onClick={() => taskTable.update.mutate({ id: nextTask.id, status: 'done', completed_at: new Date().toISOString() })} /><span className="truncate text-sm">{nextTask.title}</span></div> : <p className="mt-3 text-sm text-muted-foreground">Nothing due right now.</p>}
    </section>
    <section className="office-stat"><div className="flex items-center justify-between"><span className="office-meta text-muted-foreground">CONTENT IN PROGRESS</span><Clapperboard /></div>
      <p className="office-number mt-5">{activeContent.length}</p><p className="mt-2 truncate text-sm font-medium">{activeContent[0]?.title ?? 'No active content'}</p><p className="office-meta mt-2 truncate text-subtle">{activeContent[0] ? `${activeContent[0].platform ?? 'CONTENT'} / ${activeContent[0].status}` : 'YOUR PIPELINE IS CLEAR'}</p>
      <Button asChild size="sm" variant="ghost" className="mt-4 px-0"><Link to="/studio" search={{}}>Content Studio<ArrowUpRight /></Link></Button>
    </section>
    <section className="office-stat"><div className="flex items-center justify-between"><span className="office-meta text-muted-foreground">CURRENT GOAL</span><Target /></div>
      <p className="office-number mt-5">{progress ? `${progress.percent.toFixed(0)}%` : '—'}</p><p className="mt-2 truncate text-sm font-medium">{goal?.title ?? 'No active goal'}</p>
      {progress ? <><ProgressBar value={progress.percent} label={`${goal?.title} progress`} /><p className="office-meta mt-2 text-subtle">{goal?.current ?? 0} / {goal?.target} {goal?.unit ?? ''}</p></> : <p className="mt-3 text-sm text-muted-foreground">Add a target in Growth.</p>}
      <Button asChild size="sm" variant="ghost" className="mt-4 px-0"><Link to="/growth" search={{}}>Open Growth<ArrowUpRight /></Link></Button>
    </section>
  </div>;
}
