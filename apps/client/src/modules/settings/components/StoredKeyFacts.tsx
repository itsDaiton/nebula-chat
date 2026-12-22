import { OwnKeyStatus } from '@/libs/api/generated/model/ownKeyStatus';
import type { StoredKeyFactsProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { Badge } from '@/shared/components/ui/badge';

const text = resources.settings.ownKeys;

/** A stored key's last four characters and status, with what to do about one its provider refused. */
export const StoredKeyFacts = ({ stored }: StoredKeyFactsProps) => (
  <span className="flex flex-wrap items-center gap-2">
    <span className="font-mono">{text.stored(stored.lastFour)}</span>
    <Badge variant="outline">{text.status[stored.status]}</Badge>
    {stored.status === OwnKeyStatus.invalid && <span>{text.invalidHint}</span>}
  </span>
);
