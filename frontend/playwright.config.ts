import {
  defineConfig,
  devices,
} from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',

  fullyParallel: false,

  workers: 1,

  retries: 0,

  timeout: 30000,

  expect: {
    timeout: 5000,
  },

  reporter: [
    ['list'],
    [
      'html',
      {
        open: 'never',
        outputFolder: 'playwright-report',
      },
    ],
  ],

  use: {
    baseURL: 'http://127.0.0.1:5173',

    headless: true,

    screenshot: 'only-on-failure',

    video: 'off',

    trace: 'retain-on-failure',

    actionTimeout: 10000,
  },

  projects: [
    {
      name: 'chromium',

      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],

  webServer: {
    command:
      'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort',

    url: 'http://127.0.0.1:5173',

    reuseExistingServer: true,

    timeout: 60000,
  },
})