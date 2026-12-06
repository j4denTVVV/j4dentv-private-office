import { describe, expect, it } from 'vitest';
import { onAirSegments, openPriorities } from '@/lib/office/home';

describe('Home priorities', () => {
  it('excludes completed tasks', () => {
    expect(openPriorities([{ status: 'done', priority: 'high', due_date: null }])).toEqual([]);
  });
  it('shows high priority before medium and low', () => {
    const tasks = ['low', 'high', 'medium'].map(priority => ({ priority, status: 'todo', due_date: null }));
    expect(openPriorities(tasks).map(task => task.priority)).toEqual(['high', 'medium', 'low']);
  });
});

describe('On-air run of show', () => {
  const segments = [{ status: 'in_progress', name: 'Opener' }, { status: 'upcoming', name: 'Main game' }];
  it('does not claim segments are on air while Twitch is offline', () => {
    expect(onAirSegments(segments, false)).toEqual({ current: undefined, next: undefined });
  });
  it('shows the current and next segment only when live', () => {
    const result = onAirSegments(segments, true);
    expect(result.current?.name).toBe('Opener');
    expect(result.next?.name).toBe('Main game');
  });
});