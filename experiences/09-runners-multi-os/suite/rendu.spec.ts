import { test } from '@playwright/test';
import fs from 'node:fs';
import { ouvrir } from './page';

// Ce que l'utilisateur voit vraiment sur cette machine : la police dessinée par le navigateur,
// les dimensions de chaque bloc et son nombre de lignes. Ne compare rien : écrit MESURE_RENDU.
const ELEMENTS = ['h5', '.desc', '.prix', 'button'];

test('rendu', async ({ page }) => {
  test.skip(!process.env['MESURE_RENDU'], 'mesure seulement');
  await ouvrir(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument');
  const cartes: Record<string, unknown> = {};
  for (const carte of ['carte-web', 'carte-systeme']) {
    const blocs: Record<string, unknown> = {};
    for (const sel of ELEMENTS) {
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: `#${carte} ${sel}` });
      const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
      const mesure = await page.locator(`#${carte} ${sel}`).evaluate((e) => {
        const r = e.getBoundingClientRect();
        // Nombre de lignes du texte : les hauteurs distinctes de ses rectangles.
        const range = document.createRange(); range.selectNodeContents(e);
        const lignes = new Set([...range.getClientRects()].map((x) => Math.round(x.top))).size;
        return { largeur: +r.width.toFixed(2), hauteur: +r.height.toFixed(2), lignes, deborde: e.scrollWidth > e.clientWidth };
      });
      // Largeur du texte lui-même, indépendante de la largeur du bloc.
      const texte = await page.locator(`#${carte} ${sel}`).evaluate((e) => {
        const range = document.createRange(); range.selectNodeContents(e);
        return +range.getBoundingClientRect().width.toFixed(2);
      });
      blocs[sel] = { polices: fonts.map((f) => f.familyName), ...mesure, largeurTexte: texte };
    }
    const boite = await page.locator(`#${carte}`).boundingBox();
    cartes[carte] = { hauteurCarte: boite ? +boite.height.toFixed(2) : null, blocs };
  }
  fs.writeFileSync(process.env['MESURE_RENDU']!, JSON.stringify({ config: process.env['CONFIG'], navigateur: page.context().browser()?.version(), cartes }, null, 2));
});
