type PriorityTask = { status: string; priority: string; due_date: string | null };
const priorityOrder: Record<string, number> = { high: 0, medium: 1, low: 2 };

export function openPriorities<T extends PriorityTask>(tasks: T[]): T[] {
  return tasks.filter(task => !['done', 'completed', 'cancelled'].includes(task.status)).sort((a, b) =>
    (priorityOrder[a.priority] ?? 1) - (priorityOrder[b.priority] ?? 1)
    || (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'));
}

export function onAirSegments<T extends { status: string }>(segments: T[], live: boolean) {
  return {
    current: live ? segments.find(segment => segment.status === 'in_progress') : undefined,
    next: live ? segments.find(segment => segment.status === 'upcoming') : undefined,
  };
}
