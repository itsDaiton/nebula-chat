import type { AuthLayoutProps } from '@/modules/auth/types/types';
import { Nebula } from '@/shared/components/brand/Nebula';
import { NebulaLogo } from '@/shared/components/brand/NebulaLogo';
import { cn } from '@/shared/utils/cn';

// The canvas fill keeps stars out from behind text that sits outside the card.
const OFF_CARD = 'rounded-sm bg-canvas';

/** The shell every auth page shares: the app's mark above a single card on the nebula, and any way out below it. */
export const AuthLayout = ({ children, footer, wide = false }: AuthLayoutProps) => (
  <main className="isolate flex min-h-dvh flex-col items-center justify-center gap-[22px] bg-canvas p-5 text-foreground">
    <Nebula />
    {/* The header hides the wordmark on a phone; here it is the page's only branding. */}
    <NebulaLogo
      className={cn(
        'max-sm:-my-[9px] max-sm:min-h-11 [&>span]:text-lg [&>svg]:size-[22px]',
        OFF_CARD,
      )}
    />
    <div
      className={cn(
        'w-full rounded-xl bg-panel px-5 py-6 shadow-sheet sm:p-7',
        wide ? 'max-w-[420px]' : 'max-w-[380px]',
      )}
    >
      {children}
    </div>
    {footer && <div className={OFF_CARD}>{footer}</div>}
  </main>
);
