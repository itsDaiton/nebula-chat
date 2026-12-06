import { XIcon } from 'lucide-react';
import type { UsageDetailFrameProps } from '@/modules/admin/usage/types/types';
import { UsageDetailSkeleton } from '@/modules/admin/usage/components/UsageDetailSkeleton';
import { formatUtcDate } from '@/shared/utils/format/date';
import { IconButton } from '@/shared/components/ui/icon-button';

/** The right panel's shell for a Model or an Agent: its heading, the day, then the empty, loading, failed or loaded body. */
export const UsageDetailFrame = ({
  logo,
  title,
  subtitle,
  texts,
  day,
  empty,
  loading,
  failed,
  onUnpin,
  children,
}: UsageDetailFrameProps) => (
  <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-3.5">
    <div className="flex items-center gap-2.5">
      {logo}
      <div className="min-w-0 grow">
        <h2 className="truncate text-[15px] font-semibold">{title}</h2>
        {subtitle && <p className="m-0 truncate font-mono text-xs text-faint">{subtitle}</p>}
      </div>
      <IconButton variant="ghost" size="icon" label={texts.close} onClick={onUnpin}>
        <XIcon />
      </IconButton>
    </div>
    {day && <div className="text-[13px] text-foreground-secondary">{formatUtcDate(day)}</div>}
    {empty && <p className="text-[12.5px] text-muted-foreground">{texts.empty}</p>}
    {loading && <UsageDetailSkeleton label={texts.loading} />}
    {failed && <p className="text-[12.5px] text-muted-foreground">{texts.loadFailed}</p>}
    {children}
  </div>
);
