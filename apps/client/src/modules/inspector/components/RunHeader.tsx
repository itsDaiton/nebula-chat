import { RunStatusBadge } from '@/modules/inspector/components/RunStatusBadge';
import type { RunProps } from '@/modules/inspector/types/types';
import { runDurationMs } from '@/modules/inspector/utils/runDuration';
import { formatDuration } from '@/shared/utils/format/duration';
import { formatDateTime } from '@/shared/utils/format/date';
import { resources } from '@/resources';
import { formatTokens } from '@/shared/utils/format/tokens';

const { run: text } = resources.inspector;

export const RunHeader = ({ run }: RunProps) => {
  const { status, steps, tokensUsed, tokenBudget, createdAt, startedAt } = run;
  const duration = runDurationMs(run);
  const facts = [
    text.steps(steps.length),
    ...(duration === null ? [] : [formatDuration(duration)]),
    formatDateTime(startedAt ?? createdAt),
  ];

  return (
    <header className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <RunStatusBadge status={status} withDot />
        <span className="font-mono text-[11.5px] text-muted-foreground tabular-nums">
          {facts.join(' · ')}
        </span>
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between gap-2 text-[11.5px] font-medium text-muted-foreground">
          <span>{text.budget}</span>
          <span className="font-mono tabular-nums">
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
            className="block h-1.5 w-full appearance-none overflow-hidden rounded-full border-0 bg-hover [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-foreground [&::-webkit-progress-bar]:bg-hover [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-foreground"
          />
        ) : null}
      </div>
    </header>
  );
};
