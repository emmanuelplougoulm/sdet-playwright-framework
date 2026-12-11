import { expect, type Locator, type Page } from '@playwright/test';
import type { Client } from '../client';

type Fichier = { name: string; mimeType: string; buffer: Buffer };

// Écran « Votre justificatif », pour tous les clients : champ fichier ou zone de dépôt.
export class Justificatif {
  readonly champ: Locator;
  readonly choisir: Locator;
  readonly recu: Locator;
  readonly suivant: Locator;

  constructor(private page: Page, private client: Client) {
    this.champ = page.getByLabel('Justificatif');
    this.choisir = page.getByRole('button', { name: 'Choisir un fichier' });
    this.recu = page.getByRole('status');
    this.suivant = page.getByRole('button', { name: client.suivant ?? 'Continuer', exact: true });
  }

  async deposer(fichier: Fichier) {
    if (this.client.depot === 'zone') {
      const selecteur = this.page.waitForEvent('filechooser');
      await this.choisir.click();
      await (await selecteur).setFiles(fichier);
    } else {
      await this.champ.setInputFiles(fichier);
    }
    await expect(this.recu).toHaveText(`Fichier reçu : ${fichier.name}`);
  }

  async valider() {
    await this.suivant.click();
  }
}
