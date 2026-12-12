import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Clock3 } from 'lucide-react';
import { getLiveStatus } from '@/lib/twitch.functions';

export function useOfficeLive() {
 const fetchLive=useServerFn(getLiveStatus);
 return useQuery({queryKey:['twitch-live'],queryFn:()=>fetchLive(),refetchInterval:60_000,staleTime:60_000,retry:false});
}
export function LiveIndicator() {
 const {data,isPending}=useOfficeLive();
 const live=data?.state==='live';
 const scheduled=data?.state==='offline'&&!!data.next;
 const label=live?'LIVE':scheduled?'SCHEDULED':data?.state==='offline'?'OFFLINE':isPending?'CHECKING':'UNKNOWN';
 return <span className="office-live" data-live={live} aria-label={`Twitch status: ${label}`}>
  {scheduled?<Clock3 className="h-3.5 w-3.5"/>:<span className="office-live-dot"/>}
  <span>{label}</span>{live&&<span aria-hidden className="office-wave"><i/><i/><i/><i/></span>}
 </span>;
}
