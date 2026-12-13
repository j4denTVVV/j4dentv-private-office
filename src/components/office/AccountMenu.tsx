import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, LockKeyhole, RotateCcw, Settings } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import avatar from '@/assets/j4-avatar.png.asset.json';
import { supabase } from '@/integrations/supabase/client';
import { rowsQuery } from '@/lib/office/workspace';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuItem } from '@/components/ui/dropdown-menu';

export function AccountMenu({ lock, settingsOpen, setSettingsOpen }: { lock: () => Promise<void>; settingsOpen: boolean; setSettingsOpen: (open: boolean) => void }) {
  const { data, isError } = useQuery(rowsQuery('office_settings'));
  const settings = data?.[0];
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [opening, setOpening] = useState(true);
  const [reduce, setReduce] = useState(false);
  const [busy, setBusy] = useState(false);
  function initialise() {
    setName(settings?.display_name ?? 'J4');
    setOpening(settings?.play_opening ?? true);
    setReduce(settings?.reduce_motion ?? false);
  }
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) throw new Error('Please sign in again.');
      const { error } = await supabase.from('office_settings').upsert({ owner_id: auth.user.id, display_name: name.trim() || 'J4', play_opening: opening, reduce_motion: reduce });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ['office_settings'] });
      toast.success('Preferences saved'); setSettingsOpen(false);
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not save preferences.'); }
    finally { setBusy(false); }
  }
  return <>
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Profile and account" className="ml-1 h-10 w-10 shrink-0 overflow-hidden rounded-full border border-line-strong p-0"><img src={avatar.url} alt="J4denTV profile" className="h-full w-full object-cover" /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="office w-56 bg-elevated p-2">
        <DropdownMenuLabel>{settings?.display_name || 'J4denTV'}<span className="mt-1 block text-xs font-normal text-muted-foreground">Private Office</span></DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => { initialise(); setSettingsOpen(true); }}><Settings />Preferences</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => window.dispatchEvent(new Event('office-replay'))}><RotateCcw />Replay welcome</DropdownMenuItem>
        <DropdownMenuItem asChild><Link to="/"><ArrowUpRight />Public website</Link></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void lock()}><LockKeyhole />Lock Office</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <Dialog open={settingsOpen} onOpenChange={o => { if (o) initialise(); setSettingsOpen(o); }}>
      <DialogContent className="office max-w-md" onOpenAutoFocus={initialise}>
        <DialogTitle className="text-xl font-semibold">Office preferences</DialogTitle>
        {isError ? <p role="alert" className="text-sm text-destructive">Could not load your saved preferences.</p> : <form onSubmit={save} className="mt-3 space-y-5">
          <label className="block text-sm">Display name<input className="oi mt-2 h-11" value={name} onChange={e => setName(e.target.value)} maxLength={80} /></label>
          <label className="flex items-center justify-between gap-4 text-sm">Welcome on entry<input type="checkbox" className="h-4 w-4 accent-foreground" checked={opening} onChange={e => setOpening(e.target.checked)} /></label>
          <label className="flex items-center justify-between gap-4 text-sm">Reduce motion<input type="checkbox" className="h-4 w-4 accent-foreground" checked={reduce} onChange={e => setReduce(e.target.checked)} /></label>
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setSettingsOpen(false)}>Cancel</Button><Button type="submit" disabled={busy || !data}>{busy ? 'Saving…' : 'Save preferences'}</Button></div>
        </form>}
      </DialogContent>
    </Dialog>
  </>;
}