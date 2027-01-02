// Bundles the app in the working directory for production and fills its V8 compile cache (docs/adr/0045).
// Run from apps/server or apps/worker after `build`; writes dist/src/bundle/.
import { execFileSync } from 'node:child_process';
import { copyFileSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, extname, resolve } from 'node:path';
import { build } from 'esbuild';
import type { Loader, Metafile, Plugin } from 'esbuild';
import { findUnbundleable } from './bundleChecks.ts';
import type { BundledFile, PatchedModule } from './bundleChecks.ts';

const ROOT = resolve('../..');
const app = basename(process.cwd());
const SRC = resolve('dist/src');
// A folder under dist/src, so a path a module reads relative to its own folder (`../resources`) still resolves.
const OUT = resolve(SRC, 'bundle');

// Native or wasm code, packages that read files beside themselves, and the two that OpenTelemetry patches as Node requires them.
const EXTERNAL = [
  '@copilotkit/aimock',
  '@fastify/swagger-ui',
  'ioredis',
  'pg',
  'sharp',
  'tiktoken',
];

// What env.ts requires, pointing nowhere: loading the modules must never see the deployment's own values.
const PLACEHOLDER_ENV = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgresql://placeholder@127.0.0.1:1/placeholder',
  REDIS_URL: 'redis://127.0.0.1:1',
  OPENAI_API_KEY: 'placeholder',
  BETTER_AUTH_SECRET: 'placeholder-better-auth-secret-never-used',
  BETTER_AUTH_URL: 'https://placeholder.invalid',
  RESEND_API_KEY: 'placeholder',
  EMAIL_FROM: 'placeholder@placeholder.invalid',
};

// Loads what the entry imports, never the entry itself: that is what connects, migrates and consumes jobs.
const FILL_CACHE = `
const { join } = require('node:path');
const { Socket } = require('node:net');
const { constants, enableCompileCache, flushCompileCache } = require('node:module');
Socket.prototype.connect = () => {
  console.error('A module opened a connection while loading.');
  process.exit(1);
};
const bundle = process.argv[1];
const { status, message } = enableCompileCache({ directory: join(bundle, 'compile-cache'), portable: true });
if (status !== constants.compileCacheStatus.ENABLED) throw new Error('No compile cache: ' + message);
require(join(bundle, 'app.js')).load();
flushCompileCache();
process.exit(0);
`;

// A full map of the dependencies is 10 MB that Node parses on the first error. One segment per file still names the package and file.
const mapDependenciesByFile: Plugin = {
  name: 'map-dependencies-by-file',
  setup: ({ onLoad }) => {
    onLoad({ filter: /\/node_modules\/.*\.[cm]?js$/ }, ({ path }) => {
      const map = JSON.stringify({ version: 3, sources: [path], names: [], mappings: 'AAAA' });
      const url = `data:application/json;base64,${Buffer.from(map).toString('base64')}`;
      return {
        contents: `${readFileSync(path, 'utf8')}\n//# sourceMappingURL=${url}`,
        loader: extname(path).slice(-2) as Loader,
      };
    });
  },
};

const PACKAGE = /.*\/node_modules\/((?:@[^/]+\/)?[^/]+)\//;

const bundledFiles = ({ inputs }: Metafile): BundledFile[] =>
  Object.keys(inputs).flatMap((input) => {
    const path = resolve(input);
    const packageName = PACKAGE.exec(path)?.[1];
    return packageName ? [{ packageName, source: readFileSync(path, 'utf8') }] : [];
  });

type Instrumentations = {
  getNodeAutoInstrumentations: () => { _modules?: PatchedModule[] }[];
};

const patchedModules = (): PatchedModule[] => {
  const { getNodeAutoInstrumentations } = createRequire(resolve(ROOT, 'libs/otel/package.json'))(
    '@opentelemetry/auto-instrumentations-node',
  ) as Instrumentations;
  const modules = getNodeAutoInstrumentations().flatMap(({ _modules }) => _modules ?? []);
  // The field is private to OpenTelemetry; without it the check would pass everything.
  if (!modules.some(({ name }) => name === 'pg')) {
    throw new Error('Cannot read which packages OpenTelemetry patches');
  }
  return modules;
};

const entry = readFileSync(resolve(SRC, `${app}.js`), 'utf8');
const imports = [...entry.matchAll(/\brequire\("([^"]+)"\)/g)].map((match) => match[1]);
if (imports.length === 0) throw new Error(`Found no imports in dist/src/${app}.js`);

const main = async (): Promise<void> => {
  rmSync(OUT, { recursive: true, force: true });
  const { metafile } = await build({
    stdin: {
      contents: `
      exports.load = () => { ${imports.map((path) => `require(${JSON.stringify(path)});`).join(' ')} };
      exports.start = () => { require('./${app}.js'); };
    `,
      resolveDir: SRC,
    },
    outfile: resolve(OUT, 'app.js'),
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: `node${process.versions.node}`,
    external: EXTERNAL,
    // Class and function names reach logs and error envelopes.
    keepNames: true,
    minifyWhitespace: true,
    // Node prints the failing line of an uncaught error.
    lineLimit: 500,
    sourcemap: true,
    sourcesContent: false,
    // CommonJS output has no `import.meta`, which some ESM dependencies read.
    define: { 'import.meta.url': '__bundleUrl' },
    banner: { js: "const __bundleUrl = require('node:url').pathToFileURL(__filename).href;" },
    plugins: [mapDependenciesByFile],
    metafile: true,
    logLevel: 'warning',
  });
  copyFileSync(resolve(ROOT, 'scripts/bundleLauncher.cjs'), resolve(OUT, `${app}.js`));

  const problems = findUnbundleable(bundledFiles(metafile), patchedModules());
  if (problems.length > 0) throw new Error(problems.join('\n'));

  execFileSync(process.execPath, ['-e', FILL_CACHE, OUT], {
    env: PLACEHOLDER_ENV,
    stdio: 'inherit',
  });
};

void main();
