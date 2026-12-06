import type { UsageChartFrameProps } from '@/modules/admin/usage/types/types';

/** The card around a usage chart: its title, then the chart. */
export const UsageChartFrame = ({ title, children }: UsageChartFrameProps) => (
  <div className="min-w-0 rounded-xl border border-border bg-panel px-4 py-3.5">
    <div className="pb-2 text-[13px] text-muted-foreground">{title}</div>
    {children}
  </div>
);
