import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { LOGO } from '@/lib/site';
import { Button } from '@/components/ui/button';
export const WELCOME_INTRO_KEY='hasSeenPrivateOfficeIntro';
export function WelcomeIntro({onClose,replay=false}:{onClose?:()=>void;replay?:boolean}) {
 const [active,setActive]=useState(false);
 useEffect(()=>{try{if(!replay&&sessionStorage.getItem(WELCOME_INTRO_KEY)){onClose?.();return;}sessionStorage.setItem(WELCOME_INTRO_KEY,'1')}catch{}if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){onClose?.();return;}setActive(true)},[onClose,replay]);
 useEffect(()=>{if(!active)return;const before=document.body.style.overflow;const html=document.documentElement.style.overflow;document.body.style.overflow='hidden';document.documentElement.style.overflow='hidden';const dismiss=()=>{setActive(false);onClose?.()};const timer=setTimeout(dismiss,900);const key=(e:KeyboardEvent)=>{if(e.key==='Escape')dismiss()};const preference=window.matchMedia('(prefers-reduced-motion: reduce)');const reduce=()=>{if(preference.matches)dismiss()};window.addEventListener('keydown',key);preference.addEventListener('change',reduce);return()=>{clearTimeout(timer);document.body.style.overflow=before;document.documentElement.style.overflow=html;window.removeEventListener('keydown',key);preference.removeEventListener('change',reduce)}},[active,onClose]);
 const dismiss=()=>{setActive(false);onClose?.()};
 if(!active)return null;
 return <motion.div role="dialog" aria-label="Welcome to Private Office" aria-modal="true" className="welcome-intro fixed inset-0 z-[100] grid place-items-center" onClick={dismiss} initial={{opacity:1}} exit={{opacity:0}} transition={{duration:.2}}><div className="text-center"><motion.img src={LOGO} alt="4TV" className="mx-auto h-16 w-auto" initial={{opacity:0}} animate={{opacity:1}} transition={{duration:.3}}/><motion.p className="office-meta mt-7 text-muted-foreground" initial={{opacity:0,y:4}} animate={{opacity:1,y:0}} transition={{delay:.15,duration:.3}}>THE PRIVATE OFFICE</motion.p></div><Button className="absolute bottom-8 right-8" variant="ghost" onClick={dismiss}>Skip intro</Button></motion.div>;
}
