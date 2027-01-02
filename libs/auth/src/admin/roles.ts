import { adminAc, defaultAc, userAc } from 'better-auth/plugins/admin/access';

// The plugin's admin role minus `impersonate` (ADR-0027 §5), so no role can start an impersonation.
const adminWithoutImpersonation = defaultAc.newRole({
  user: adminAc.statements.user.filter((action) => action !== 'impersonate'),
  session: adminAc.statements.session,
});

export const ADMIN_ROLES = { admin: adminWithoutImpersonation, user: userAc };
