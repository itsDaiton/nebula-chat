import { SegmentedControl } from '@/shared/components/SegmentedControl';
import { SettingsRow } from '@/modules/settings/components/SettingsRow';
import type { AppearanceRowProps } from '@/modules/settings/types/types';
import { useAppearanceStore } from '@/shared/stores/useAppearanceStore';
import type { AppearanceValues } from '@/shared/types/types';

/** One appearance setting with a short list of values, applied at once and remembered. */
export const AppearanceRow = <Key extends keyof AppearanceValues>({
  setting,
  copy,
  values,
}: AppearanceRowProps<Key>) => {
  const value = useAppearanceStore((state) => state[setting]);
  const setAppearance = useAppearanceStore((state) => state.setAppearance);

  return (
    <SettingsRow label={copy.label} description={copy.description}>
      <SegmentedControl
        className="max-sm:flex"
        label={copy.label}
        value={value}
        onChange={(next) => setAppearance(setting, next)}
        options={values.map((option) => ({ value: option, label: copy[option] }))}
      />
    </SettingsRow>
  );
};
