import { ArchiveRestoreIcon, BanIcon, ShieldIcon, ShieldOffIcon, Undo2Icon } from 'lucide-react';
import { BanDialog } from '@/modules/admin/users/components/actions/BanDialog';
import { ActionButton } from '@/modules/admin/users/components/actions/ActionButton';
import { ConfirmDialog } from '@/modules/admin/users/components/actions/ConfirmDialog';
import { useUserActionRules } from '@/modules/admin/users/hooks/useUserActionRules';
import { useUserActions } from '@/modules/admin/users/hooks/useUserActions';
import { useUserActionStore } from '@/modules/admin/users/stores/action';
import type { UserActionsProps } from '@/modules/admin/users/types/types';
import { resources } from '@/resources';
import { useOnUnmount } from '@/shared/hooks/useOnUnmount';

const { actions: text } = resources.admin.users;

/** Grant or revoke Admin, ban or unban, and restore: each confirms first, and a refused one says why. */
export const UserActions = ({ user }: UserActionsProps) => {
  const { open, show, close } = useUserActionStore();
  const reasons = useUserActionRules(user);
  const { setRole, unban, restore } = useUserActions(user);
  const resetOnLeave = useOnUnmount(close);
  const { id, email } = user;
  const role =
    user.role === 'admin'
      ? {
          next: 'user' as const,
          label: text.revokeAdmin,
          icon: <ShieldOffIcon />,
          title: text.revokeTitle(email),
          body: text.revokeBody,
        }
      : {
          next: 'admin' as const,
          label: text.grantAdmin,
          icon: <ShieldIcon />,
          title: text.grantTitle(email),
          body: text.grantBody,
        };

  return (
    <section ref={resetOnLeave} aria-label={text.title} className="flex flex-col gap-1.5">
      <h3 className="mb-0.5 text-xs text-muted-foreground">{text.title}</h3>
      <ActionButton
        label={role.label}
        icon={role.icon}
        disabledReason={reasons.role}
        onClick={() => show('role')}
      />
      {user.ban ? (
        <ActionButton label={text.unban} icon={<Undo2Icon />} onClick={() => show('unban')} />
      ) : (
        <ActionButton
          label={text.ban}
          icon={<BanIcon />}
          disabledReason={reasons.ban}
          onClick={() => show('ban')}
        />
      )}
      <ActionButton
        label={text.restore}
        icon={<ArchiveRestoreIcon />}
        disabledReason={reasons.restore}
        onClick={() => show('restore')}
      />
      <ConfirmDialog
        open={open === 'role'}
        onClose={close}
        title={role.title}
        description={role.body}
        confirmLabel={role.label}
        pending={setRole.isPending}
        onConfirm={() => setRole.mutate({ id, data: { role: role.next } }, { onSuccess: close })}
      />
      <ConfirmDialog
        open={open === 'unban'}
        onClose={close}
        title={text.unbanTitle(email)}
        description={text.unbanBody}
        confirmLabel={text.unban}
        pending={unban.isPending}
        onConfirm={() => unban.mutate({ id }, { onSuccess: close })}
      />
      <ConfirmDialog
        open={open === 'restore'}
        onClose={close}
        title={text.restoreTitle(email)}
        description={text.restoreBody}
        confirmLabel={text.restore}
        pending={restore.isPending}
        onConfirm={() => restore.mutate({ id }, { onSuccess: close })}
      />
      <BanDialog user={user} open={open === 'ban'} onClose={close} />
    </section>
  );
};
