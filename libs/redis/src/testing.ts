import type { AuthStore } from './authStore';

// TTLs are ignored: a test that needs expiry fakes the clock around the code that reads the store.
export const createMemoryAuthStore = (): AuthStore => {
  const entries = new Map<string, string>();
  return {
    get: async (key) => entries.get(key) ?? null,
    getAndDelete: async (key) => {
      const value = entries.get(key) ?? null;
      entries.delete(key);
      return value;
    },
    increment: async (key) => {
      const next = Number(entries.get(key) ?? 0) + 1;
      entries.set(key, String(next));
      return next;
    },
    set: async (key, value) => {
      entries.set(key, value);
    },
    delete: async (key) => {
      entries.delete(key);
    },
  };
};
