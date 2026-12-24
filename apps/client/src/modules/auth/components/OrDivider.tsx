import { resources } from '@/resources';

export const OrDivider = () => (
  <div className="mt-4 mb-0.5 flex items-center gap-2.5 text-xs text-faint">
    <span className="h-px flex-1 bg-border" />
    {resources.auth.page.or}
    <span className="h-px flex-1 bg-border" />
  </div>
);
