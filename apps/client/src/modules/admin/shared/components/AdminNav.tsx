import { Link } from '@tanstack/react-router';
import { ArrowLeftIcon } from 'lucide-react';
import { AdminNavItem } from '@/modules/admin/shared/components/AdminNavItem';
import type { AdminNavProps } from '@/modules/admin/shared/types/types';
import { adminNavigation } from '@/modules/admin/shared/utils/adminNavigation';
import { resources } from '@/resources';

/** The left panel of the admin dashboard: the way back to chat, then every admin page. */
export const AdminNav = ({ onNavigate }: AdminNavProps) => (
  <nav
    aria-label={resources.admin.nav.label}
    className="flex min-h-0 flex-1 flex-col gap-px overflow-y-auto p-2"
  >
    <Link
      to="/"
      onClick={onNavigate}
      className="flex h-8 items-center max-sm:min-h-11 gap-2.5 rounded-md px-2 text-sm text-foreground hover:bg-hover [&_svg]:size-4 [&_svg]:text-muted-foreground"
    >
      <ArrowLeftIcon />
      {resources.admin.nav.back}
    </Link>
    {adminNavigation.map((group) => (
      <div key={group.label} className="flex flex-col gap-px">
        <h2 className="px-2 pt-4 pb-1.5 text-xs font-medium text-muted-foreground">
          {group.label}
        </h2>
        {group.pages.map((page) => (
          <AdminNavItem key={page.id} page={page} onNavigate={onNavigate} />
        ))}
      </div>
    ))}
  </nav>
);
