import type { ComposerBarProps } from '@/modules/chat/types/types';
import { cn } from '@/shared/utils/cn';

/** Why this chat takes no message and the way on, at the composer's place; or a reminder above it. */
export const ComposerBar = ({ title, description, action, role, className }: ComposerBarProps) => (
  <div
    role={role}
    className={cn(
      'flex items-center gap-5 rounded-xl bg-raised py-4 pr-4 pl-5 text-base max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:pl-4',
      className,
    )}
  >
    <div className="min-w-0 flex-1">
      <p className="font-medium">{title}</p>
      <p className="text-muted-foreground">{description}</p>
    </div>
    {action}
  </div>
);
