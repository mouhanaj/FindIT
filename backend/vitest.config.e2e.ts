import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Overrides .env: the tests erase their database, so it must not be the real one.
    env: {
      MONGODB_URI:
        process.env.E2E_MONGODB_URI ?? 'mongodb://127.0.0.1:27017/findit_e2e',
      JWT_SECRET: 'e2e-only-secret-that-protects-nothing',
      ADMIN_SETUP_TOKEN: 'e2e-only-setup-token-that-protects-nothing',
      CORS_ORIGIN: 'http://localhost:5173',
      OBSERVE_APP_KEY: '',
      OBSERVE_APP_SECRET: '',
    },
  },
});
