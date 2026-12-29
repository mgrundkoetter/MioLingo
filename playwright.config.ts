import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:4173/MioLingo/it/'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [{ name: 'iphone', use: { ...devices['iPhone 15'] } }],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url,
    env: { VITE_RANGLISTE: 'http://localhost:8787', VITE_RANGLISTE_KONTAKT: 'Test' },
    reuseExistingServer: !process.env.CI,
  },
})
