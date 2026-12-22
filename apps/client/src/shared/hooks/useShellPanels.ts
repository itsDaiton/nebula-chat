import { useRouterState } from '@tanstack/react-router';
import { useRef } from 'react';
import { useIsDesktop } from '@/shared/hooks/useIsDesktop';
import { useDrawerStore } from '@/shared/stores/useDrawerStore';
import { usePanelStore } from '@/shared/stores/usePanelStore';

/** The side panels of the layout on screen: beside the page on desktop, a drawer and a sheet over it below that. */
export const useShellPanels = (hideRight = false) => {
  const isDesktop = useIsDesktop();
  const panels = usePanelStore();
  const drawer = useDrawerStore();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  // The overlays belong to the small layout and to the page they opened over (guarded render-time write, no effect).
  const frame = useRef({ pathname, isDesktop });
  if (frame.current.pathname !== pathname || frame.current.isDesktop !== isDesktop) {
    frame.current = { pathname, isDesktop };
    // Deferred: a store write during render warns about updating subscribers mid-render.
    queueMicrotask(() => {
      drawer.close();
      panels.closeSheet();
    });
  }

  return isDesktop
    ? {
        isDesktop,
        leftOpen: panels.leftOpen,
        rightOpen: panels.rightOpen && !hideRight,
        toggleLeft: panels.toggleLeft,
        toggleRight: panels.toggleRight,
      }
    : {
        isDesktop,
        leftOpen: drawer.isOpen,
        rightOpen: panels.sheetOpen && !hideRight,
        toggleLeft: drawer.toggle,
        toggleRight: panels.toggleSheet,
      };
};
