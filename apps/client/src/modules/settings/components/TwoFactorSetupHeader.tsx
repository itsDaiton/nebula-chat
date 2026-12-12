import type { TwoFactorSetupHeaderProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';

const { twoFactor } = resources.settings.security;

const SETUP_STEPS = 3;

export const TwoFactorSetupHeader = ({ step, text, onCancel }: TwoFactorSetupHeaderProps) => (
  <div className="flex items-start justify-between gap-4">
    <div>
      <p className="text-sm font-medium">{twoFactor.label}</p>
      <p className="text-[13px] text-muted-foreground">
        {step !== undefined && `${twoFactor.step(step, SETUP_STEPS)} · `}
        {text}
      </p>
    </div>
    {onCancel && (
      <Button type="button" variant="ghost" onClick={onCancel}>
        {twoFactor.cancel}
      </Button>
    )}
  </div>
);
