import { CheckIcon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { SegmentedControl } from '@/modules/settings/components/SegmentedControl';
import { SettingsRow } from '@/modules/settings/components/SettingsRow';
import { ThemePreview } from '@/modules/settings/components/ThemePreview';
import { resources } from '@/resources';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { cn } from '@/shared/utils/cn';

const { theme } = resources.settings.appearance;
const THEMES = ['system', 'light', 'dark'] as const;

/** The theme, picked from drawings of the app, or from a plain list where a phone has no room for them. */
export const ThemeSetting = () => {
  const { theme: current, setTheme } = useTheme();
  const active = THEMES.find((mode) => mode === current) ?? 'system';
  const hasRoom = useMediaQuery('(min-width: 40rem)');

  return (
    <SettingsRow label={theme.label} description={theme.description} stacked>
      {hasRoom ? (
        <div role="radiogroup" aria-label={theme.label} className="flex gap-3">
          {THEMES.map((mode) => (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={active === mode}
              onClick={() => setTheme(mode)}
              className={cn(
                'w-[120px] overflow-hidden rounded-md border border-border-strong text-left text-xs focus-visible:outline-offset-4',
                active === mode && 'ring-2 ring-foreground ring-offset-2 ring-offset-popover',
              )}
            >
              <ThemePreview mode={mode} />
              <span className="flex items-center gap-1.5 px-2 py-1.5">
                {active === mode && <CheckIcon className="size-3.5" />}
                {theme[mode]}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <SegmentedControl
          label={theme.label}
          value={active}
          onChange={setTheme}
          options={THEMES.map((mode) => ({ value: mode, label: theme[mode] }))}
        />
      )}
    </SettingsRow>
  );
};
