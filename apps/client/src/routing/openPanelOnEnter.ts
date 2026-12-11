import { usePanelStore } from '@/shared/stores/usePanelStore';

/** A route's `onEnter` for a link that names a row in `key`: it opens the right panel even if it was left closed. */
export const openPanelOnEnter =
  <TKey extends string>(key: TKey) =>
  ({ search }: { search: Partial<Record<TKey, unknown>> }) => {
    if (search[key]) usePanelStore.getState().openRight();
  };
