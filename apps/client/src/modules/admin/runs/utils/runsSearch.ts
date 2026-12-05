import { z } from 'zod';
import { ListAllRunsOrder } from '@/libs/api/generated/model/listAllRunsOrder';
import { ListAllRunsSortBy } from '@/libs/api/generated/model/listAllRunsSortBy';
import { ListAllRunsStatusItem } from '@/libs/api/generated/model/listAllRunsStatusItem';
import {
  optionalSearchDay,
  optionalSearchEnum,
  optionalSearchEnumList,
  optionalSearchUuid,
} from '@/routing/searchParams';

export const runsSearchSchema = z.object({
  status: optionalSearchEnumList(Object.values(ListAllRunsStatusItem)),
  user: optionalSearchUuid,
  from: optionalSearchDay,
  to: optionalSearchDay,
  sort: optionalSearchEnum(Object.values(ListAllRunsSortBy)),
  dir: optionalSearchEnum(Object.values(ListAllRunsOrder)),
  cursor: optionalSearchUuid,
  selected: optionalSearchUuid,
});
