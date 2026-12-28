import type { KeyHintsFooterProps } from '@/shared/types/types';
import { Kbd } from '@/shared/components/ui/kbd';

/** The strip under a list that names the keys that drive it, so a phone has none; `trailing` sits at the far end. */
export const KeyHintsFooter = ({ hints, trailing }: KeyHintsFooterProps) => (
  <div className="flex items-center gap-4 px-3.5 py-2 text-xs text-muted-foreground max-sm:hidden">
    {hints.map(({ keys, label }) => (
      <span key={label} className="inline-flex items-center gap-1.5">
        {keys.map((key) => (
          <Kbd key={key}>{key}</Kbd>
        ))}
        {label}
      </span>
    ))}
    {trailing && <span className="ml-auto">{trailing}</span>}
  </div>
);
