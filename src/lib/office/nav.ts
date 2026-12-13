export const OFFICE_SECTIONS = [
 {label:'Overview',to:'/hq',icon:'overview'},
 {label:'Plan',to:'/plan',icon:'plan'},
 {label:'Content',to:'/studio',icon:'content'},
 {label:'Social',to:'/social',icon:'social'},
 {label:'Growth',to:'/growth',icon:'growth'},
 {label:'Equipment',to:'/equipment',icon:'equipment'},
 {label:'Resources',to:'/resources',icon:'resources'},
 {label:'Website',to:'/website',icon:'website'},
 {label:'Settings',to:'/settings',icon:'settings'},
] as const;
export const NAV_GROUPS = [{group:'Office',items:OFFICE_SECTIONS}] as const;
export type OfficePath=(typeof OFFICE_SECTIONS)[number]['to']|'/tasks';
export function titleFor(path:string) { if(path==='/tasks')return 'Tasks'; return OFFICE_SECTIONS.find(i=>path.startsWith(i.to))?.label??'Private Office'; }
export const QUICK_ADD=[
 {label:'Task',to:'/tasks',type:'Task'},
 {label:'Stream',to:'/plan',type:'stream'},
 {label:'Content idea',to:'/studio',type:'idea'},
 {label:'Content project',to:'/studio',type:'content'},
 {label:'Calendar event',to:'/plan',type:'event'},
 {label:'Collaboration',to:'/social',type:'collab'},
 {label:'Goal',to:'/growth',type:'goal'},
 {label:'Equipment item',to:'/equipment',type:'equipment'},
] as const;
export const newSearch=(s:Record<string,unknown>):{new?:string|undefined;open?:string|undefined;view?:string|undefined}=>({new:typeof s['new']==='string'?s['new']:undefined,open:typeof s['open']==='string'?s['open']:undefined,view:typeof s['view']==='string'?s['view']:undefined});
export const OPENING_KEY='office-opening-played';
