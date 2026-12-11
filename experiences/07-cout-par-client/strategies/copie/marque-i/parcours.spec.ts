import { test, expect } from '@playwright/test';
import { PERSONNE } from '../../../commun/donnees';
import { IdentitePage } from './IdentitePage';
import { SignaturePage } from './SignaturePage';

test.describe('Marque I', () => {
  test('le parcours complet aboutit', async ({ page }) => {
    await page.goto('/?client=marque-i');
    const identite = new IdentitePage(page);
    await identite.remplir(PERSONNE);
    await identite.valider();
    const signature = new SignaturePage(page);
    await signature.signerPour(PERSONNE);
    await expect(signature.confirmation).toBeVisible();
  });

  test('l’identité incomplète est refusée', async ({ page }) => {
    await page.goto('/?client=marque-i');
    const identite = new IdentitePage(page);
    await identite.valider();
    await expect(identite.erreur).toHaveText('Champ obligatoire : Prénom');
  });
});
