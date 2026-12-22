import { useSyncExternalStore } from 'react';

// From here up the side panels fit beside the page; below it they are a drawer and a sheet.
const DESKTOP_QUERY = '(min-width: 62em)';

const subscribe = (onChange: () => void) => {
  const list = window.matchMedia(DESKTOP_QUERY);
  list.addEventListener('change', onChange);
  return () => list.removeEventListener('change', onChange);
};

export const useIsDesktop = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(DESKTOP_QUERY).matches);
