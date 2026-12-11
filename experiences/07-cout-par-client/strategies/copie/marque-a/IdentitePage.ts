import type { Locator, Page } from '@playwright/test';
import type { Personne } from '../../../commun/donnees';

// Marque A : écran « Vos informations ».
export class IdentitePage {
  readonly prenom: Locator;
  readonly nom: Locator;
  readonly email: Locator;
  readonly suivant: Locator;
  readonly erreur: Locator;

  constructor(page: Page) {
    this.prenom = page.getByLabel('Prénom');
    this.nom = page.getByLabel('Nom', { exact: true });
    this.email = page.getByLabel('E-mail');
    this.suivant = page.getByRole('button', { name: 'Continuer', exact: true });
    this.erreur = page.getByRole('alert');
  }

  async remplir(p: Personne) {
    await this.prenom.fill(p.prenom);
    await this.nom.fill(p.nom);
    await this.email.fill(p.email);
  }

  async valider() {
    await this.suivant.click();
  }
}
