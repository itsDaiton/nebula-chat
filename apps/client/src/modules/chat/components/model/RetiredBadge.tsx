import { resources } from '@/resources';

export const RetiredBadge = () => (
  <span className="rounded-sm bg-border-strong px-1.5 text-xs font-medium text-foreground opacity-50">
    {resources.chat.modelPicker.retired}
  </span>
);
