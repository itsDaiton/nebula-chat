import { CopyIcon, DownloadIcon } from 'lucide-react';
import type { BackupCodesProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { useCopyToClipboard } from '@/shared/hooks/useCopyToClipboard';
import { downloadText } from '@/modules/settings/utils/downloadText';

const { twoFactor } = resources.settings.security;

/** The backup codes, with Copy and Download; they are only ever shown once. */
export const BackupCodes = ({ codes, children }: BackupCodesProps) => {
  const { copy } = useCopyToClipboard();

  return (
    <div className="flex flex-col gap-3.5">
      <ul
        aria-label={twoFactor.backupCodes}
        className="grid grid-cols-2 gap-x-8 gap-y-2.5 rounded-lg bg-raised px-[22px] py-[18px] font-mono text-base leading-[18px]"
      >
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => void copy(codes.join('\n'))}>
          <CopyIcon />
          {twoFactor.copyCodes}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => downloadText(`${codes.join('\n')}\n`, twoFactor.downloadName)}
        >
          <DownloadIcon />
          {twoFactor.downloadCodes}
        </Button>
        {children}
      </div>
    </div>
  );
};
