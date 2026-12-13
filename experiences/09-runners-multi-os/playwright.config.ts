import { defineConfig } from '@playwright/test';

// Expérience 09 : la même petite page capturée sur plusieurs systèmes (runners GitHub Ubuntu, macOS, Windows,
// et l'image Docker de Playwright). CONFIG nomme la machine qui tourne ; REFS nomme celle dont on compare
// les références (par défaut, les siennes). Les références sont rangées par machine, sans suffixe automatique.
const CONFIG = process.env['CONFIG'] ?? 'local';
const REFS = process.env['REFS'] ?? CONFIG;

export default defineConfig({
  testDir: './suite',
  fullyParallel: true,
  workers: 2,
  retries: 0,
  timeout: 30_000,
  outputDir: './test-results',
  reporter: [['list']],
  snapshotPathTemplate: `{testDir}/../references/${REFS}/{arg}{ext}`,
  expect: {
    // Stricte, comme la stratégie A de l'expérience 06 : un seul pixel différent suffit.
    toHaveScreenshot: { maxDiffPixels: 0 },
  },
  use: { browserName: 'chromium', viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
});
