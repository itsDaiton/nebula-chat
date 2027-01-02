import { useParams } from '@tanstack/react-router';
import { ContextRing } from '@/modules/chat/components/composer/ContextRing';
import { useContextUsage } from '@/modules/chat/hooks/model/useContextUsage';
import { levelColor } from '@/modules/chat/utils/composer/contextLevel';
import { resources } from '@/resources';
import { ProviderLogo } from '@/shared/components/brand/ProviderLogo';
import { Button } from '@/shared/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/components/ui/tooltip';
import { cn } from '@/shared/utils/cn';
import { formatCompactTokens, formatTokens } from '@/shared/utils/format/tokens';

const { contextUsage: text } = resources.chat;

export const ContextPopover = () => {
  const { id: sessionId } = useParams({ strict: false });
  const usage = useContextUsage(sessionId);
  if (!usage) return null;

  const { model, used, budget, share, percent, level, messagesIncluded, messagesTotal } = usage;
  const { tokens } = resources.chat.meta;

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={text.label(percent)}
                  // A phone's composer has no room for it until the context fills up.
                  className={cn('rounded-full', level === 'normal' && 'max-sm:hidden')}
                />
              }
            />
          }
        >
          <ContextRing share={share} level={level} />
        </TooltipTrigger>
        <TooltipContent>
          {text.tooltip(percent, formatCompactTokens(used), formatCompactTokens(budget))}
        </TooltipContent>
      </Tooltip>
      <PopoverContent
        side="top"
        align="center"
        sideOffset={10}
        aria-label={text.title}
        className="w-85 max-w-[calc(100vw-2rem)] p-4"
      >
        <div className="flex items-center gap-3.5">
          <ContextRing share={share} level={level} size={52} strokeWidth={5} />
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold">{text.title}</p>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ProviderLogo provider={model.provider} className="size-3" />
              {model.label}
            </p>
          </div>
          <p className={cn('text-xl font-medium tabular-nums', levelColor[level])}>{percent}%</p>
        </div>
        <div className="mt-3.5 flex items-baseline justify-between gap-3 text-sm">
          <span className="text-foreground-secondary">{text.sent}</span>
          <span className="text-foreground-secondary tabular-nums">
            {text.sentValue(formatTokens(used), formatTokens(budget))}
          </span>
        </div>
        <div
          aria-hidden="true"
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-border-strong"
        >
          <div
            className={cn('h-full rounded-full bg-current', levelColor[level])}
            style={{ width: `${share * 100}%` }}
          />
        </div>
        <dl className="mt-3.5 flex flex-col gap-2 text-sm">
          {[
            [text.included, text.includedValue(messagesIncluded, messagesTotal)],
            [text.reserved, tokens(formatTokens(model.maxOutput))],
            [text.title, tokens(formatTokens(model.contextWindow))],
          ].map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-foreground-secondary tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </PopoverContent>
    </Popover>
  );
};
