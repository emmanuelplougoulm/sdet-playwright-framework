import type { Locator, Page } from '@playwright/test';
import type { Personne } from '../../../commun/donnees';
import type { Client } from '../client';

// Écran « Vos informations », pour tous les clients.
export class Identite {
  readonly prenom: Locator;
  readonly nom: Locator;
  readonly email: Locator;
  readonly telephone: Locator;
  readonly suivant: Locator;
  readonly erreur: Locator;

  constructor(page: Page, private client: Client) {
    this.prenom = page.getByLabel('Prénom');
    this.nom = page.getByLabel('Nom', { exact: true });
    this.email = page.getByLabel('E-mail');
    this.telephone = page.getByLabel('Téléphone');
    this.suivant = page.getByRole('button', { name: client.suivant ?? 'Continuer', exact: true });
    this.erreur = page.getByRole('alert');
  }

  async remplir(p: Personne) {
    await this.prenom.fill(p.prenom);
    await this.nom.fill(p.nom);
    await this.email.fill(p.email);
    if (this.client.telephone) await this.telephone.fill(p.telephone);
  }

  async valider() {
    await this.suivant.click();
  }
}
