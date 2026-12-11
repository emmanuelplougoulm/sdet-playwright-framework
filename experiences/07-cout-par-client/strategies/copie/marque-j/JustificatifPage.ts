import { expect, type Locator, type Page } from '@playwright/test';

type Fichier = { name: string; mimeType: string; buffer: Buffer };

// Marque J : écran « Votre justificatif », avec une zone de dépôt et un bouton.
export class JustificatifPage {
  readonly choisir: Locator;
  readonly recu: Locator;
  readonly suivant: Locator;

  constructor(private page: Page) {
    this.choisir = page.getByRole('button', { name: 'Choisir un fichier' });
    this.recu = page.getByRole('status');
    this.suivant = page.getByRole('button', { name: 'Continuer', exact: true });
  }

  async deposer(fichier: Fichier) {
    const selecteur = this.page.waitForEvent('filechooser');
    await this.choisir.click();
    await (await selecteur).setFiles(fichier);
    await expect(this.recu).toHaveText(`Fichier reçu : ${fichier.name}`);
  }

  async valider() {
    await this.suivant.click();
  }
}
