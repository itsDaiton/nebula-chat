import { useTheme } from 'next-themes';
import type { ThemeMode } from '@/shared/types/types';

export const useThemeMode = () => {
  const { resolvedTheme, setTheme } = useTheme();
  const themeMode: ThemeMode = resolvedTheme === 'dark' ? 'dark' : 'light';

  return { themeMode, toggleThemeMode: () => setTheme(themeMode === 'dark' ? 'light' : 'dark') };
};
