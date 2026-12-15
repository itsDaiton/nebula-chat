import { describe, expect, it } from 'vitest';
import { searchSettings } from '@/modules/settings/utils/searchSettings';
import { SETTINGS_SECTIONS } from '@/modules/settings/utils/settingsSections';

const guestSections = SETTINGS_SECTIONS.filter(({ guest }) => guest);

describe('searchSettings', () => {
  it('finds a setting by a keyword, ignoring case and padding', () => {
    const found = searchSettings(SETTINGS_SECTIONS, '  AUTHENTICATOR ');
    expect(found.map(({ section }) => section)).toEqual(['security']);
  });

  it('returns nothing for an empty query', () => {
    expect(searchSettings(SETTINGS_SECTIONS, '   ')).toEqual([]);
  });

  it('leaves out settings in sections the user cannot open', () => {
    expect(searchSettings(guestSections, 'authenticator')).toEqual([]);
    expect(searchSettings(guestSections, 'dark').length).toBeGreaterThan(0);
  });
});
