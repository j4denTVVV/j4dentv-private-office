import type { Row } from './data';
import { fromLondonInput } from './time';
export function nextPlannedStream(streams:Row<'streams'>[],now=new Date()) {
 return streams.filter(s=>!s.is_template&&!['completed','done','cancelled'].includes(s.status)&&s.stream_date&&new Date(fromLondonInput(`${s.stream_date}T${s.start_time?.slice(0,5)??'23:59'}`))>=now).sort((a,b)=>`${a.stream_date} ${a.start_time??'23:59'}`.localeCompare(`${b.stream_date} ${b.start_time??'23:59'}`))[0];
}
export function goalProgress(current:number|null,target:number) {
 if(current===null||target<=0)return null;
 return {remaining:Math.max(0,target-current),percent:Math.min(100,Math.max(0,current/target*100))};
}
