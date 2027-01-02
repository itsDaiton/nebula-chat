// @ts-check
// Import boundaries the AGENTS.md files document. Known violations are baselined in
// .dependency-cruiser-known-violations.json (`pnpm deps:baseline` after fixing one), so CI fails only on new ones.

// Client module layers, lowest first (.claude/rules/client-modules.md): a module imports only from the layers under its own.
const CLIENT_LAYERS = [
  'auth|runs',
  'sessions',
  'commandPalette|settings|device|live',
  'chat',
  'inspector',
  'admin',
];

const clientModuleRules = CLIENT_LAYERS.flatMap((layer, index) =>
  layer.split('|').map((name) => ({
    name: `client-${name}-not-above`,
    comment: `modules/${name} must not import a module of its own layer or a later one; what both need goes to shared/.`,
    severity: 'error',
    from: { path: `^apps/client/src/modules/${name}/`, pathNot: '/tests/' },
    to: {
      path: `^apps/client/src/modules/(${CLIENT_LAYERS.slice(index).join('|')})/`,
      pathNot: `^apps/client/src/modules/${name}/`,
    },
  })),
);

// Server module layers, lowest first (apps/server/AGENTS.md → Module Pattern). Types infer from the Zod
// schemas, so types and validation are one layer.
const LAYERS = ['types|validation', 'repository', 'service', 'routes'];

const layerRules = LAYERS.slice(0, -1).map((layer, index) => ({
  name: `server-${layer.replace('|', '-')}-not-above`,
  comment: `A ${layer} file must not import a later layer.`,
  severity: 'error',
  from: { path: `^apps/server/src/modules/(?:admin/)?[^/]+/[^/]+\\.(${layer})\\.ts$` },
  to: {
    path: `^apps/server/src/modules/(?:admin/)?[^/]+/[^/]+\\.(${LAYERS.slice(index + 1).join('|')})\\.ts$`,
  },
}));

// Lib layers, lowest first (.claude/rules/libs-layers.md): a lib imports only from the layers under its own.
const LIB_LAYERS = ['errors', 'contracts', 'otel', 'db|redis', 'auth'];

// A built lib resolves to its dist/, an unbuilt one (as in CI) stays `@nebula-chat/<name>`.
const lib = (names) => `^(?:libs|@nebula-chat)/(?:${names})(?:/|$)`;

const libRules = LIB_LAYERS.flatMap((layer, index) =>
  layer.split('|').map((name) => ({
    name: `lib-${name}-not-above`,
    comment: `libs/${name} must not import a lib of its own layer or a later one.`,
    severity: 'error',
    from: { path: `^libs/${name}/` },
    to: { path: lib(LIB_LAYERS.slice(index).join('|')), pathNot: lib(name) },
  })),
);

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
      name: 'client-cli-libs',
      comment:
        'The client and the CLI reach the system over HTTP, so they use only contracts and errors.',
      severity: 'error',
      from: { path: '^apps/(client|cli)/' },
      to: { path: lib('otel|db|redis|auth') },
    },
    {
      name: 'worker-not-auth',
      comment: 'Only the server signs Users in; a job carries their ids.',
      severity: 'error',
      from: { path: '^apps/worker/' },
      to: { path: lib('auth') },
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
    ...clientModuleRules,
    {
      name: 'client-module-has-a-layer',
      comment: 'A new module takes its place in CLIENT_LAYERS.',
      severity: 'error',
      from: {
        path: '^apps/client/src/modules/',
        pathNot: `^apps/client/src/modules/(${CLIENT_LAYERS.join('|')})/`,
      },
      to: {},
    },
    {
      name: 'client-no-cross-module-utils',
      comment:
        "Another module's utils/ are its internals: `runs` and `auth` publish theirs, anything else a second module needs moves to shared/.",
      severity: 'error',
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
        path: '^apps/server/src/modules/admin/[^/]+/[^/]+\\.(repository|service|routes)\\.ts$',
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
    {
      name: 'server-queries-in-repositories',
      comment:
        'A query lives in a *.repository.ts. Only the chat send opens a transaction, and it hands `tx` to the services.',
      severity: 'error',
      from: {
        path: '^apps/server/src/modules/.+\\.(types|validation|service|routes|hook)\\.ts$',
        pathNot: '^apps/server/src/modules/chat/chat\\.service\\.ts$',
      },
      to: { path: ['^apps/server/src/db\\.ts$', 'node_modules/drizzle-orm/'] },
    },
    {
      name: 'server-gates-private',
      comment:
        'A route names its Access level in `config.access`; the authGate plugin attaches the gate. Read the session through sessionData.',
      severity: 'error',
      from: {
        path: '^apps/server/src/',
        pathNot: ['^apps/server/src/plugins/authGate', '/tests/'],
      },
      to: { path: '^apps/server/src/plugins/authGate/(operatorGate|accessHook|authRoutes)\\.ts$' },
    },
    {
      name: 'server-queue-owns-bullmq',
      comment: 'A producer is a file in queue/; only Operations reads the queues, through them.',
      severity: 'error',
      from: { path: '^apps/server/src/', pathNot: ['^apps/server/src/queue/', '/tests/'] },
      to: { path: 'node_modules/bullmq/', dependencyTypesNot: ['type-only'] },
    },
    {
      name: 'worker-queries-in-repositories',
      comment: 'A Drizzle query lives in the *Repository.ts that implements its port.',
      severity: 'error',
      from: { path: '^apps/worker/src/', pathNot: ['Repository\\.ts$', '/tests/'] },
      to: { path: 'node_modules/drizzle-orm/' },
    },
    {
      name: 'worker-provider-table',
      comment: 'What the worker knows about one provider is its entry in llm/providers.ts.',
      severity: 'error',
      from: {
        path: '^apps/worker/src/',
        pathNot: ['^apps/worker/src/llm/providers\\.ts$', '/tests/'],
      },
      to: { path: 'node_modules/@langchain/(openai|anthropic)/' },
    },
    {
      name: 'worker-llm-under-replies',
      comment: 'llm/ is the model layer the runners build on, so it imports none of them.',
      severity: 'error',
      from: { path: '^apps/worker/src/llm/', pathNot: '/tests/' },
      to: { path: '^apps/worker/src/(replies|directReplies|runs)/' },
    },
    {
      name: 'worker-one-model-call-wrapper',
      comment:
        'Every model call goes through callModel, which takes the process-wide slot and opens the span.',
      severity: 'error',
      from: {
        path: '^apps/worker/src/',
        pathNot: [
          '^apps/worker/src/llm/callModel\\.ts$',
          '^apps/worker/src/worker\\.ts$',
          '/tests/',
        ],
      },
      to: { path: '^apps/worker/src/llm/concurrencyLimiter\\.ts$' },
    },
    ...layerRules,
    ...libRules,
  ],
  options: {
    doNotFollow: { path: ['node_modules', '^(apps|libs)/[^/]+/dist/'] },
    exclude: { path: ['\\.gen\\.ts$', '/generated/', '^apps/[^/]+/dist/'] },
    tsPreCompilationDeps: true,
    // Holds every app's `paths` alias, so one run covers all of them.
    tsConfig: { fileName: 'tsconfig.depcruise.json' },
    enhancedResolveOptions: { extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'] },
  },
};
