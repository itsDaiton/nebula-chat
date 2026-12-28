import { Link, useNavigate } from '@tanstack/react-router';
import {
  ChevronsUpDownIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UserIcon,
} from 'lucide-react';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useReconnect } from '@/modules/auth/hooks/useReconnect';
import { useSignOut } from '@/modules/auth/hooks/useSignOut';
import { useSettingsDialogStore } from '@/modules/settings/stores/useSettingsDialogStore';
import { resources } from '@/resources';
import { AccountUnavailable } from '@/shared/components/layout/AccountUnavailable';
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/components/ui/avatar';
import { Badge } from '@/shared/components/ui/badge';
import { buttonVariants } from '@/shared/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';
import { cn } from '@/shared/utils/cn';
import { initialsOf } from '@/shared/utils/initialsOf';

// Alike on purpose: filling only one reads as that one being selected.
const GUEST_LINK = cn(buttonVariants({ variant: 'outline' }), 'h-9 bg-hover');

/** The left panel's account area: a Guest's Sign in and Sign up, a Registered user's name, status and menu, or a retry while no session can be had. */
export const AccountFooter = () => {
  const { user, isGuest, isRegistered, isAdmin, hasTwoFactor } = useAuth();
  const { hasNoSession } = useReconnect();
  const { mutate: signOut, isPending } = useSignOut();
  const openSettings = useSettingsDialogStore((state) => state.openSettings);
  const navigate = useNavigate();

  if (isGuest) {
    return (
      <div className="flex shrink-0 flex-col gap-3 px-1.5 pt-4 pb-1.5">
        <div className="flex items-center gap-2.5">
          <Avatar>
            <AvatarFallback>
              <UserIcon className="size-4" />
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 leading-tight">
            <p className="text-sm font-medium">{resources.account.guest}</p>
            <p className="truncate text-xs text-muted-foreground">{resources.account.guestHint}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Link to="/auth" className={GUEST_LINK}>
            {resources.auth.actions.signIn}
          </Link>
          <Link to="/auth" className={GUEST_LINK}>
            {resources.account.signUp}
          </Link>
        </div>
      </div>
    );
  }

  if (!isRegistered || !user) return hasNoSession ? <AccountUnavailable /> : null;

  const name = user.name;

  return (
    <div className="shrink-0 pt-2.5 pb-0.5">
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={resources.userMenu.label}
          className="flex w-full items-center gap-2.5 rounded-md px-1.5 py-1 max-sm:min-h-11 text-left hover:bg-hover"
        >
          <Avatar className="size-7">
            {user.image && <AvatarImage src={user.image} alt={name} />}
            <AvatarFallback>{initialsOf(name)}</AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-sm font-medium">{name}</span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Badge className="bg-hover text-foreground-secondary">
                {isAdmin ? resources.account.admin : resources.account.registered}
              </Badge>
              {isAdmin && hasTwoFactor && (
                <span className="flex items-center gap-1">
                  <ShieldCheckIcon className="size-3" />
                  {resources.account.twoFactor}
                </span>
              )}
            </span>
          </span>
          <ChevronsUpDownIcon className="size-4 shrink-0 text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="top"
          align="start"
          sideOffset={10}
          className="[&_svg]:text-muted-foreground"
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel className="flex flex-col">
              <span className="truncate text-sm font-medium text-foreground">{name}</span>
              <span className="truncate text-xs font-normal">{user.email}</span>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuItem onClick={() => openSettings()}>
            <SettingsIcon />
            {resources.userMenu.settings}
          </DropdownMenuItem>
          {isAdmin && (
            <DropdownMenuItem onClick={() => void navigate({ to: '/admin' })}>
              <LayoutDashboardIcon />
              {resources.userMenu.openAdmin}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          {/* Stays open so the spinner is seen until the sign-out lands. */}
          <DropdownMenuItem loading={isPending} closeOnClick={false} onClick={() => signOut()}>
            <LogOutIcon />
            {resources.auth.actions.signOut}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
