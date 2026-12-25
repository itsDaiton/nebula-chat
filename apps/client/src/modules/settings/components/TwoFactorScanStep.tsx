import { zodResolver } from '@hookform/resolvers/zod';
import { CopyIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { TwoFactorCodeField } from '@/modules/settings/components/TwoFactorCodeField';
import { QrCode } from '@/modules/settings/components/QrCode';
import { TwoFactorSetupHeader } from '@/modules/settings/components/TwoFactorSetupHeader';
import { useVerifyTotp } from '@/modules/settings/hooks/useTwoFactor';
import { useTwoFactorSetupStore } from '@/modules/settings/stores/useTwoFactorSetupStore';
import type { SetupCodeValues, TwoFactorScanStepProps } from '@/modules/settings/types/types';
import { setupCodeSchema } from '@/modules/settings/utils/settingsSchemas';
import { manualKey } from '@/modules/settings/utils/totp';
import { resources } from '@/resources';
import { IconButton } from '@/shared/components/ui/icon-button';
import { useCopyToClipboard } from '@/shared/hooks/useCopyToClipboard';

const { twoFactor } = resources.settings.security;

/** Step 2: scan the code, then confirm with the 6 digits the app shows. */
export const TwoFactorScanStep = ({ totpURI, backupCodes }: TwoFactorScanStepProps) => {
  const { goToStep, reset } = useTwoFactorSetupStore();
  const { control, handleSubmit } = useForm<SetupCodeValues>({
    resolver: zodResolver(setupCodeSchema),
    defaultValues: { code: '' },
  });
  const verify = useVerifyTotp({ pastCache: false });
  const { copy } = useCopyToClipboard();
  const key = manualKey(totpURI);

  return (
    <div className="flex flex-col gap-5 py-3.5">
      <TwoFactorSetupHeader step={2} text={twoFactor.scanStep} onCancel={reset} />
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <QrCode value={totpURI} label={twoFactor.qr} />
        <form
          className="flex min-w-0 flex-1 flex-col gap-3.5"
          onSubmit={(event) =>
            void handleSubmit(({ code }) =>
              verify.mutate(code, { onSuccess: () => goToStep({ name: 'backup', backupCodes }) }),
            )(event)
          }
        >
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-medium text-muted-foreground">{twoFactor.manualKey}</p>
            <div className="flex items-center justify-between gap-2 rounded-md bg-raised py-[3px] pr-1.5 pl-2.5 text-xs">
              <span>{key}</span>
              <IconButton
                type="button"
                variant="ghost"
                size="icon-sm"
                label={twoFactor.copyKey}
                onClick={() => void copy(key.replaceAll(' ', ''))}
              >
                <CopyIcon className="size-3.5 text-muted-foreground" />
              </IconButton>
            </div>
          </div>
          <TwoFactorCodeField
            control={control}
            isPending={verify.isPending}
            error={verify.error?.message}
          />
        </form>
      </div>
    </div>
  );
};
