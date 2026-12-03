import type { AllowanceNoticeProps } from '@/modules/chat/types/types';

/** The wall above the composer once an allowance is spent. */
export const AllowanceNotice = ({ title, children }: AllowanceNoticeProps) => (
  <p role="alert" className="mb-3 px-1.5 text-center text-[12.5px] text-muted-foreground">
    <span className="font-medium text-foreground">{title}</span> {children}
  </p>
);
