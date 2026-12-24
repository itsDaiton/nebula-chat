import { ShieldIcon } from 'lucide-react';
import type { AdminRequirementNoteProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';

const { adminNotice, adminVerifyNotice } = resources.settings.security;

const NOTICES = { twoFactor: adminNotice, verifySignIn: adminVerifyNotice } as const;

/** Tells an Admin which two-factor step is missing before they may open the admin dashboard. */
export const AdminRequirementNote = ({ requirement }: AdminRequirementNoteProps) => {
  // A missing Admin role or email has no copy here: the account is not an Admin yet.
  if (requirement !== 'twoFactor' && requirement !== 'verifySignIn') return null;
  const notice = NOTICES[requirement];

  return (
    <div
      role="note"
      className="flex gap-3 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-base"
    >
      <ShieldIcon className="mt-0.5 size-4 shrink-0 text-warning" />
      <p>
        <strong className="font-medium">{notice.title}</strong> {notice.body}
      </p>
    </div>
  );
};
