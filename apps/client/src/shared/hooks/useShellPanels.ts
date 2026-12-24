import { useRouterState } from '@tanstack/react-router';
import { useRef } from 'react';
import { useIsDesktop } from '@/shared/hooks/useIsDesktop';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { useDrawerStore } from '@/shared/stores/useDrawerStore';
import { usePanelStore } from '@/shared/stores/usePanelStore';
import type { ShellPanelsOptions } from '@/shared/types/types';

/** The side panels of the layout on screen: around the page on desktop, a drawer and a sheet over it below that. */
export const useShellPanels = ({ isNewChat, hideRight }: ShellPanelsOptions) => {
  const isDesktop = useIsDesktop();
  // Up to here a docked right panel would leave the page too narrow, so it floats over the sheet.
  const isWide = useMediaQuery('(min-width: 1181px)');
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

  if (!isDesktop) {
    return {
      isDesktop,
      leftOpen: drawer.isOpen,
      rightOpen: panels.sheetOpen && !hideRight,
      rightFloats: false,
      toggleLeft: drawer.toggle,
      toggleRight: panels.toggleSheet,
    };
  }

  const rightOpen = (isNewChat ? panels.newChatPanelOpen : panels.rightOpen) && !hideRight;
  return {
    isDesktop,
    leftOpen: panels.leftOpen,
    rightOpen,
    rightFloats: rightOpen && !isWide,
    toggleLeft: panels.toggleLeft,
    toggleRight: isNewChat ? panels.toggleNewChatPanel : panels.toggleRight,
  };
};
