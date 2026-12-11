import type { Locator, Page } from '@playwright/test';
import type { Personne } from '../../../commun/donnees';
import type { Client } from '../client';

// Écran « Signature », pour tous les clients : case à cocher, et nom à retaper pour certains.
export class Signature {
  readonly accord: Locator;
  readonly nomSignature: Locator;
  readonly signer: Locator;
  readonly confirmation: Locator;

  constructor(page: Page, private client: Client) {
    this.accord = page.getByLabel('J’accepte les conditions');
    this.nomSignature = page.getByLabel('Saisissez votre nom pour signer');
    this.signer = page.getByRole('button', { name: 'Signer', exact: true });
    this.confirmation = page.getByRole('heading', { name: 'Dossier envoyé' });
  }

  async signerPour(p: Personne) {
    await this.accord.check();
    if (this.client.signature === 'nom') await this.nomSignature.fill(p.nom);
    await this.signer.click();
  }
}
