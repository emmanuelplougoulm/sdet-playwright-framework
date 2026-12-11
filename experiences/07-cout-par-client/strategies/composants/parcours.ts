import type { Page } from '@playwright/test';
import { JUSTIFICATIF, type Personne } from '../../commun/donnees';
import type { Client, Etape } from './client';
import { Identite } from './composants/identite';
import { Justificatif } from './composants/justificatif';
import { Signature } from './composants/signature';

// Joue les étapes d'un client dans l'ordre de sa config, jusqu'à une étape donnée (exclue) ou jusqu'au bout.
export async function parcourir(page: Page, client: Client, p: Personne, jusqua?: Etape) {
  await page.goto(`/?client=${client.id}`);
  for (const etape of client.etapes) {
    if (etape === jusqua) return;
    if (etape === 'identite') {
      const identite = new Identite(page, client);
      await identite.remplir(p);
      await identite.valider();
    } else if (etape === 'justificatif') {
      const justificatif = new Justificatif(page, client);
      await justificatif.deposer(JUSTIFICATIF);
      await justificatif.valider();
    } else {
      await new Signature(page, client).signerPour(p);
    }
  }
}
