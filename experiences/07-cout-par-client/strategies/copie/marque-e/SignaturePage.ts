import type { Locator, Page } from '@playwright/test';
import type { Personne } from '../../../commun/donnees';

// Marque E : écran « Signature ».
export class SignaturePage {
  readonly accord: Locator;
  readonly signer: Locator;
  readonly confirmation: Locator;

  constructor(page: Page) {
    this.accord = page.getByLabel('J’accepte les conditions');
    this.signer = page.getByRole('button', { name: 'Signer', exact: true });
    this.confirmation = page.getByRole('heading', { name: 'Dossier envoyé' });
  }

  async signerPour(p: Personne) {
    await this.accord.check();
    await this.signer.click();
  }
}
