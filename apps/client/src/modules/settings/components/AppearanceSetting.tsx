import { CheckIcon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { AppearanceRow } from '@/modules/settings/components/AppearanceRow';
import { SettingsGroup } from '@/modules/settings/components/SettingsGroup';
import { SettingsRow } from '@/modules/settings/components/SettingsRow';
import { ThemePreview } from '@/modules/settings/components/ThemePreview';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

const text = resources.settings.appearance;
const { theme } = text;
const THEMES = ['system', 'light', 'dark'] as const;

/** The theme, fonts, transcript size and motion, all applied at once and remembered. */
export const AppearanceSetting = () => {
  const { theme: current, setTheme } = useTheme();
  const active = THEMES.find((mode) => mode === current) ?? 'system';

  return (
    <SettingsGroup>
      <SettingsRow label={theme.label} description={theme.description} stacked>
        <div role="radiogroup" aria-label={theme.label} className="flex gap-3">
          {THEMES.map((mode) => (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={active === mode}
              onClick={() => setTheme(mode)}
              className={cn(
                'w-40 overflow-hidden rounded-lg border text-left text-[13px] outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                active === mode ? 'border-foreground ring-2 ring-foreground' : 'border-border',
              )}
            >
              <ThemePreview mode={mode} />
              <span className="flex items-center gap-1.5 px-2.5 py-1.5">
                {active === mode && <CheckIcon className="size-3.5" />}
                {theme[mode]}
              </span>
            </button>
          ))}
        </div>
      </SettingsRow>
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
};
