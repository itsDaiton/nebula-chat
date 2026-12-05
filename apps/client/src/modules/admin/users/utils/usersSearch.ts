import { z } from 'zod';
import { ListUsersOrder } from '@/libs/api/generated/model/listUsersOrder';
import { ListUsersSortBy } from '@/libs/api/generated/model/listUsersSortBy';
import { ListUsersStatusItem } from '@/libs/api/generated/model/listUsersStatusItem';
import {
  optionalSearchEnum,
  optionalSearchEnumList,
  optionalSearchText,
  optionalSearchUuid,
} from '@/routing/searchParams';

export const usersSearchSchema = z.object({
  q: optionalSearchText,
  status: optionalSearchEnumList(Object.values(ListUsersStatusItem)),
  sort: optionalSearchEnum(Object.values(ListUsersSortBy)),
  dir: optionalSearchEnum(Object.values(ListUsersOrder)),
  cursor: optionalSearchUuid,
  selected: optionalSearchUuid,
});
