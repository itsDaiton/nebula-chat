// What a bundle breaks without an error, checked by scripts/bundle-app.ts (docs/adr/0045).

/** A bundled third-party file. */
export type BundledFile = { packageName: string; source: string };

/** A package an enabled OpenTelemetry instrumentation patches, and the versions it accepts. */
export type PatchedModule = { name: string; supportedVersions: string[] };

// Packages that name their own path, each read and found harmless in a bundle.
const HARMLESS_OWN_PATH: Record<string, string> = {
  '@fastify/swagger': 'only for a default title and version, which plugins/openapi.ts sets',
  '@grpc/grpc-js': 'only for the channelz and ORCA services, which nothing starts',
  bullmq: 'only for sandboxed processors in their own file',
  'import-in-the-middle': 'only in a comment',
  msgpackr: 'only to find msgpackr-extract',
  'msgpackr-extract': 'an optional native speed-up that is not installed',
  pino: 'only for transports: pretty logs, never in production',
  'thread-stream': "only for pino's transports",
};

// Patchable packages that are not patched in the plain build either. The range is part of the key, so a wider one asks again.
const NEVER_PATCHED: Record<string, string> = {
  '@grpc/grpc-js@^1.0.0': 'the exporters load it before telemetry starts',
  'openai@>=4.19.0 <7': 'the worker is on a newer major',
  'pino@>=5.14.0 <11': 'switched off in libs/otel',
};

const OWN_PATH = /\b__(?:dirname|filename)\b|\bimport\.meta\.(?:url|dirname|filename)\b/;

const FIX = 'Add it to EXTERNAL in scripts/bundle-app.ts and to the dependencies of the app';

/** One message per package that must stay outside the bundle, or be listed above with the reason it need not. */
export const findUnbundleable = (files: BundledFile[], patched: PatchedModule[]): string[] => {
  const bundled = new Set(files.map((file) => file.packageName));
  const readers = new Set(
    files.filter((file) => OWN_PATH.test(file.source)).map((file) => file.packageName),
  );
  return [
    ...[...readers]
      .filter((name) => !(name in HARMLESS_OWN_PATH))
      .map(
        (name) =>
          `${name} uses its own path, which a bundle changes, so files it reads beside itself are not found. ${FIX}, or to HARMLESS_OWN_PATH in scripts/bundleChecks.ts.`,
      ),
    ...patched
      .filter(({ name }) => bundled.has(name))
      .map(({ name, supportedVersions }) => ({
        name,
        key: `${name}@${supportedVersions.join(' || ')}`,
      }))
      .filter(({ key }) => !(key in NEVER_PATCHED))
      .map(
        ({ name, key }) =>
          `${name} is patched by OpenTelemetry (${key}), which cannot reach it in a bundle. ${FIX}, or to NEVER_PATCHED in scripts/bundleChecks.ts.`,
      ),
  ];
};
