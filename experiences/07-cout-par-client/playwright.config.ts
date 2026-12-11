import { defineConfig } from '@playwright/test';

// Expérience 07 : la même suite (2 tests par client) écrite de deux façons, sur une application fictive en marque blanche.
const PORT = Number(process.env['PORT'] ?? 4307);

export default defineConfig({
  fullyParallel: true,
  workers: Number(process.env['WORKERS'] ?? 2),
  timeout: 20_000,
  outputDir: './test-results',
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    actionTimeout: 5_000,
    launchOptions: process.env['PW_CHROMIUM'] ? { executablePath: process.env['PW_CHROMIUM'] } : {},
  },
  webServer: {
    command: 'node app/serveur.mjs',
    port: PORT,
    reuseExistingServer: true,
    env: { PORT: String(PORT) },
  },
  projects: [
    { name: 'copie', testDir: './strategies/copie', testMatch: /\.spec\.ts/ },
    { name: 'composants', testDir: './strategies/composants', testMatch: /\.spec\.ts/ },
  ],
});
