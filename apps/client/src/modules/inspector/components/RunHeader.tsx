import { RunStatusText } from '@/modules/runs/components/RunStatusText';
import type { RunProps } from '@/modules/inspector/types/types';
import { endStatusColor } from '@/modules/runs/utils/endStatusColor';
import { runDurationMs } from '@/modules/runs/utils/runDuration';
import { formatDuration } from '@/shared/utils/format/duration';
import { formatDateTime } from '@/shared/utils/format/date';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';
import { formatTokens } from '@/shared/utils/format/tokens';

const { run: text } = resources.inspector;

export const RunHeader = ({ run }: RunProps) => {
  const { status, tokensUsed, tokenBudget, createdAt, startedAt } = run;
  const duration = runDurationMs(run);

  return (
    <header className="flex flex-col gap-[22px] tabular-nums">
      <div className="flex items-center gap-3 text-sm">
        <span className={cn('flex items-center gap-1.5', endStatusColor(status))}>
          <span className="size-1.5 rounded-full bg-current" />
          <RunStatusText status={status} />
        </span>
        {duration !== null && (
          <span className="text-xl font-medium tracking-[-0.02em]">{formatDuration(duration)}</span>
        )}
        <span className="ml-auto text-muted-foreground">
          {formatDateTime(startedAt ?? createdAt)}
        </span>
      </div>
      <div>
        <div className="mb-2.5 flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
          <span>{text.budget}</span>
          <span>
            {tokenBudget
              ? text.budgetUsed(formatTokens(tokensUsed), formatTokens(tokenBudget))
              : text.tokens(formatTokens(tokensUsed))}
          </span>
        </div>
        {tokenBudget ? (
          <progress
            aria-label={text.budget}
            max={tokenBudget}
            value={Math.min(tokensUsed, tokenBudget)}
            className="block h-1.5 w-full appearance-none overflow-hidden rounded-full border-0 bg-border-strong [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-foreground [&::-webkit-progress-bar]:bg-border-strong [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-foreground"
          />
        ) : null}
      </div>
    </header>
  );
};
