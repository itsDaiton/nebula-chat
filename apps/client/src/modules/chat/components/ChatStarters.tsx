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
import { pickStarters } from '@/modules/chat/utils/pickStarters';
import { useStarterFill } from '@/modules/chat/hooks/useStarterFill';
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
export const ChatStarters = () => {
  const { isGuest } = useAuth();
  const starters = useMemo(() => pickStarters(resources.chat.starters), []);
  const { fill, clearOnLeave } = useStarterFill();

  if (isGuest) return null;

  return (
    <div ref={clearOnLeave} className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
      {starters.map(({ icon, prompt }) => {
        const Icon = ICONS[icon];
        return (
          <button
            key={prompt}
            type="button"
            className="flex max-sm:min-h-11 items-start gap-2.5 rounded-lg bg-raised px-3 py-2.5 text-left text-sm text-foreground-secondary transition-colors hover:bg-border-strong"
            onClick={() => fill(prompt)}
          >
            <Icon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            <span>{prompt}</span>
          </button>
        );
      })}
    </div>
  );
};
