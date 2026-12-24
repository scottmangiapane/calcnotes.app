import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  forbidOnly: true,
  fullyParallel: true,
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:3222' },
  webServer: {
    command: 'npm run build && npm run preview -- --port 3222 --strictPort',
    url: 'http://localhost:3222',
  },
  workers: 2,
});
