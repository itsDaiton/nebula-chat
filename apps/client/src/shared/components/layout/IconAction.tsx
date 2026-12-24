import { Button } from '@/shared/components/ui/button';
import { Kbd } from '@/shared/components/ui/kbd';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/components/ui/tooltip';
import type { IconActionProps } from '@/shared/types/types';

export const IconAction = ({
  ref,
  label,
  shortcut,
  pressed,
  onClick,
  children,
}: IconActionProps) => (
  <Tooltip>
    <TooltipTrigger
      render={
        <Button
          ref={ref}
          variant="ghost"
          size="icon"
          className="size-[26px] rounded-sm text-muted-foreground hover:text-foreground"
          aria-label={label}
          aria-pressed={pressed}
          onClick={onClick}
        />
      }
    >
      {children}
    </TooltipTrigger>
    <TooltipContent side="bottom">
      {label}
      {shortcut && <Kbd>{shortcut}</Kbd>}
    </TooltipContent>
  </Tooltip>
);
