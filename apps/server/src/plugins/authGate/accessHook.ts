import type { FastifyInstance, onRequestAsyncHookHandler } from 'fastify';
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
  // Module augmentation can only merge into an interface, which the repo otherwise forbids.
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  interface FastifyContextConfig {
    access?: AccessLevel;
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

/** The app-wide `onRoute` hook: refuses a route with no Access level, gates it, and documents it from its level. */
export const applyAccessLevels = (app: FastifyInstance) => {
  // App-wide (this plugin is fastify-plugin wrapped), so every route is checked, whichever scope registers it.
  app.addHook('onRoute', (route) => {
    const url = route.url;
    const declared = route.config?.access;
    const level = declared ?? (isPublicPlugin(route.method, url) ? 'public' : undefined);
    if (!isAccessLevel(level)) {
      const method = Array.isArray(route.method) ? route.method.join('|') : route.method;
      throw new Error(
        `Route ${method} ${url} must declare an Access level in config.access (one of ${ACCESS_LEVELS.join(', ')}), got ${String(declared)}.`,
      );
    }

    const gate = GATES[level];
    // A HEAD route Fastify derives from a GET reuses the options this hook already changed.
    if (gate) {
      const existing = route.onRequest ?? [];
      const hooks = Array.isArray(existing) ? existing : [existing];
      if (!hooks.includes(gate)) {
        route.onRequest = [gate, ...hooks];
      }
    }

    const schema = route.schema;
    if (schema && !schema.hide) {
      const line = `Access: ${level}`;
      const description = schema.description ?? '';
      // A HEAD route Fastify derives from a GET arrives here already documented.
      const documented = description.endsWith(line);
      const ownResponses = typeof schema.response === 'object' ? schema.response : {};
      route.schema = {
        ...schema,
        // A copy per route: shared arrays serialize as YAML anchors in the generated spec.
        security: structuredClone(SECURITY[level]),
        // The route's own entries win, so one can describe an error more precisely.
        response: { ...accessErrors(level), ...ownResponses },
        description: documented
          ? description
          : [description, ACCESS_SENTENCE[level]]
              .filter(Boolean)
              .join(' ')
              .concat(`\n\n${line}`)
              .trim(),
      };
    }
  });
};
