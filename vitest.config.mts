import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Rule tests: prices, orders, dates, links, drafts, guest lists. No browser, about a second.
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
  test: { include: ['tests/unit/**/*.test.ts'] },
})
