import { resources } from '@/resources';

export const RetiredBadge = () => (
  <span className="rounded-sm border border-dashed border-border-strong px-1.5 font-mono text-2xs text-muted-foreground">
    {resources.chat.modelPicker.retired}
  </span>
);
