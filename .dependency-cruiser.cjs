// @ts-check
// Import boundaries the AGENTS.md files document. Known violations are baselined in
// .dependency-cruiser-known-violations.json (`pnpm deps:baseline` after fixing one), so CI fails only on new ones.

// Server module layers, lowest first (apps/server/AGENTS.md → Module Pattern). Types infer from the Zod
// schemas, so types and validation are one layer.
const LAYERS = ['types|validation', 'repository', 'service', 'controller', 'routes'];

const layerRules = LAYERS.slice(0, -1).map((layer, index) => ({
  name: `server-${layer.replace('|', '-')}-not-above`,
  comment: `A ${layer} file must not import a later layer.`,
  severity: 'error',
  from: { path: `^apps/server/src/modules/(?:admin/)?[^/]+/[^/]+\\.(${layer})\\.ts$` },
  to: {
    path: `^apps/server/src/modules/(?:admin/)?[^/]+/[^/]+\\.(${LAYERS.slice(index + 1).join('|')})\\.ts$`,
  },
}));

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      from: { pathNot: '/tests?/' },
      to: { circular: true },
    },
    {
      name: 'no-cross-app',
      comment: 'Apps share code only through libs/*.',
      severity: 'error',
      from: { path: '^apps/([^/]+)/' },
      to: { path: '^apps/', pathNot: '^apps/$1/' },
    },
    {
      name: 'libs-not-apps',
      comment: 'A lib is under every app, so it imports none of them.',
      severity: 'error',
      from: { path: '^libs/[^/]+/src/' },
      to: { path: '^apps/' },
    },
    {
      name: 'client-shared-not-modules',
      comment:
        'shared/ is cross-module, except the app shell in layout/, which composes the modules.',
      severity: 'error',
      from: {
        path: '^apps/client/src/shared/',
        pathNot: '^apps/client/src/shared/components/layout/',
      },
      to: { path: '^apps/client/src/modules/' },
    },
    {
      name: 'client-runs-imports-no-module',
      comment:
        'Run presentation sits under chat, the Inspector and admin, so it imports none of them.',
      severity: 'error',
      from: { path: '^apps/client/src/modules/runs/' },
      to: { path: '^apps/client/src/modules/(?!runs/)' },
    },
    {
      name: 'client-no-cross-module-utils',
      comment:
        "Another module's utils/ are its internals: `runs` and `auth` publish theirs, anything else a second module needs moves to shared/.",
      severity: 'warn',
      from: { path: '^apps/client/src/modules/([^/]+)/' },
      to: {
        path: '^apps/client/src/modules/.*/utils/[^/]+$',
        pathNot: ['^apps/client/src/modules/$1/', '^apps/client/src/modules/(runs|auth)/'],
      },
    },
    {
      name: 'client-admin-tabs-isolated',
      comment:
        'An admin tab imports no other tab: what two tabs use lives in admin/shared/, and AdminLayout composes the tabs.',
      severity: 'error',
      from: {
        path: '^apps/client/src/modules/admin/(audit|operations|overview|runs|sessions|usage|users)/',
      },
      to: {
        path: '^apps/client/src/modules/admin/(audit|operations|overview|runs|sessions|usage|users)/',
        pathNot: '^apps/client/src/modules/admin/$1/',
      },
    },
    {
      name: 'client-admin-shared-not-tabs',
      comment: 'admin/shared/ is under every tab, so it imports none of them.',
      severity: 'error',
      from: { path: '^apps/client/src/modules/admin/shared/' },
      to: {
        path: '^apps/client/src/modules/admin/(audit|operations|overview|runs|sessions|usage|users)/',
      },
    },
    {
      name: 'server-feature-no-cross-behaviour',
      comment:
        'An admin feature may read another feature’s types, validation and helpers, never its behaviour layers.',
      severity: 'error',
      from: { path: '^apps/server/src/modules/admin/([^/]+)/', pathNot: '/tests/' },
      to: {
        path: '^apps/server/src/modules/admin/[^/]+/[^/]+\\.(repository|service|controller|routes)\\.ts$',
        pathNot: '^apps/server/src/modules/admin/$1/',
      },
    },
    {
      name: 'worker-repository-implements-a-port',
      comment:
        'A worker repository implements a port (*Store.ts, modelCallLedger.ts) and never imports a runner.',
      severity: 'error',
      from: { path: '^apps/worker/src/.+Repository\\.ts$', pathNot: '/tests/' },
      to: {
        path: '^apps/worker/src/',
        pathNot: ['(Store|modelCallLedger|messageRepository)\\.ts$', '^apps/worker/src/db\\.ts$'],
      },
    },
    {
      name: 'worker-runners-independent',
      comment:
        'The Direct reply and the Run share the reply files in replies/; neither imports the other (only the store port types cross).',
      severity: 'error',
      from: { path: '^apps/worker/src/(directReplies|runs)/', pathNot: '/tests/' },
      to: {
        path: '^apps/worker/src/(directReplies|runs)/',
        pathNot: ['^apps/worker/src/$1/', 'directReplyStore\\.ts$'],
      },
    },
    {
      name: 'server-repository-module-private',
      comment:
        'A module’s repository is read only inside that module; another module goes through its service.',
      severity: 'error',
      from: { path: '^apps/server/src/modules/(?:admin/)?([^/]+)/', pathNot: '/tests/' },
      to: {
        path: '^apps/server/src/modules/(?:admin/)?[^/]+/[^/]+\\.repository\\.ts$',
        pathNot: '^apps/server/src/modules/(?:admin/)?$1/',
      },
    },
    ...layerRules,
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: ['\\.gen\\.ts$', '/generated/', '/dist/'] },
    tsPreCompilationDeps: true,
    // Holds every app's `paths` alias, so one run covers all of them.
    tsConfig: { fileName: 'tsconfig.depcruise.json' },
    enhancedResolveOptions: { extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'] },
  },
};
