import { useMemo } from 'react';
import {
  BookOpenIcon,
  CalendarDaysIcon,
  LightbulbIcon,
  MoonIcon,
  PenLineIcon,
  ScaleIcon,
  SmileIcon,
  UtensilsCrossedIcon,
  WalletIcon,
} from 'lucide-react';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useReconnect } from '@/modules/auth/hooks/useReconnect';
import { pickStarters } from '@/modules/chat/utils/empty/pickStarters';
import { useComposerWall } from '@/modules/chat/hooks/composer/useComposerWall';
import { useStarterFill } from '@/modules/chat/hooks/composer/useStarterFill';
import { resources } from '@/resources';

const ICONS = {
  pen: PenLineIcon,
  book: BookOpenIcon,
  calendar: CalendarDaysIcon,
  utensils: UtensilsCrossedIcon,
  lightbulb: LightbulbIcon,
  smile: SmileIcon,
  scale: ScaleIcon,
  moon: MoonIcon,
  wallet: WalletIcon,
};

/** Four random starter prompts for a new chat: picking one fills the composer, ready to send or edit. A Guest sees none, so a capped allowance is not spent on a throwaway prompt. */
export const Starters = () => {
  const { user, isGuest } = useAuth();
  const { hasNoSession } = useReconnect();
  const isWalled = useComposerWall();
  const starters = useMemo(() => pickStarters(resources.chat.starters), []);
  const { fill, clearOnLeave } = useStarterFill();

  // Behind the wall there is no composer to fill; without a session their unseen place would be a gap.
  if (isGuest || isWalled || (!user && hasNoSession)) return null;

  return (
    <div
      ref={clearOnLeave}
      className="grid grid-cols-1 gap-2 sm:grid-cols-2"
      // Until the User is known they keep their place unseen: a Guest gets none.
      style={{ visibility: user ? undefined : 'hidden' }}
    >
      {starters.map(({ icon, prompt }) => {
        const Icon = ICONS[icon];
        return (
          <button
            key={prompt}
            type="button"
            className="flex min-h-11.5 items-center gap-3 rounded-lg bg-raised px-3.5 py-3 text-left text-sm leading-[1.4] text-foreground-secondary transition-colors hover:bg-raised-hover"
            onClick={() => fill(prompt)}
          >
            <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span>{prompt}</span>
          </button>
        );
      })}
    </div>
  );
};
