import { auth } from '@server/auth';
import type { AdminRole } from '@server/modules/admin/admins/admins.types';

type AdminPluginApi = {
  setRole: (input: {
    body: { userId: string; role: AdminRole };
    headers: Headers;
  }) => Promise<unknown>;
  banUser: (input: {
    body: { userId: string; banReason?: string; banExpiresIn?: number };
    headers: Headers;
  }) => Promise<unknown>;
  unbanUser: (input: { body: { userId: string }; headers: Headers }) => Promise<unknown>;
};

// `AuthInstance` is the base `Auth` (TS2883), so the admin plugin's endpoints are typed here.
export const adminApi = () => auth.api as unknown as AdminPluginApi;
