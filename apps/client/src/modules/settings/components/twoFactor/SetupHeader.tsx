import type { SetupHeaderProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';

const { twoFactor } = resources.settings.security;

const SETUP_STEPS = 3;

export const SetupHeader = ({ step, text, onCancel }: SetupHeaderProps) => (
  <div className="flex items-center justify-between gap-4">
    <div>
      <p className="text-base font-medium">{twoFactor.label}</p>
      <p className="text-sm text-muted-foreground">
        {[step && twoFactor.step(step, SETUP_STEPS), text].filter(Boolean).join(' · ')}
      </p>
    </div>
    {onCancel && (
      <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
        {twoFactor.cancel}
      </Button>
    )}
  </div>
);
