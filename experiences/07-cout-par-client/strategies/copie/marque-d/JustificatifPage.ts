import { expect, type Locator, type Page } from '@playwright/test';

type Fichier = { name: string; mimeType: string; buffer: Buffer };

// Marque D : écran « Votre justificatif », avec un champ fichier.
export class JustificatifPage {
  readonly champ: Locator;
  readonly recu: Locator;
  readonly suivant: Locator;

  constructor(page: Page) {
    this.champ = page.getByLabel('Justificatif');
    this.recu = page.getByRole('status');
    this.suivant = page.getByRole('button', { name: 'Continuer', exact: true });
  }

  async deposer(fichier: Fichier) {
    await this.champ.setInputFiles(fichier);
    await expect(this.recu).toHaveText(`Fichier reçu : ${fichier.name}`);
  }

  async valider() {
    await this.suivant.click();
  }
}
