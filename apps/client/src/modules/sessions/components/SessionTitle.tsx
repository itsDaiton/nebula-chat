import { SESSION_TITLE_MAX_LENGTH } from '@nebula-chat/contracts';
import { useCallback, useId, useRef } from 'react';
import { useSessionRename } from '@/modules/sessions/hooks/useSessionRename';
import { useSessionTitleEditStore } from '@/modules/sessions/stores/useSessionTitleEditStore';
import { cn } from '@/shared/utils/cn';
import { resources } from '@/resources';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/components/ui/tooltip';
import type { SessionTitleProps } from '@/modules/sessions/types/types';

const TITLE_CLASS = 'min-w-0 truncate text-base font-medium text-foreground max-sm:text-sm';

export const SessionTitle = ({ sessionId, title }: SessionTitleProps) => {
  const { editingSessionId, startEditing, stopEditing } = useSessionTitleEditStore();
  const editing = editingSessionId === sessionId;
  const hintId = useId();
  const { rename, isPending } = useSessionRename();
  // Enter and Escape unmount the input, which can still blur: only the first outcome counts.
  const settled = useRef(false);

  const focusAndSelect = useCallback((input: HTMLInputElement | null) => {
    input?.focus();
    input?.select();
  }, []);

  const finish = (value: string | null) => {
    if (settled.current) return;
    settled.current = true;
    stopEditing();
    const next = value?.trim();
    if (next && next !== title) rename(sessionId, next);
  };

  if (!editing) {
    return (
      <h1
        aria-busy={isPending || undefined}
        className={cn('-ml-2.5 min-w-0 max-sm:ml-0', isPending && 'opacity-60')}
      >
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                className={`${TITLE_CLASS} block max-w-full max-sm:min-h-11 max-sm:px-1.5 rounded-sm px-2.5 py-[3px] text-left hover:bg-raised`}
                onClick={() => {
                  settled.current = false;
                  startEditing(sessionId);
                }}
              />
            }
          >
            {title}
          </TooltipTrigger>
          <TooltipContent side="bottom">{resources.sessions.rename.tooltip}</TooltipContent>
        </Tooltip>
      </h1>
    );
  }

  return (
    <>
      <input
        ref={focusAndSelect}
        aria-label={resources.sessions.rename.label}
        aria-describedby={hintId}
        defaultValue={title}
        maxLength={SESSION_TITLE_MAX_LENGTH}
        className={`${TITLE_CLASS} -ml-2.5 field-sizing-content max-w-full rounded-sm bg-raised px-2.5 py-[3px] outline-offset-0! max-sm:ml-0 max-sm:min-h-11`}
        onBlur={(event) => finish(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') finish(event.currentTarget.value);
          if (event.key !== 'Escape') return;
          // Handled here, so the same Escape does not also close a floating panel.
          event.preventDefault();
          finish(null);
        }}
      />
      <span id={hintId} className="ml-1 shrink-0 text-sm text-muted-foreground max-sm:sr-only">
        {resources.sessions.rename.hint}
      </span>
    </>
  );
};
