import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4332/'
export default defineConfig({
  testDir: 'tests',
  workers: 2,
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    {name: 'chromium', use: {browserName: 'chromium'}},
    {name: 'webkit', use: {browserName: 'webkit'}},
  ],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4332 --strictPort',
    url: baseURL,
  },
})
