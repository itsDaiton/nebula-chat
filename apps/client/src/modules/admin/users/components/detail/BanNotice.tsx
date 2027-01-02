import { BanIcon } from 'lucide-react';
import type { BanNoticeProps } from '@/modules/admin/users/types/types';
import { resources } from '@/resources';
import { Notice } from '@/shared/components/states/Notice';
import { formatUtcDate } from '@/shared/utils/format/date';

const { detail: text } = resources.admin.users;

/** The ban in force: when it ends, or that it never does, and the reason the User is shown at sign-in. */
export const BanNotice = ({ ban }: BanNoticeProps) => (
  <Notice icon={BanIcon} tone="destructive">
    {ban.expiresAt ? (
      <p>
        {text.bannedUntil}
        <span className="font-medium text-foreground">{formatUtcDate(ban.expiresAt)}</span>
      </p>
    ) : (
      <p>{text.bannedPermanently}</p>
    )}
    {ban.reason && <p className="break-words text-muted-foreground">{ban.reason}</p>}
    {ban.note && (
      <p className="break-words text-muted-foreground">
        <span className="font-medium text-foreground">{text.banNote}</span> {ban.note}
      </p>
    )}
  </Notice>
);
