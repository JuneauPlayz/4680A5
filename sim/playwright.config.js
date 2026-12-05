import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(process.env.GAME_DIR ?? path.join(here, '..', 'game'));
const port = Number(process.env.PORT ?? 8123);

export default defineConfig({
  testDir: here,
  testMatch: ['smoke.spec.js', 'ui.spec.js'],
  outputDir: path.join(here, 'test-results'),
  timeout: 300_000,
  reporter: 'list',
  use: { baseURL: `http://127.0.0.1:${port}`, actionTimeout: 20_000 },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npx http-server "${gameDir}" -p ${port} -s -c-1`,
    cwd: here,
    url: `http://127.0.0.1:${port}/index.html`,
    reuseExistingServer: false, // never test whatever else happens to be on the port
  },
});
