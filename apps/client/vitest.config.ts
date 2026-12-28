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
    // One jsdom per worker with a fresh window and module graph per file; `forks` rebuilt it for every file.
    pool: 'vmForks',
    globals: true,
    // Room for a busy machine; only a test that is failing anyway waits this long.
    testTimeout: 20_000,
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    coverage: {
      // Not v8: in a VM context it re-reports every script its worker ever loaded.
      provider: 'istanbul',
      reporter: ['text-summary', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      // The list is `coverage-exclude.json`, which build.yml reads too so Sonar measures the same denominator.
      exclude: coverageExclude,
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
