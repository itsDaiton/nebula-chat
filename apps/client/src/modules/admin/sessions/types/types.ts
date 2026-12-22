import type { AdminSessionDetail } from '@/libs/api/generated/model/adminSessionDetail';
import type { sessionsSearchSchema } from '@/modules/admin/sessions/utils/sessionsSearch';
import type { z } from 'zod';

/** What the Sessions table's URL holds, and what the open transcript carries so going back keeps it. */
export type SessionsSearch = z.infer<typeof sessionsSearchSchema>;

export type SessionFiltersProps = {
  search: SessionsSearch;
  /** `replace` keeps typing in the search box out of the history. */
  onChange: (patch: Partial<SessionsSearch>, replace?: boolean) => void;
};

export type SessionMetaPanelProps = { onClose: () => void };

export type SessionFactsProps = { session: AdminSessionDetail };
