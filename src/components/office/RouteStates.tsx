import { useRouter } from '@tanstack/react-router';
import type { ErrorComponentProps } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';

export function OfficeRouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return <div className="office-panel py-10">
    <p className="office-meta text-subtle">WORKSPACE UNAVAILABLE</p>
    <h1 className="office-h mt-3">This page didn’t load.</h1>
    <p className="mt-3 text-muted-foreground">{error instanceof Error ? error.message : 'Please try again.'}</p>
    <Button className="mt-6" onClick={() => { void router.invalidate(); reset(); }}>Try again</Button>
  </div>;
}

export function OfficeNotFound() {
  return <div className="office-panel py-10">
    <p className="office-meta text-subtle">PRIVATE OFFICE</p>
    <h1 className="office-h mt-3">Nothing here.</h1>
    <p className="mt-3 text-muted-foreground">This record or page could not be found.</p>
  </div>;
}
