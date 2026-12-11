import { getRouteApi } from '@tanstack/react-router';

const route = getRouteApi('/_app/admin/usage');

/** Lets go of the pinned row the Usage right panel shows, then closes the panel. */
export const useUnpin = (onClose: () => void) => {
  const navigate = route.useNavigate();

  return () => {
    void navigate({ search: (previous) => ({ ...previous, pinned: undefined }), replace: true });
    onClose();
  };
};
