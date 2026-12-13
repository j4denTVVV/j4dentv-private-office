import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus } from 'lucide-react';
import { rowsQuery, STAGES } from '@/lib/office/workspace';
import { MODULES } from '@/lib/office/fields';
import { useTable, type Row } from '@/lib/office/data';
import { fmtDate } from '@/lib/office/time';
import { useEditor } from './useEditor';
import { PageHead, Panel, Pill } from './ui';
import { Button } from '@/components/ui/button';

export function ContentStudio({ create, openId, view, onView, clearAction }: { create?: string; openId?: string; view: string; onView: (view: string) => void; clearAction: () => void }) {
  const content = useQuery(rowsQuery('content_projects'));
  const ideas = useQuery(rowsQuery('ideas'));
  const contentEditor = useEditor('content_projects', MODULES['studio']?.fields ?? [], 'content project', MODULES['studio']?.defaults ?? {});
  const ideaEditor = useEditor('ideas', MODULES['ideas']?.fields ?? [], 'idea', MODULES['ideas']?.defaults ?? {});
  const contentTable = useTable('content_projects');
  const activeView = view === 'ideas' ? 'ideas' : 'pipeline';
  useEffect(() => {
    if (create === 'content') { contentEditor.create(); clearAction(); }
    if (create === 'idea') { onView('ideas'); ideaEditor.create(); clearAction(); }
  }, [create]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (openId && content.data) { const row = content.data.find(item => item.id === openId); if (row) { contentEditor.edit(row as unknown as Record<string, unknown>); clearAction(); } }
  }, [openId, content.data]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>
    <PageHead label="J4DENTV / CONTENT" title="CONTENT STUDIO." aside={<Button onClick={() => activeView === 'ideas' ? ideaEditor.create() : contentEditor.create()}><Plus />New {activeView === 'ideas' ? 'idea' : 'content project'}</Button>}>Move every idea from first thought to published link without losing the details.</PageHead>
    <div className="office-subnav"><Button variant="ghost" aria-pressed={activeView === 'pipeline'} onClick={() => onView('pipeline')}>Content pipeline</Button><Button variant="ghost" aria-pressed={activeView === 'ideas'} onClick={() => onView('ideas')}>Ideas</Button></div>
    {activeView === 'pipeline' ? <>
      <p className="mb-5 text-sm text-muted-foreground">Drag cards between stages, or use each card’s stage menu. Publishing happens on the platform itself; the Office only records the link you provide.</p>
      <div className="office-pipeline">{STAGES.map(stage => <section key={stage} className="office-pipeline-column" onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); const id = event.dataTransfer.getData('text/content-id'); if (id) contentTable.update.mutate({ id, status: stage }); }}><div className="mb-4 flex items-center justify-between"><h2>{stage}</h2><span className="office-meta text-subtle">{content.data?.filter(item => item.status === stage).length ?? 0}</span></div>
        <div className="space-y-3">{content.data?.filter(item => item.status === stage).map(item => <ContentCard key={item.id} item={item} onEdit={() => contentEditor.edit(item as unknown as Record<string, unknown>)} onMove={status => contentTable.update.mutate({ id: item.id, status })} />)}</div>
      </section>)}</div>
      {!content.isPending && !content.data?.length && <div className="office-panel"><p className="text-muted-foreground">No content projects yet. Start with an idea or create your first project.</p><Button className="mt-4" variant="outline" onClick={() => contentEditor.create()}><Plus />New content project</Button></div>}
    </> : <Panel title="Idea Library" action={<Button size="sm" onClick={() => ideaEditor.create()}><Plus />Add idea</Button>}>
      {ideas.data?.length ? <div className="divide-y divide-line">{ideas.data.map(idea => <div key={idea.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4"><div className="min-w-0"><p className="break-words text-lg font-medium">{idea.title}</p><p className="office-meta mt-2 text-subtle">{[idea.category, idea.priority, idea.status].join(' / ')}</p>{idea.description && <p className="mt-2 text-sm text-muted-foreground">{idea.description}</p>}</div><Button variant="ghost" size="icon" aria-label={`Edit ${idea.title}`} onClick={() => ideaEditor.edit(idea as unknown as Record<string, unknown>)}><Pencil /></Button></div>)}</div> : <p className="text-muted-foreground">No ideas saved yet. Capture one before it gets away.</p>}
    </Panel>}
    {contentEditor.dialog}{ideaEditor.dialog}
  </>;
}
function ContentCard({ item, onEdit, onMove }: { item: Row<'content_projects'>; onEdit: () => void; onMove: (status: string) => void }) {
  return <article draggable onDragStart={event => { event.dataTransfer.setData('text/content-id', item.id); event.dataTransfer.effectAllowed = 'move'; }} className="office-content-card">
    <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="break-words font-medium">{item.title}</p><p className="office-meta mt-2 text-subtle">{item.platform ?? 'CONTENT'} / {item.format ?? 'UNSET'}</p></div><Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" aria-label={`Edit ${item.title}`} onClick={onEdit}><Pencil /></Button></div>
    {item.description && <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>}
    <div className="mt-4 flex items-center justify-between gap-2"><span className="office-meta text-subtle">{item.due_date ? fmtDate(item.due_date, { day: 'numeric', month: 'short' }).toUpperCase() : 'NO DEADLINE'}</span><Pill tone="quiet">{item.status}</Pill></div>
    <select aria-label={`Move ${item.title} to stage`} className="oi mt-3 h-9 text-xs" value={item.status} onChange={event => onMove(event.target.value)}>{STAGES.map(stage => <option key={stage} value={stage}>{stage}</option>)}</select>
  </article>;
}
