import { UsersIcon } from 'lucide-react';
import { GetModelUsageSeriesAudience } from '@/libs/api/generated/model/getModelUsageSeriesAudience';
import { AdminFilterChip } from '@/modules/admin/shared/components/AdminFilterChip';
import { FILTER_CHIP_TRIGGER } from '@/modules/admin/shared/utils/filterChipTrigger';
import type { UsageAudienceFilterProps } from '@/modules/admin/usage/types/types';
import { resources } from '@/resources';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';

const text = resources.admin.usage;
const audiences = Object.values(GetModelUsageSeriesAudience);

/** Whose usage the page counts: everyone's, or only that of Registered Users or Guests. */
export const UsageAudienceFilter = ({ audience, onChange }: UsageAudienceFilterProps) => (
  <AdminFilterChip active={audience !== 'all'}>
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={text.audienceIs(text.audiences[audience])}
        className={FILTER_CHIP_TRIGGER}
      >
        <UsersIcon />
        {text.audiences[audience]}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuRadioGroup value={audience} onValueChange={onChange}>
          {audiences.map((value) => (
            <DropdownMenuRadioItem key={value} value={value}>
              {text.audiences[value]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  </AdminFilterChip>
);
