import { Link } from '@tanstack/react-router';
import { BanIcon } from 'lucide-react';
import { CardHeading } from '@/shared/components/form/CardHeading';
import { OutcomeIcon } from '@/shared/components/form/OutcomeIcon';
import type { BannedNoticeProps } from '@/modules/auth/types/types';
import { formatUtcDate } from '@/shared/utils/format/date';
import { resources } from '@/resources';
import { buttonVariants } from '@/shared/components/ui/button';

const { banned } = resources.auth;

/** A banned User's sign-in: why, and until when. The browser keeps its Guest session. */
export const BannedNotice = ({ reason, until }: BannedNoticeProps) => (
  <div className="flex flex-col">
    <OutcomeIcon icon={BanIcon} framed className="text-destructive" />
    <CardHeading
      title={banned.title}
      description={
        until ? (
          <>
            {banned.bannedUntil}
            <b className="font-medium text-foreground">{formatUtcDate(until)}</b>
            {banned.bannedUntilEnd}
          </>
        ) : (
          banned.bannedPermanently
        )
      }
    />
    {reason && (
      <div className="mt-3.5 rounded-md bg-raised px-3.5 py-3 text-sm text-foreground-secondary">
        <p className="text-muted-foreground">{banned.reason}</p>
        <p>{reason}</p>
      </div>
    )}
    <Link
      to="/"
      className={buttonVariants({ variant: 'outline', size: 'lg', className: 'mt-4 w-full' })}
    >
      {banned.continueAsGuest}
    </Link>
  </div>
);
