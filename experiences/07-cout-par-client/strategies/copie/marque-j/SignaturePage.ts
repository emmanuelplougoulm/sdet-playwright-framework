import type { Locator, Page } from '@playwright/test';
import type { Personne } from '../../../commun/donnees';

// Marque J : écran « Signature », avec le nom à retaper.
export class SignaturePage {
  readonly accord: Locator;
  readonly nomSignature: Locator;
  readonly signer: Locator;
  readonly confirmation: Locator;

  constructor(page: Page) {
    this.accord = page.getByLabel('J’accepte les conditions');
    this.nomSignature = page.getByLabel('Saisissez votre nom pour signer');
    this.signer = page.getByRole('button', { name: 'Signer', exact: true });
    this.confirmation = page.getByRole('heading', { name: 'Dossier envoyé' });
  }

  async signerPour(p: Personne) {
    await this.accord.check();
    await this.nomSignature.fill(p.nom);
    await this.signer.click();
  }
}
