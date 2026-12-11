import { test, expect } from '@playwright/test';
import { PERSONNE } from '../../commun/donnees';
import { CLIENTS } from './clients';
import { Identite } from './composants/identite';
import { Signature } from './composants/signature';
import { parcourir } from './parcours';

// Les deux mêmes tests pour chaque client de la liste.
for (const client of CLIENTS) {
  test.describe(client.nom, () => {
    test('le parcours complet aboutit', async ({ page }) => {
      await parcourir(page, client, PERSONNE);
      await expect(new Signature(page, client).confirmation).toBeVisible();
    });

    test('l’identité incomplète est refusée', async ({ page }) => {
      await parcourir(page, client, PERSONNE, 'identite');
      const identite = new Identite(page, client);
      await identite.valider();
      await expect(identite.erreur).toHaveText('Champ obligatoire : Prénom');
    });
  });
}
