import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',

    include: [
      'tests/unit/**/*.test.ts',
    ],

    exclude: [
      'node_modules/**',
      'dist/**',
      'tests/e2e/**',
    ],

    testTimeout: 15000,

    hookTimeout: 15000,

    maxWorkers: 2,

    reporters: ['default'],

    clearMocks: true,

    restoreMocks: true,
  },
})