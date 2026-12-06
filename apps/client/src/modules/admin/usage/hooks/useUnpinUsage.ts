import { getRouteApi } from '@tanstack/react-router';

const route = getRouteApi('/_app/admin/usage');

/** Clears `pinned` in the URL and closes the panel. */
export const useUnpinUsage = (onClose: () => void) => {
  const navigate = route.useNavigate();

  return () => {
    void navigate({ search: (previous) => ({ ...previous, pinned: undefined }), replace: true });
    onClose();
  };
};
