import { defineConfig } from 'tsdown';

export default defineConfig({
  // `testing` is the in-memory fakes apps' and libs' tests import as `@nebula-chat/redis/testing`.
  entry: ['src/index.ts', 'src/testing.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  outDir: 'dist',
  sourcemap: true,
  // Emit index.js (CJS) and index.mjs (ESM), the names the exports map points at.
  fixedExtension: false,
  target: 'es2022',
  deps: {
    neverBundle: ['ioredis', '@nebula-chat/otel', '@opentelemetry/api'],
  },
});
