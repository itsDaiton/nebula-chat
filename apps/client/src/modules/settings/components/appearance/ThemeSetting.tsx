import { CheckIcon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { SegmentedControl } from '@/shared/components/SegmentedControl';
import { SettingsRow } from '@/modules/settings/components/dialog/SettingsRow';
import { ThemePreview } from '@/modules/settings/components/appearance/ThemePreview';
import { resources } from '@/resources';
import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group';
import { useIsDesktop } from '@/shared/hooks/useIsDesktop';
import { cn } from '@/shared/utils/cn';

const { theme } = resources.settings.appearance;
const THEMES = ['system', 'light', 'dark'] as const;

/** The theme, picked from drawings of the app, or from a plain list where a phone has no room for them. */
export const ThemeSetting = () => {
  const { theme: current, setTheme } = useTheme();
  const active = THEMES.find((mode) => mode === current) ?? 'system';
  const hasRoom = useIsDesktop();

  return (
    <SettingsRow label={theme.label} description={theme.description} stacked>
      {hasRoom ? (
        <ToggleGroup
          aria-label={theme.label}
          value={[active]}
          onValueChange={([next]) => next && setTheme(next)}
          className="flex gap-2"
        >
          {THEMES.map((mode) => (
            <ToggleGroupItem
              key={mode}
              value={mode}
              className={cn(
                'w-[120px] rounded-md p-1 text-left text-xs',
                active === mode
                  ? 'bg-border-strong'
                  : 'bg-raised text-muted-foreground hover:bg-raised-hover hover:text-foreground',
              )}
            >
              <ThemePreview mode={mode} />
              <span className="flex items-center gap-1.5 px-1.5 pt-1.5 pb-1">
                {active === mode && <CheckIcon className="size-3.5" />}
                {theme[mode]}
              </span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      ) : (
        <SegmentedControl
          className="flex"
          label={theme.label}
          value={active}
          onChange={setTheme}
          options={THEMES.map((mode) => ({ value: mode, label: theme[mode] }))}
        />
      )}
    </SettingsRow>
  );
};
