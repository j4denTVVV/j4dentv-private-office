import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { tasksQuery } from '@/lib/office/queries';
import { rowsQuery } from '@/lib/office/workspace';
import { newSearch } from '@/lib/office/nav';
import { OverviewStats } from '@/components/office/OverviewSummary';
import { LivePanel, WorkingOnPanel, FocusPanel, Timetable, RoadTo1K, MilestonesPanel, SocialPulse, RecentActivity, type TimetableView } from '@/components/office/HomePanels';
import { RunOfShow } from '@/components/office/RunOfShow';
import { OfficeRouteError, OfficeNotFound } from '@/components/office/RouteStates';

export const Route = createFileRoute('/_authenticated/hq')({
  validateSearch: newSearch,
  loader: ({ context }) => context.queryClient.ensureQueryData(tasksQuery),
  head: () => ({ meta: [
    { title: 'The Office — J4denTV Private Office' },
    { name: 'description', content: 'J4denTV’s private creator control room.' },
    { name: 'robots', content: 'noindex, nofollow' },
    { property: 'og:title', content: 'The Office — J4denTV Private Office' },
    { property: 'og:description', content: 'Everything behind J4denTV.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  errorComponent: OfficeRouteError,
  notFoundComponent: OfficeNotFound,
  component: Hq,
});

function greeting() {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/London' }).format(new Date()));
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

function Hq() {
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const { data: settings } = useQuery(rowsQuery('office_settings'));
  const search = Route.useSearch();
  const navigate = useNavigate();
  const view: TimetableView = ['today', 'tomorrow', 'week', 'calendar'].includes(search.view ?? '') ? search.view as TimetableView : 'today';
  const name = settings?.[0]?.display_name || 'Jaden';
  return <div>
    <header className="office-hero">
      <div><p className="office-meta text-subtle">J4DENTV / PRIVATE OFFICE</p><h1 className="office-title mt-3">THE OFFICE.</h1><p className="mt-3 text-muted-foreground">Everything behind J4denTV.</p></div>
      <p className="office-greeting">{greeting()}, {name}.<span>Your creator business, in one place.</span></p>
    </header>
    <OverviewStats />
    <div className="office-grid mt-6">
      <div className="min-w-0 space-y-6"><Timetable view={view} onView={next => void navigate({ to: '/hq', search: { view: next }, replace: true })} /><RunOfShow /><SocialPulse /></div>
      <div className="min-w-0 space-y-6"><LivePanel /><FocusPanel tasks={tasks} /><WorkingOnPanel tasks={tasks} /><RoadTo1K /><MilestonesPanel /><RecentActivity /></div>
    </div>
  </div>;
}
