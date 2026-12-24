import { CopyIcon, DownloadIcon } from 'lucide-react';
import type { BackupCodesProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { useCopyToClipboard } from '@/shared/hooks/useCopyToClipboard';
import { downloadText } from '@/shared/utils/downloadText';

const { twoFactor } = resources.settings.security;

/** The backup codes, with Copy and Download; they are only ever shown once. */
export const BackupCodes = ({ codes }: BackupCodesProps) => {
  const { copy } = useCopyToClipboard();

  return (
    <div className="flex flex-col gap-3">
      <ul
        aria-label={twoFactor.backupCodes}
        className="grid max-w-sm grid-cols-2 gap-1.5 font-mono text-base"
      >
        {codes.map((code) => (
          <li key={code} className="rounded-sm border border-border bg-muted/40 px-2.5 py-1">
            {code}
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => void copy(codes.join('\n'))}>
          <CopyIcon />
          {twoFactor.copyCodes}
        </Button>
        <Button
          variant="outline"
          onClick={() => downloadText(`${codes.join('\n')}\n`, twoFactor.downloadName)}
        >
          <DownloadIcon />
          {twoFactor.downloadCodes}
        </Button>
      </div>
    </div>
  );
};
