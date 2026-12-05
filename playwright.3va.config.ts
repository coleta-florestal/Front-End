import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '.env.local') });

export default defineConfig({
  testDir: './tests/3va',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: {
    timeout: 15_000,
  },
  reporter: [['list'], ['html', { outputFolder: 'playwright-report-3va', open: 'never' }]],
  use: {
    baseURL: 'http://localhost:3000',
    viewport: { width: 1280, height: 720 },
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    launchOptions: {
      slowMo: Number(process.env.SLOW_MO ?? 0),
    },
  },
  projects: [
    {
      name: 'setup-3va',
      testMatch: /auth\.3va\.setup\.ts/,
    },
    {
      name: '3va-carbono',
      testMatch: [
        /uc42-equacoes-carbono\.spec\.ts/,
        /uc43-calculo-carbono\.spec\.ts/,
        /uc44-cenarios-carbono\.spec\.ts/,
        /uc45-comparar-exportar-carbono\.spec\.ts/,
        /uc46-dashboard-carbono\.spec\.ts/,
      ],
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        storageState: 'playwright/.auth/3va-admin.json',
      },
      dependencies: ['setup-3va'],
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
