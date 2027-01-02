import { useCallback, useRef, useSyncExternalStore } from 'react';
import { usePaletteStore } from '@/shared/stores/usePaletteStore';
import type { PaletteAction } from '@/shared/types/types';

const isVisible = ({ visible }: PaletteAction) => visible !== false;

/** Lists the actions in the palette while the calling component is mounted (subscribe lifecycle, no effect). */
export const useRegisterPaletteActions = (actions: PaletteAction[]) => {
  const latest = useRef(actions);
  latest.current = actions;
  const register = usePaletteStore((state) => state.register);
  const visibleIds = actions
    .filter(isVisible)
    .map((action) => action.id)
    .join('\n');

  const subscribe = useCallback(
    () =>
      register(
        latest.current.filter(isVisible).map((action) => ({
          ...action,
          // The registered copy outlives this render, so it reads the closure of the latest one.
          perform: () => latest.current.find((current) => current.id === action.id)?.perform(),
        })),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-registers when the set of visible actions changes
    [register, visibleIds],
  );

  useSyncExternalStore(subscribe, () => null);
};
