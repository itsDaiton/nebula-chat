import type { SettingsSection } from '@/modules/settings/types/types';
import { SETTINGS_INDEX } from '@/modules/settings/utils/settingsSections';

/** The indexed settings whose name or keywords hold the query, limited to the sections the user can open. */
export const searchSettings = (sections: SettingsSection[], query: string) => {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  return SETTINGS_INDEX.filter(
    ({ section, label, keywords }) =>
      sections.some((entry) => entry.id === section) &&
      `${label} ${keywords}`.toLowerCase().includes(needle),
  );
};
