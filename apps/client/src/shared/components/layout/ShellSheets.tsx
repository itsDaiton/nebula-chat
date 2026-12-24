import { resources } from '@/resources';
import { AccountFooter } from '@/shared/components/layout/AccountFooter';
import { PanelTop } from '@/shared/components/layout/PanelTop';
import { Sheet, SheetContent, SheetTitle } from '@/shared/components/ui/sheet';
import { useDrawerStore } from '@/shared/stores/useDrawerStore';
import { usePanelStore } from '@/shared/stores/usePanelStore';
import type { ShellSheetsProps } from '@/shared/types/types';

/** The small layout's side panels: the left one as a drawer, the right one as a bottom sheet. */
export const ShellSheets = ({
  leftOpen,
  rightOpen,
  renderLeftPanel,
  renderRightPanel,
}: ShellSheetsProps) => {
  const closeDrawer = useDrawerStore((state) => state.close);
  const closeSheet = usePanelStore((state) => state.closeSheet);

  return (
    <>
      <Sheet open={leftOpen} onOpenChange={(open) => !open && closeDrawer()}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[300px]! max-w-[85vw] gap-0 px-3 py-2.5"
        >
          <SheetTitle className="sr-only">{resources.shell.menu}</SheetTitle>
          <PanelTop onToggle={closeDrawer} />
          {renderLeftPanel(closeDrawer)}
          <AccountFooter />
        </SheetContent>
      </Sheet>
      <Sheet open={rightOpen} onOpenChange={(open) => !open && closeSheet()}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          // Focus on the close button would open its tooltip, which eats the first Escape.
          initialFocus={false}
          className="h-[62dvh]! gap-0"
        >
          <div className="mx-auto mt-2 mb-0.5 h-1 w-[38px] shrink-0 rounded-full bg-border-strong" />
          <SheetTitle className="sr-only">{resources.shell.inspector}</SheetTitle>
          {renderRightPanel(closeSheet)}
        </SheetContent>
      </Sheet>
    </>
  );
};
