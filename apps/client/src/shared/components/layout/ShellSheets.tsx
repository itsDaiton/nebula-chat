import { resources } from '@/resources';
import { AccountFooter } from '@/shared/components/layout/AccountFooter';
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
        <SheetContent side="left" showCloseButton={false} className="gap-0">
          <SheetTitle className="sr-only">{resources.shell.menu}</SheetTitle>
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
          className="max-h-[70dvh] gap-0 rounded-t-2xl"
        >
          <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-border-strong" />
          <SheetTitle className="sr-only">{resources.shell.inspector}</SheetTitle>
          {renderRightPanel(closeSheet)}
        </SheetContent>
      </Sheet>
    </>
  );
};
