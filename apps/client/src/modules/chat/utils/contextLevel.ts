import type { ContextLevel } from '@/modules/chat/types/types';

const WARNING_FROM = 70;
const CRITICAL_FROM = 90;

export const levelFor = (percent: number): ContextLevel => {
  if (percent >= CRITICAL_FROM) return 'critical';
  return percent >= WARNING_FROM ? 'warning' : 'normal';
};

export const levelColor: Record<ContextLevel, string> = {
  normal: 'text-muted-foreground',
  warning: 'text-warning',
  critical: 'text-destructive',
};
