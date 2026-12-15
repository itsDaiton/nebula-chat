import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import coverageExclude from './coverage-exclude.json' with { type: 'json' };

const dirname = fileURLToPath(new URL('.', import.meta.url));

// Deliberately standalone rather than merged with vite.config.ts: that config
// registers `versionPlugin`, which writes public/version.json on buildStart and
// has no business running during a test.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': resolve(dirname, 'src') },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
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
