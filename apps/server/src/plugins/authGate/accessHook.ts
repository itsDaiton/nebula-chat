import type { FastifyInstance, RouteOptions, onRequestAsyncHookHandler } from 'fastify';
import {
  ACCESS_LEVELS,
  ACCESS_SENTENCE,
  DOCS_PREFIX,
  SECURITY,
  accessErrors,
  isAccessLevel,
} from '@server/plugins/authGate/accessLevel';
import type { AccessLevel } from '@server/plugins/authGate/accessLevel';
import {
  requireAdmin,
  requireAuthentication,
  requireRegistered,
  requireVerified,
} from '@server/plugins/authGate/gates';
import { requireOperator } from '@server/plugins/authGate/operatorGate';

declare module 'fastify' {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- module augmentation merges only into an interface
  interface FastifyContextConfig {
    access?: AccessLevel;
    /** Reads the auth session past the cookie cache, which outlives a revoked one by up to five minutes. */
    freshSession?: boolean;
  }
}

// `null` is `public`: no gate.
const GATES: Record<AccessLevel, onRequestAsyncHookHandler | null> = {
  public: null,
  user: requireAuthentication,
  registered: requireRegistered,
  verified: requireVerified,
  admin: requireAdmin,
  operator: requireOperator,
};

// @fastify/cors adds `OPTIONS *`; a preflight carries no credentials, so it must stay public.
const isPublicPlugin = (method: string | string[], url: string): boolean =>
  url === DOCS_PREFIX || url.startsWith(`${DOCS_PREFIX}/`) || (method === 'OPTIONS' && url === '*');

/** The route's declared level, `public` for the plugins' own routes; a route with neither is refused at boot. */
const levelOf = ({ url, method, config }: RouteOptions): AccessLevel => {
  const declared = config?.access;
  const level = declared ?? (isPublicPlugin(method, url) ? 'public' : undefined);
  if (isAccessLevel(level)) return level;
  throw new Error(
    `Route ${[method].flat().join('|')} ${url} must declare an Access level in config.access (one of ${ACCESS_LEVELS.join(', ')}), got ${String(declared)}.`,
  );
};

const describeAccess = (description: string, level: AccessLevel): string => {
  const line = `Access: ${level}`;
  // A HEAD route Fastify derives from a GET arrives here already documented.
  if (description.endsWith(line)) return description;
  const sentences = [description, ACCESS_SENTENCE[level]].filter(Boolean).join(' ');
  return `${sentences}\n\n${line}`.trim();
};

/** The app-wide `onRoute` hook: refuses a route with no Access level, gates it, and documents it from its level. */
export const applyAccessLevels = (app: FastifyInstance) => {
  // App-wide (this plugin is fastify-plugin wrapped), so every route is checked, whichever scope registers it.
  app.addHook('onRoute', (route) => {
    const level = levelOf(route);
    const gate = GATES[level];
    const hooks = [route.onRequest ?? []].flat();
    // A HEAD route Fastify derives from a GET reuses the options this hook already changed.
    if (gate && !hooks.includes(gate)) route.onRequest = [gate, ...hooks];

    const { schema } = route;
    if (!schema || schema.hide) return;
    route.schema = {
      ...schema,
      // A copy per route: shared arrays serialize as YAML anchors in the generated spec.
      security: structuredClone(SECURITY[level]),
      // The route's own entries win, so one can describe an error more precisely.
      response: { ...accessErrors(level), ...(schema.response as object | undefined) },
      description: describeAccess(schema.description ?? '', level),
    };
  });
};
