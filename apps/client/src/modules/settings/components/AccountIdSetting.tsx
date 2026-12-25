import { CheckIcon, CopyIcon } from 'lucide-react';
import { SettingsRow } from '@/modules/settings/components/SettingsRow';
import type { AccountIdSettingProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { useCopyToClipboard } from '@/shared/hooks/useCopyToClipboard';

const { accountId } = resources.settings.account;

export const AccountIdSetting = ({ id }: AccountIdSettingProps) => {
  const { copy, copied } = useCopyToClipboard();

  return (
    <SettingsRow label={accountId.label} description={<span className="break-all">{id}</span>}>
      <Button
        variant="outline"
        size="sm"
        aria-label={accountId.copyLabel}
        onClick={() => void copy(id)}
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
        {copied ? resources.common.copied : resources.common.copy}
      </Button>
    </SettingsRow>
  );
};
