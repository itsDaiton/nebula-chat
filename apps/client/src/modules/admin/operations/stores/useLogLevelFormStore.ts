import { create } from 'zustand';
import type { LogLevelFormState } from '@/modules/admin/operations/types/types';

const initial = { service: 'server', target: 'root', level: 'debug', ttlSeconds: 900 } as const;

export const useLogLevelFormStore = create<LogLevelFormState>((set) => ({
  ...initial,
  choose: (patch) => set(patch),
  reset: () => set(initial),
}));
