import type { Page } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

// Ouvre la page de test, avec le défaut demandé par DEFAUT (aucun par défaut), et attend la police web.
export async function ouvrir(page: Page) {
  const url = new URL(pathToFileURL(path.join(__dirname, '..', 'page', 'index.html')).href);
  const defaut = process.env['DEFAUT'];
  if (defaut) url.searchParams.set('defaut', defaut);
  await page.goto(url.href);
  await page.evaluate(() => document.fonts.ready);
}
