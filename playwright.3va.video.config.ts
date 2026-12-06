import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '.env.local') });

/**
 * Configuração local para gravação contínua em vídeo único da 3ª V.A. (UC42–UC46).
 * Espelha o formato da ATV 13 sem alterar o playwright.config.ts compartilhado.
 */
export default defineConfig({
  testDir: './tests/3va',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 180_000,
  expect: {
    timeout: 20_000,
  },
  reporter: [['list'], ['html', { outputFolder: 'playwright-report-3va-video', open: 'never' }]],
  use: {
    baseURL: 'http://localhost:3000',
    viewport: { width: 1280, height: 720 },
    launchOptions: {
      slowMo: Number(process.env.VIDEO_SLOW_MO ?? 260),
    },
  },
  projects: [
    {
      name: '3va-video',
      testMatch: /3va-video-continuo\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
      },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 120 * 1000,
  },
});
