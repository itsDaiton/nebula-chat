import { ShieldIcon } from 'lucide-react';
import type { AdminRequirementNoteProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { Notice } from '@/shared/components/Notice';

const { adminNotice, adminVerifyNotice } = resources.settings.security;

const NOTICES = { twoFactor: adminNotice, verifySignIn: adminVerifyNotice } as const;

/** Tells an Admin which two-factor step is missing before they may open the admin dashboard. */
export const AdminRequirementNote = ({ requirement }: AdminRequirementNoteProps) => {
  // A missing Admin role or email has no copy here: the account is not an Admin yet.
  if (requirement !== 'twoFactor' && requirement !== 'verifySignIn') return null;
  const notice = NOTICES[requirement];

  return (
    <Notice
      icon={ShieldIcon}
      tone="warning"
      className="border-transparent px-3.5 py-3 text-foreground-secondary [&>svg]:text-warning"
    >
      <strong className="font-medium">{notice.title}</strong> {notice.body}
    </Notice>
  );
};
