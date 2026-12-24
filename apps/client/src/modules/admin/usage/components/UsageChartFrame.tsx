import type { UsageChartFrameProps } from '@/modules/admin/usage/types/types';

export const UsageChartFrame = ({ title, children }: UsageChartFrameProps) => (
  <div className="min-w-0 rounded-lg border border-border bg-panel px-4 py-3.5">
    <div className="pb-2 text-sm text-muted-foreground">{title}</div>
    {children}
  </div>
);
