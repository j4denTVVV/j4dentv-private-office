export const NAV_GROUPS = [
 {group:'Personal',items:[{label:'Home',to:'/hq',icon:'home'},{label:'Inbox',to:'/inbox',icon:'inbox'},{label:'Calendar',to:'/calendar',icon:'calendar'}]},
 {group:'Work',items:[{label:'Projects',to:'/projects',icon:'projects'},{label:'Workshop',to:'/workshop',icon:'workshop'},{label:'People',to:'/people',icon:'people'}]},
 {group:'Knowledge',items:[{label:'Library',to:'/library',icon:'library'},{label:'Playbooks',to:'/playbooks',icon:'playbooks'}]},
 {group:'Progress',items:[{label:'Review',to:'/review',icon:'review'},{label:'Focus',to:'/focus',icon:'focus'}]},
 {group:'Account',items:[{label:'Settings',to:'/settings',icon:'settings'}]},
] as const;
export type OfficePath=(typeof NAV_GROUPS)[number]['items'][number]['to']|'/tasks';
export function titleFor(path:string) { if(path==='/tasks')return 'Tasks'; for(const g of NAV_GROUPS)for(const i of g.items)if(path.startsWith(i.to))return i.label;return 'Private Office'; }
export const QUICK_ADD=[{label:'Capture',to:'/inbox',type:'capture'},{label:'Project',to:'/projects',type:'project'},{label:'Concept',to:'/workshop',type:'concept'},{label:'Task',to:'/tasks',type:'Task'}] as const;
export const newSearch=(s:Record<string,unknown>):{new?:string|undefined}=>({new:typeof s['new']==='string'?s['new']:undefined});
export const OPENING_KEY='office-opening-played';
