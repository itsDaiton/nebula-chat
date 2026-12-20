import { resources } from '@/resources';

export const RetiredBadge = () => (
  <span className="rounded border border-dashed border-border-strong px-1.5 font-mono text-[10.5px] text-muted-foreground">
    {resources.chat.modelPicker.retired}
  </span>
);
