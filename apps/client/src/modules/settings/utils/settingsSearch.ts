import { z } from 'zod';
import { SETTINGS_SECTIONS } from '@/modules/settings/utils/settingsSections';
import { optionalSearchEnum } from '@/routing/searchParams';

export const settingsSearchSchema = z.object({
  section: optionalSearchEnum(SETTINGS_SECTIONS.map(({ id }) => id)),
});
