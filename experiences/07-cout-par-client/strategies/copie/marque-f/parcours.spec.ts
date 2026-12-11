import { test, expect } from '@playwright/test';
import { JUSTIFICATIF, PERSONNE } from '../../../commun/donnees';
import { IdentitePage } from './IdentitePage';
import { JustificatifPage } from './JustificatifPage';
import { SignaturePage } from './SignaturePage';

test.describe('Marque F', () => {
  test('le parcours complet aboutit', async ({ page }) => {
    await page.goto('/?client=marque-f');
    const justificatif = new JustificatifPage(page);
    await justificatif.deposer(JUSTIFICATIF);
    await justificatif.valider();
    const identite = new IdentitePage(page);
    await identite.remplir(PERSONNE);
    await identite.valider();
    const signature = new SignaturePage(page);
    await signature.signerPour(PERSONNE);
    await expect(signature.confirmation).toBeVisible();
  });

  test('l’identité incomplète est refusée', async ({ page }) => {
    await page.goto('/?client=marque-f');
    const justificatif = new JustificatifPage(page);
    await justificatif.deposer(JUSTIFICATIF);
    await justificatif.valider();
    const identite = new IdentitePage(page);
    await identite.valider();
    await expect(identite.erreur).toHaveText('Champ obligatoire : Prénom');
  });
});
