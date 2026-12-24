import { useMediaQuery } from '@/shared/hooks/useMediaQuery';

/** From here up the side panels sit around the page; below it they are a drawer and a sheet. */
export const useIsDesktop = () => useMediaQuery('(min-width: 62em)');
