import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import coverageExclude from './coverage-exclude.json' with { type: 'json' };

const dirname = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  // `@server/*` is a tsconfig path alias (AGENTS.md forbids relative imports),
  // and Vitest resolves through Vite, not tsc — so it has to be restated here.
  resolve: {
    alias: { '@server': resolve(dirname, 'src') },
  },
  test: {
    environment: 'node',
    // Room for a busy machine; only a test that is failing anyway waits this long.
    testTimeout: 20_000,
    hookTimeout: 30_000,
    include: ['src/**/*.test.ts'],
    setupFiles: ['src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'lcov'],
      include: ['src/**/*.ts'],
      // The list is `coverage-exclude.json`, which build.yml reads too so Sonar measures the same denominator.
      exclude: coverageExclude,
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
