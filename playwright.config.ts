import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

// Browser tests: a real Chromium clicking through the production build, at phone and desktop size.
// Needs a build first (`pnpm build`); `pnpm check` does everything. On a new laptop, once:
// `pnpm exec playwright install chromium`.
const port = 3100
const cloudBrowser = '/opt/pw-browsers/chromium' // preinstalled in the Claude Code cloud machine
const launchOptions = {
  ...(existsSync(cloudBrowser) ? { executablePath: cloudBrowser } : {}),
  // Really offline: a new tab (Messenger, maps) can load before Playwright gets to answer for it.
  args: ['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'],
}

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 4,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['github'], ['list'], ['html', { open: 'never' }]] : [['dot']],
  use: {
    actionTimeout: 10_000,
    baseURL: `http://localhost:${port}`,
    locale: 'en-PH',
    timezoneId: 'Asia/Manila',
    permissions: ['clipboard-read', 'clipboard-write'],
    screenshot: 'only-on-failure',
    trace: 'off',
    launchOptions,
  },
  projects: [
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: { command: `pnpm exec next start -p ${port}`, port, reuseExistingServer: false, timeout: 30_000 },
})
