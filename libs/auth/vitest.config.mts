import { defineConfig } from 'vitest/config';
import coverageExclude from './coverage-exclude.json' with { type: 'json' };

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      // The list is `coverage-exclude.json`, which build.yml reads too so Sonar measures the same denominator.
      exclude: coverageExclude,
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
