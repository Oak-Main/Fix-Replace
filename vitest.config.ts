import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// `@/*` mirrors tsconfig.json paths, so tests can import the app's own modules
// (routes, lib) the same way the app does.
const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  resolve: {
    alias: { '@': root },
  },
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    globals: false,
  },
});
