import { AppearanceRow } from '@/modules/settings/components/appearance/AppearanceRow';
import { SettingsGroup } from '@/modules/settings/components/dialog/SettingsGroup';
import { ThemeSetting } from '@/modules/settings/components/appearance/ThemeSetting';
import { resources } from '@/resources';

const text = resources.settings.appearance;

/** The theme, fonts, transcript size and motion, all applied at once and remembered. */
export const AppearanceSetting = () => (
  <SettingsGroup>
    <ThemeSetting />
    <AppearanceRow setting="font" copy={text.font} values={['geist', 'system']} />
    <AppearanceRow
      setting="responseFont"
      copy={text.responseFont}
      values={['match', 'geist', 'system']}
    />
    <AppearanceRow
      setting="transcriptSize"
      copy={text.textSize}
      values={['small', 'medium', 'large']}
    />
    <AppearanceRow setting="transcriptWidth" copy={text.width} values={['narrow', 'wide']} />
    <AppearanceRow setting="motion" copy={text.motion} values={['system', 'reduced', 'full']} />
  </SettingsGroup>
);
