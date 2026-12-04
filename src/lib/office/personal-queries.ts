import { queryOptions, type QueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Row, TName } from './data';

// Read in bounded pages so saved records beyond the Data API limit are retained.
export function officeQuery<T extends TName>(table:T) {
 return queryOptions({queryKey:[table],queryFn:async():Promise<Row<T>[]>=>{
  const all:Row<T>[]=[];
  for(let offset=0;;offset+=250) {
   const {data,error}=await supabase.from(table).select('*').order(table==='office_recent'?'opened_at':'created_at',{ascending:false}).range(offset,offset+249);
   if(error) throw error;
   const rows=(data??[]) as unknown as Row<T>[]; all.push(...rows); if(rows.length<250) break;
  }
  return all;
 }});
}
export const PERSONAL_TABLES=['office_records','tasks','events','office_recent','office_links','activity','office_settings'] as const;
export async function loadOffice(qc:QueryClient) { await Promise.all(PERSONAL_TABLES.map(t=>qc.ensureQueryData(officeQuery(t)))); }
