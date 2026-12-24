import { XIcon } from 'lucide-react';
import { UsageDetailBody } from '@/modules/admin/usage/components/UsageDetailBody';
import { useUnpin } from '@/modules/admin/usage/hooks/useUnpin';
import type { UsageDetailShellProps } from '@/modules/admin/usage/types/types';
import { IconButton } from '@/shared/components/ui/icon-button';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { formatUtcDate } from '@/shared/utils/format/date';

const NOTE = 'text-sm text-muted-foreground';

/** What the Model and the Agent detail share: the header with its unpin, the day, and the states of the read. */
export const UsageDetailShell = ({
  text,
  icon,
  title,
  subtitle,
  day,
  isLoading,
  isError,
  detail,
  onClose,
}: UsageDetailShellProps) => {
  const unpin = useUnpin(onClose);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[22px] overflow-y-auto p-3.5 pl-4">
      <div className="flex items-center gap-3">
        {icon}
        <div className="min-w-0 grow">
          <h2 className="truncate text-lg leading-[1.3] font-medium">{title}</h2>
          {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        <IconButton variant="ghost" size="icon" label={text.close} onClick={unpin}>
          <XIcon />
        </IconButton>
      </div>
      {day && (
        <div className="-mb-3 text-xs font-medium text-muted-foreground">{formatUtcDate(day)}</div>
      )}
      {!title && !isLoading && <p className={NOTE}>{text.empty}</p>}
      {isLoading && (
        <output aria-label={text.loading} className="flex flex-col gap-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-14" />
        </output>
      )}
      {isError && <p className={NOTE}>{text.loadFailed}</p>}
      {detail && (
        <UsageDetailBody
          detail={detail}
          countLabel={text.count}
          count={detail.count}
          trendLabel={text.trendLabel}
        />
      )}
    </div>
  );
};
