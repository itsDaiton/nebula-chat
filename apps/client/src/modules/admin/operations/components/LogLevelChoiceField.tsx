import { AdminSegmented } from '@/modules/admin/shared/components/AdminSegmented';
import type { LogLevelChoiceFieldProps } from '@/modules/admin/operations/types/types';

/** One labelled choice in the log level panel. */
export const LogLevelChoiceField = <T extends string | number>(
  props: LogLevelChoiceFieldProps<T>,
) => (
  <div className="flex flex-col gap-2">
    <span className="text-[13px] font-medium">{props.label}</span>
    <div>
      <AdminSegmented {...props} />
    </div>
  </div>
);
