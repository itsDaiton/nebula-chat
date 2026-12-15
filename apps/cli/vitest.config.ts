import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import coverageExclude from './coverage-exclude.json' with { type: 'json' };

const dirname = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  // `@cli/*` is a tsconfig path alias; Vitest resolves through Vite, so it is restated here.
  resolve: {
    alias: { '@cli': resolve(dirname, 'src') },
  },
  test: {
    environment: 'node',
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
