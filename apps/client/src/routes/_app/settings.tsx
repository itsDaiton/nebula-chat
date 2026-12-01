import { createFileRoute, redirect } from '@tanstack/react-router';
import { useSettingsDialogStore } from '@/modules/settings/stores/useSettingsDialogStore';
import { settingsSearchSchema } from '@/modules/settings/utils/settingsSearch';

// Settings is a dialog, not a page: an old link lands on `/` with the dialog open, on `?section=` if given.
export const Route = createFileRoute('/_app/settings')({
  validateSearch: settingsSearchSchema,
  beforeLoad: ({ search }) => {
    useSettingsDialogStore.getState().openSettings(search.section);
    throw redirect({ to: '/', replace: true });
  },
});
