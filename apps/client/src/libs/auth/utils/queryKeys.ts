/** Every react-query key that wraps a better-auth call, so none is hand-written twice. */
export const authQueryKeys = {
  sessionBootstrap: ['auth', 'session-bootstrap'] as const,
  accounts: ['auth', 'accounts'] as const,
  adminSession: ['auth', 'admin-session'] as const,
  device: (userCode: string) => ['auth', 'device', userCode] as const,
};
