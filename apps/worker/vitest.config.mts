import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import coverageExclude from './coverage-exclude.json' with { type: 'json' };

const dirname = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  // `@worker/*` is a tsconfig path alias; Vitest resolves through Vite, so it is restated here.
  resolve: {
    alias: { '@worker': resolve(dirname, 'src') },
  },
  test: {
    environment: 'node',
    // Room for a busy machine; only a test that is failing anyway waits this long.
    testTimeout: 20_000,
    hookTimeout: 30_000,
    include: ['src/**/*.test.ts'],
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
