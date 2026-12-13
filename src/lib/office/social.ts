import type { Row } from './data';

export function latestMetric(entries: Row<'analytics_entries'>[], platform: string, metric: string) {
  return entries
    .filter(entry => entry.platform.toLowerCase() === platform.toLowerCase() && entry.metric.toLowerCase() === metric.toLowerCase())
    .sort((a, b) => b.recorded_on.localeCompare(a.recorded_on) || b.created_at.localeCompare(a.created_at))[0];
}

export function metricChange(entries: Row<'analytics_entries'>[], platform: string, metric: string) {
  const rows = entries
    .filter(entry => entry.platform.toLowerCase() === platform.toLowerCase() && entry.metric.toLowerCase() === metric.toLowerCase())
    .sort((a, b) => a.recorded_on.localeCompare(b.recorded_on) || a.created_at.localeCompare(b.created_at));
  const latest = rows.at(-1);
  const previous = rows.at(-2);
  if (!latest || !previous) return null;
  return latest.value - previous.value;
}
