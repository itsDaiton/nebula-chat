import { z } from 'zod';
import { GetAdminOverviewRange } from '@/libs/api/generated/model/getAdminOverviewRange';
import { optionalSearchEnum } from '@/routing/searchParams';

export const overviewSearchSchema = z.object({
  range: optionalSearchEnum(Object.values(GetAdminOverviewRange)),
});
