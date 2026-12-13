import type { KeyHintsFooterProps } from '@/shared/types/types';
import { Kbd } from '@/shared/components/ui/kbd';
import { KEY_HINT_CLASS } from '@/shared/utils/keyHintClass';

/** The strip under a list that names the keys that drive it; `trailing` sits at the far end. */
export const KeyHintsFooter = ({ hints, trailing }: KeyHintsFooterProps) => (
  <div className="flex items-center gap-4 border-t border-border bg-raised px-3.5 py-2 text-[11.5px] text-faint">
    {hints.map(({ keys, label }) => (
      <span key={label} className="inline-flex items-center gap-1.5">
        {keys.map((key) => (
          <Kbd key={key} className={KEY_HINT_CLASS}>
            {key}
          </Kbd>
        ))}
        {label}
      </span>
    ))}
    {trailing && <span className="ml-auto">{trailing}</span>}
  </div>
);
