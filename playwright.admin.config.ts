import { defineConfig, devices } from '@playwright/test'
import base from './playwright.config'

// The admin and what it does to the site (`pnpm test:admin`). Apart from the other browser tests,
// because here prices and designs really change. Needs the practice database: see scripts/check.mjs.
export default defineConfig({
  ...base,
  testDir: 'tests/admin',
  outputDir: 'test-results/admin',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  projects: [{ name: 'admin', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
})
