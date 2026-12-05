import { z } from 'zod';
import { ListAuditEntriesAction } from '@/libs/api/generated/model/listAuditEntriesAction';
import { ListAuditEntriesActorType } from '@/libs/api/generated/model/listAuditEntriesActorType';
import { ListAuditEntriesOrder } from '@/libs/api/generated/model/listAuditEntriesOrder';
import {
  optionalSearchDay,
  optionalSearchEnum,
  optionalSearchText,
  optionalSearchUuid,
} from '@/routing/searchParams';

export const auditSearchSchema = z.object({
  actor: optionalSearchEnum(Object.values(ListAuditEntriesActorType)),
  action: optionalSearchEnum(Object.values(ListAuditEntriesAction)),
  target: optionalSearchText,
  from: optionalSearchDay,
  to: optionalSearchDay,
  dir: optionalSearchEnum(Object.values(ListAuditEntriesOrder)),
  cursor: optionalSearchUuid,
  selected: optionalSearchUuid,
});
