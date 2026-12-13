import { test, expect } from '@playwright/test';
import { ouvrir } from './page';

// Trois captures : chaque carte seule, puis la page entière.
const CAPTURES = [
  { nom: 'carte-web', selecteur: '#carte-web' },
  { nom: 'carte-systeme', selecteur: '#carte-systeme' },
  { nom: 'page', selecteur: null },
] as const;

for (const c of CAPTURES) {
  test(c.nom, async ({ page }) => {
    await ouvrir(page);
    if (c.selecteur) await expect(page.locator(c.selecteur)).toHaveScreenshot(`${c.nom}.png`);
    else await expect(page).toHaveScreenshot(`${c.nom}.png`);
  });
}
