import { toast } from 'sonner';
import { useSettingsDialogStore } from '@/modules/settings/stores/useSettingsDialogStore';
import { resources } from '@/resources';

/** A reply that failed on the User's own key gets a way to Settings, where the key is replaced. */
export const offerSettingsForInvalidKey = (message: string): void => {
  toast.error(message, {
    action: {
      label: resources.chat.invalidOwnKeyAction,
      onClick: () => useSettingsDialogStore.getState().openSettings('keys'),
    },
  });
};
