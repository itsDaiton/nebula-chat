import { getListAuditEntriesQueryOptions } from '@/libs/api/generated/admin/admin';
import type { ListAuditEntriesParams } from '@/libs/api/generated/model/listAuditEntriesParams';
import { pagedQuery } from '@/modules/admin/shared/utils/pagedQuery';
import type { AuditSearch } from '@/modules/admin/audit/types/types';
import type { AuditPage } from '@/libs/api/generated/model/auditPage';
import { paginationConfig } from '@/shared/config/paginationConfig';
import { startOfDay, startOfNextDay } from '@/shared/utils/dayKey';

export const DEFAULT_AUDIT_ORDER = 'desc';

const auditParams = ({
  actor,
  action,
  target,
  from,
  to,
  dir,
  cursor,
}: AuditSearch): ListAuditEntriesParams => ({
  limit: paginationConfig.adminPageSize,
  actorType: actor,
  action,
  targetId: target,
  from: from ? startOfDay(from) : undefined,
  to: to ? startOfNextDay(to) : undefined,
  order: dir ?? DEFAULT_AUDIT_ORDER,
  cursor,
});

export const auditQueryOptions = (search: AuditSearch) =>
  pagedQuery(
    getListAuditEntriesQueryOptions(auditParams(search)),
    ({ entries, nextCursor, total }: AuditPage) => ({ rows: entries, nextCursor, total }),
  );
