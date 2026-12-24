import { OwnKeyStatus } from '@/libs/api/generated/model/ownKeyStatus';
import type { StoredKeyFactsProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

const text = resources.settings.ownKeys;

/** A stored key's last four characters and status, with what to do about one its provider refused. */
export const StoredKeyFacts = ({ stored }: StoredKeyFactsProps) => (
  <span className="flex flex-wrap items-center gap-2">
    <span>{text.stored(stored.lastFour)}</span>
    <span className={cn(stored.status === OwnKeyStatus.invalid && 'text-destructive')}>
      {text.status[stored.status]}
    </span>
    {stored.status === OwnKeyStatus.invalid && <span>{text.invalidHint}</span>}
  </span>
);
