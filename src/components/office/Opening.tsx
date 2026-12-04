import { WelcomeIntro } from '@/components/site/WelcomeIntro';

export function Opening({close,replay=false}:{close:()=>void;replay?:boolean}) {
  return <WelcomeIntro onClose={close} replay={replay}/>;
}
