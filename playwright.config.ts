import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.e2e.ts',
  use: { browserName:'chromium', channel:'chrome', baseURL: 'http://127.0.0.1:4173', reducedMotion:'reduce' },
  webServer: { command:'npm run dev', url:'http://127.0.0.1:4173', reuseExistingServer:true },
});
