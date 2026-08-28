import { defineConfig, devices } from '@playwright/test'

// The tests replay answers recorded from the real agent (see e2e/record.mjs), so they need no agent and no model.
export default defineConfig({
  testDir: 'e2e',
  reporter: 'list',
  use: { baseURL: 'http://localhost:5181', channel: 'chrome' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
  webServer: { command: 'npm run build && npx vite preview --port 5181 --strictPort', url: 'http://localhost:5181', reuseExistingServer: false },
})
