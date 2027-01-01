// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// UI tests: npm run test:ui. They run against the built and minified site, the same files GitHub Pages serves.
import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_PORT || 4173);
// Locally the installed Google Chrome is used, so nothing is downloaded. CI uses Playwright's Chromium.
const channel = process.env.E2E_CHANNEL || (process.env.CI ? 'chromium' : 'chrome');

export default defineConfig({
  testDir: 'e2e',
  // Dot folders are skipped by home/build.mjs, so a report (it has an index.html) is never published.
  outputDir: 'e2e/.results',
  reporter: [['list'], ['html', { outputFolder: 'e2e/.report', open: 'never' }]],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    channel,
    contextOptions: { reducedMotion: 'reduce' },
    trace: process.env.CI ? 'on-first-retry' : 'off',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel } },
  ],
  webServer: {
    command: 'npm run build && node e2e/serve.mjs',
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    env: { E2E_PORT: String(port) },
  },
});
