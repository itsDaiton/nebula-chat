import type { StateMessageProps } from '@/shared/types/types';

/** What a surface shows in place of its content when that is empty or failed to load: icon, title, one line, action. */
export const StateMessage = ({
  icon: Icon,
  title,
  description,
  action,
  role,
}: StateMessageProps) => (
  <div
    role={role}
    className="m-auto flex max-w-[420px] flex-col items-center gap-1 px-6 pt-10 pb-[90px] text-center text-sm text-muted-foreground"
  >
    <Icon aria-hidden className="mb-2.5 size-5" />
    <p className="text-base font-medium text-foreground">{title}</p>
    {description && <p>{description}</p>}
    {action && <div className="mt-3.5">{action}</div>}
  </div>
);
