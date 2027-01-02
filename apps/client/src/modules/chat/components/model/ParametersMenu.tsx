import type { Effort } from '@nebula-chat/contracts';
import { LockIcon } from 'lucide-react';
import { useId } from 'react';
import { LockedEfforts } from '@/modules/chat/components/model/LockedEfforts';
import { useEffortScale } from '@/modules/chat/hooks/model/useEffortScale';
import { useModel } from '@/modules/chat/hooks/model/useModel';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';
import { cn } from '@/shared/utils/cn';

const { parameters: text } = resources;

/** The effort the next Direct reply is asked for, as one word after the Model. Nothing where there is none to choose. */
export const ParametersMenu = () => {
  const { parameters, setParameters } = useModel();
  const scale = useEffortScale();
  const noteId = useId();
  if (!scale) return null;

  const { levels, openLevels, defaultLevel } = scale;
  const level = parameters.effort ?? defaultLevel;
  const isCapped = openLevels.length < levels.length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={text.effortNow(text.levels[level])}
            className="h-7 rounded-full px-2 font-normal text-muted-foreground max-sm:px-1"
          />
        }
      >
        {text.levels[level]}
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="end" sideOffset={8} className="w-56">
        <DropdownMenuRadioGroup
          value={level}
          // The default is kept as no choice, so it follows the Model that is picked next.
          onValueChange={(next: Effort) =>
            setParameters({ ...parameters, effort: next === defaultLevel ? undefined : next })
          }
        >
          <DropdownMenuLabel>{text.effort}</DropdownMenuLabel>
          {levels.map((name) => {
            const isLocked = !openLevels.includes(name);
            return (
              <DropdownMenuRadioItem
                key={name}
                value={name}
                closeOnClick
                disabled={isLocked}
                aria-describedby={isLocked ? noteId : undefined}
                className={cn(isLocked && 'pr-2.5')}
              >
                {text.levels[name]}
                {name === defaultLevel && (
                  <span className="ml-auto text-xs text-muted-foreground">{text.default}</span>
                )}
                {isLocked && <LockIcon aria-hidden="true" className="ml-auto size-3" />}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
        {isCapped && <LockedEfforts noteId={noteId} />}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
