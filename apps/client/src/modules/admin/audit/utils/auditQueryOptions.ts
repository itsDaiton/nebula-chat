import { keepPreviousData } from '@tanstack/react-query';
import { getListAuditEntriesQueryOptions } from '@/libs/api/generated/admin/admin';
import type { ListAuditEntriesParams } from '@/libs/api/generated/model/listAuditEntriesParams';
import type { AdminPage } from '@/modules/admin/shared/types/types';
import type { AuditSearch } from '@/modules/admin/audit/types/types';
import type { AuditEntry } from '@/libs/api/generated/model/auditEntry';
import type { AuditPage } from '@/libs/api/generated/model/auditPage';
import { startOfDay, startOfNextDay } from '@/shared/utils/dayKey';

const AUDIT_PAGE_SIZE = 50;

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
  limit: AUDIT_PAGE_SIZE,
  actorType: actor,
  action,
  targetId: target,
  from: from ? startOfDay(from) : undefined,
  to: to ? startOfNextDay(to) : undefined,
  order: dir ?? DEFAULT_AUDIT_ORDER,
  cursor,
});

export const auditQueryOptions = (search: AuditSearch) => ({
  ...getListAuditEntriesQueryOptions(auditParams(search)),
  // A filter, search, sort or page change keeps the old rows on screen until the new ones arrive.
  placeholderData: keepPreviousData,
  select: ({ entries, nextCursor, total }: AuditPage): AdminPage<AuditEntry> => ({
    rows: entries,
    nextCursor,
    total,
  }),
});
