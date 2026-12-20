import { useModelPickerStore } from '@/modules/chat/stores/useModelPickerStore';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';

/** Stands in for send while the picked Model is Retired: it opens the picker. */
export const ChooseModelButton = () => {
  const setOpen = useModelPickerStore((state) => state.setOpen);

  return (
    <Button type="button" size="sm" onClick={() => setOpen(true)}>
      {resources.chat.retiredModel.chooseModel}
    </Button>
  );
};
