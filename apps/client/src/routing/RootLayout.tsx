import { QueryClientProvider } from '@tanstack/react-query';
import { Outlet, useRouteContext } from '@tanstack/react-router';
import { useLiveChannel } from '@/modules/live/hooks/useLiveChannel';
import { RouterDevtools } from '@/routing/RouterDevtools';
import { Toaster as SonnerToaster } from '@/shared/components/ui/sonner';
import { TooltipProvider } from '@/shared/components/ui/tooltip';
import { ThemeProvider } from '@/shared/components/ThemeProvider';

export const RootLayout = () => {
  const { queryClient } = useRouteContext({ from: '__root__' });
  useLiveChannel(queryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Outlet />
          <SonnerToaster />
        </TooltipProvider>
      </ThemeProvider>
      <RouterDevtools />
    </QueryClientProvider>
  );
};
