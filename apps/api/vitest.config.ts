import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    // Cada archivo arranca su propia base de datos.
    hookTimeout: 30_000,
    testTimeout: 15_000,
  },
});
