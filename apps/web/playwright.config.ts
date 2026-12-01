import { defineConfig, devices } from '@playwright/test';

const webUrl = 'http://127.0.0.1:3000';
const apiUrl = 'http://127.0.0.1:3001';

export default defineConfig({
  testDir: './tests',
  reporter: 'list',
  forbidOnly: Boolean(process.env.CI),
  use: {
    ...devices['Desktop Chrome'],
    baseURL: webUrl,
  },
  webServer: [
    {
      command: 'npm run start',
      cwd: '../api',
      url: `${apiUrl}/api/v1/health/live`,
      env: { API_HOST: '127.0.0.1', API_PORT: '3001', NODE_ENV: 'test' },
    },
    {
      command: 'npm run start -- --port 3000',
      url: webUrl,
    },
  ],
});
