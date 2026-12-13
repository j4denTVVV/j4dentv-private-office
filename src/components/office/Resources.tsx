import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { CREATOR_RESOURCES } from '@/lib/office/resources';
import { rowsQuery } from '@/lib/office/workspace';
import { recordData } from '@/lib/office/personal';
import { useTable, type Row } from '@/lib/office/data';
import { PageHead, Panel } from './ui';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

export function Resources() {
  const records = useQuery(rowsQuery('office_records'));
  const table = useTable('office_records');
  const [editing, setEditing] = useState<{ name: string; url: string; row?: Row<'office_records'> } | null>(null);
  const [note, setNote] = useState('');
  function open(resource: { name: string; url: string }) {
    const row = records.data?.find(item => item.kind === 'library' && recordData(item)['url'] === resource.url);
    setEditing({ ...resource, ...(row ? { row } : {}) }); setNote(row?.body ?? '');
  }
  async function save(event: React.FormEvent) {
    event.preventDefault(); if (!editing) return;
    if (editing.row) await table.update.mutateAsync({ id: editing.row.id, body: note });
    else await table.insert.mutateAsync({ kind: 'library', title: editing.name, body: note, status: 'active', category: 'Creator tool', tags: [], data: { url: editing.url } });
    toast.success('Resource note saved'); setEditing(null);
  }
  return <>
    <PageHead label="J4DENTV / RESOURCES" title="CREATOR TOOLKIT.">The services behind the work, with your own private notes beside each one.</PageHead>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{CREATOR_RESOURCES.map(resource => {
      const saved = records.data?.find(item => item.kind === 'library' && recordData(item)['url'] === resource.url);
      return <Panel key={resource.name} title={resource.name} action={<a href={resource.url} target="_blank" rel="noreferrer" aria-label={`Open ${resource.name}`} className="text-subtle hover:text-foreground"><ArrowUpRight /></a>}><p className="min-h-10 text-sm text-muted-foreground">{resource.description}</p>{saved?.body && <p className="mt-4 rounded-md bg-elevated p-3 text-sm text-muted-foreground">{saved.body}</p>}<div className="mt-5 flex gap-2"><Button asChild size="sm" variant="outline"><a href={resource.url} target="_blank" rel="noreferrer">Open<ArrowUpRight /></a></Button><Button size="sm" variant="ghost" onClick={() => open(resource)}>{saved ? <Pencil /> : <Plus />}{saved ? 'Edit note' : 'Add note'}</Button></div></Panel>;
    })}</div>
    <Dialog open={!!editing} onOpenChange={openState => !openState && setEditing(null)}><DialogContent className="office max-w-md"><DialogTitle>{editing?.name} note</DialogTitle><form onSubmit={save}><textarea aria-label="Personal resource note" autoFocus className="oi mt-4 min-h-32 py-3" value={note} onChange={event => setNote(event.target.value)} placeholder="Private login reminders, workflow notes or useful links…" /><div className="mt-5 flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit">Save note</Button></div></form></DialogContent></Dialog>
  </>;
}
