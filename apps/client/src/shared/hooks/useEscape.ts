import { useEventListener } from '@/shared/hooks/useEventListener';

// An open popup takes its own Escape first.
const POPUP =
  '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [role="combobox"][aria-expanded="true"]';

/** Runs `callback` on an Escape that no popup or field has already used, while `isActive`. */
export const useEscape = (isActive: boolean, callback: () => void) =>
  useEventListener<KeyboardEvent>(
    'keydown',
    (event) => {
      if (!isActive || event.key !== 'Escape' || event.defaultPrevented) return;
      if (event.target instanceof Element && event.target.closest(POPUP)) return;
      callback();
    },
    document,
  );
