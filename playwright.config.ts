import { defineConfig } from '@playwright/test'
export default defineConfig({
  globalSetup: './tests/ready.ts',
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: 'http://localhost:3000',
    reducedMotion: 'reduce',
    channel: process.env.BROWSER_CHANNEL,
  },
})
