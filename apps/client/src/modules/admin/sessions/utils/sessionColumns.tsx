import { getRouteApi } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { AdminSessionListItem } from '@/libs/api/generated/model/adminSessionListItem';
import { DEFAULT_SESSION_ORDER } from '@/modules/admin/sessions/utils/sessionQueryOptions';
import { OwnerLink } from '@/modules/admin/shared/components/table/OwnerLink';
import { SortHeader } from '@/modules/admin/shared/components/table/SortHeader';
import { LINK_CELL, RIGHT_CELL } from '@/modules/admin/shared/utils/tableCells';
import { LastActive } from '@/modules/admin/shared/components/table/LastActive';
import type { AdminTableFeatures } from '@/modules/admin/shared/types/types';
import { adminRoute } from '@/modules/admin/shared/utils/adminRoute';
import type { SessionsSearch } from '@/modules/admin/sessions/types/types';
import { formatCount } from '@/shared/utils/format/number';
import { resources } from '@/resources';

const { columns: text, yes, no } = resources.admin.sessions;
const column = createColumnHelper<AdminTableFeatures, AdminSessionListItem>();
const route = getRouteApi('/_app/admin/sessions');

export const sessionColumns = column.columns([
  column.accessor('title', {
    meta: { share: 'w-[34%] @max-[40rem]/table:w-[46%]' },
    header: text.title,
    cell: (info) => <span className="block truncate text-foreground">{info.getValue()}</span>,
  }),
  column.accessor('owner', {
    meta: { share: 'w-[18%] @max-[40rem]/table:w-[26%]' },
    header: text.owner,
    cell: (info) => <OwnerLink owner={info.getValue()} className={LINK_CELL} />,
  }),
  column.accessor('model', {
    meta: { priority: 'medium', share: 'w-[18%]' },
    header: text.model,
    cell: (info) => <span className="block truncate">{info.getValue()}</span>,
  }),
  column.accessor('messageCount', {
    meta: { priority: 'medium' },
    header: () => <span className={RIGHT_CELL}>{text.messages}</span>,
    cell: (info) => <span className={RIGHT_CELL}>{formatCount(info.getValue())}</span>,
  }),
  column.accessor('updatedAt', {
    id: 'lastActivity',
    header: () => (
      <SortHeader
        route={adminRoute<SessionsSearch>(route)}
        defaults={{ dir: DEFAULT_SESSION_ORDER }}
        label={text.lastActivity}
      />
    ),
    cell: (info) => <LastActive at={info.getValue()} />,
  }),
  column.accessor('archived', {
    meta: { priority: 'low' },
    header: text.archived,
    cell: (info) => (info.getValue() ? yes : no),
  }),
]);
