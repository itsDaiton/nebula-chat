import { DetailEmpty } from '@/modules/admin/shared/components/page/DetailEmpty';
import { DetailBody } from '@/modules/admin/usage/components/detail/DetailBody';
import { useUnpin } from '@/modules/admin/usage/hooks/useUnpin';
import type { DetailShellProps } from '@/modules/admin/usage/types/types';
import { PanelCloseButton } from '@/shared/components/PanelCloseButton';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { FieldError } from '@/shared/components/ui/field';
import { formatUtcDate } from '@/shared/utils/format/date';

/** What the Model and the Agent detail share: the header with its unpin, the day, and the states of the read. */
export const DetailShell = ({
  text,
  icon,
  title,
  subtitle,
  day,
  isLoading,
  isError,
  detail,
  onClose,
}: DetailShellProps) => {
  const unpin = useUnpin(onClose);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[22px] overflow-y-auto p-3.5 pl-4">
      <div className="flex items-center gap-3">
        {icon}
        <div className="min-w-0 grow">
          <h2 className="truncate text-base font-medium">{title}</h2>
          {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        <PanelCloseButton label={text.close} onClick={unpin} />
      </div>
      {day && (
        <div className="-mb-3 text-xs font-medium text-muted-foreground">{formatUtcDate(day)}</div>
      )}
      {!title && !isLoading && <DetailEmpty hint={text.empty} />}
      {isLoading && (
        <output aria-label={text.loading} className="flex flex-col gap-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-14" />
        </output>
      )}
      {isError && <FieldError>{text.loadFailed}</FieldError>}
      {detail && (
        <DetailBody
          detail={detail}
          countLabel={text.count}
          count={detail.count}
          trendLabel={text.trendLabel}
        />
      )}
    </div>
  );
};
