import { useIsDesktop } from '@/shared/hooks/useIsDesktop';
import { useTheme } from 'next-themes';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import {
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  OctagonXIcon,
  Loader2Icon,
} from 'lucide-react';

const BELOW_HEADER = { top: 64 };

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = 'system' } = useTheme();
  const isDesktop = useIsDesktop();

  return (
    <Sonner
      // Below desktop the bottom holds the composer and the drawer's account area; the top clears the header.
      position={isDesktop ? 'bottom-right' : 'top-center'}
      offset={isDesktop ? undefined : BELOW_HEADER}
      mobileOffset={BELOW_HEADER}
      theme={theme as ToasterProps['theme']}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast: 'surface-hint focus-visible:focus-outline!',
          description: 'text-muted-foreground!',
          actionButton: 'h-7! rounded-sm! bg-raised! px-2.5! text-sm! text-foreground!',
        },
      }}
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          '--normal-bg': 'var(--hint)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'transparent',
          '--border-radius': 'var(--radius-lg)',
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
