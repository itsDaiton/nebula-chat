import type { ReactNode } from 'react';

/** Plain rows split by thin lines. */
export const SettingsGroup = ({ children }: { children: ReactNode }) => (
  <div className="divide-y divide-border">{children}</div>
);
