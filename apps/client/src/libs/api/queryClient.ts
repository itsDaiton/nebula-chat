import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import type { CreateQueryClientOptions } from '@/libs/api/types/types';
import { toast } from 'sonner';
import { resources } from '@/resources';

/** Toasts a failed query or mutation; its message is safe to show (see toAppError). */
const notifyError = (error: Error) => {
  // The message is the id, so several queries failing for one reason show one toast.
  toast.error(resources.errors.title, { id: error.message, description: error.message });
};

// The single place a failure is reported; components read `query.error` for inline states.
export const createQueryClient = ({ retry = 1 }: CreateQueryClientOptions = {}) =>
  new QueryClient({
    // A query or mutation flagged `meta.inlineError` renders its own failure, so it is not toasted twice.
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (query.meta?.inlineError !== true) notifyError(error);
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (mutation.meta?.inlineError !== true) notifyError(error);
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: 5 * 60_000,
        retry,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
  });

export const queryClient = createQueryClient();
