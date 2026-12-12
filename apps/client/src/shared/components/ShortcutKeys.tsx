import { resources } from '@/resources';
import { Kbd, KbdGroup } from '@/shared/components/ui/kbd';
import { currentOS } from '@/shared/utils/currentOS';
import type { ShortcutKeysProps } from '@/shared/types/types';
import { shortcutKeys } from '@/shared/utils/shortcutKeys';

/** A shortcut as key caps, led by the platform modifier. */
export const ShortcutKeys = ({ shortcut, kbdClassName }: ShortcutKeysProps) => (
  <KbdGroup>
    {[resources.shell.modifier[currentOS()], ...shortcutKeys(shortcut)].map((key) => (
      <Kbd key={key} className={kbdClassName}>
        {key}
      </Kbd>
    ))}
  </KbdGroup>
);
