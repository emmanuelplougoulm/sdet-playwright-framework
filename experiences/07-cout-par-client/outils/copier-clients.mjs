// Écrit la stratégie « copie » de l'expérience 07 : un dossier de pages et une spec par client.
// Usage (depuis la racine du repo) : node experiences/07-cout-par-client/outils/copier-clients.mjs
//
// Ce script remplace le geste réel « copier le dossier du client précédent, puis adapter ce qui change ».
// Le résultat est le même code que donnerait ce geste fait sans erreur : chaque copie est fidèle,
// seules les différences du client sont adaptées. Les fichiers écrits sont versionnés et lisibles tels quels.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const sortie = path.resolve(here, '../strategies/copie');

// Les mêmes clients que l'application (app/index.html) et que la stratégie « composants ».
export const CLIENTS = [
  { id: 'marque-a', nom: 'Marque A', etapes: ['identite', 'justificatif', 'signature'] },
  { id: 'marque-b', nom: 'Marque B', etapes: ['identite', 'justificatif', 'signature'], telephone: true },
  { id: 'marque-c', nom: 'Marque C', etapes: ['identite', 'signature'], suivant: 'Suivant' },
  { id: 'marque-d', nom: 'Marque D', etapes: ['identite', 'justificatif', 'signature'] },
  { id: 'marque-e', nom: 'Marque E', etapes: ['identite', 'justificatif', 'signature'], suivant: 'Valider', telephone: true },
  { id: 'marque-f', nom: 'Marque F', etapes: ['justificatif', 'identite', 'signature'] },
  { id: 'marque-g', nom: 'Marque G', etapes: ['identite', 'justificatif', 'signature'], depot: 'zone' },
  { id: 'marque-h', nom: 'Marque H', etapes: ['identite', 'justificatif', 'signature'], signature: 'nom' },
  { id: 'marque-i', nom: 'Marque I', etapes: ['identite', 'signature'], suivant: 'Suivant', telephone: true },
  { id: 'marque-j', nom: 'Marque J', etapes: ['identite', 'justificatif', 'signature'], depot: 'zone', signature: 'nom' },
];

const identite = (c) => `import type { Locator, Page } from '@playwright/test';
import type { Personne } from '../../../commun/donnees';

// ${c.nom} : écran « Vos informations ».
export class IdentitePage {
  readonly prenom: Locator;
  readonly nom: Locator;
  readonly email: Locator;
${c.telephone ? '  readonly telephone: Locator;\n' : ''}  readonly suivant: Locator;
  readonly erreur: Locator;

  constructor(page: Page) {
    this.prenom = page.getByLabel('Prénom');
    this.nom = page.getByLabel('Nom', { exact: true });
    this.email = page.getByLabel('E-mail');
${c.telephone ? "    this.telephone = page.getByLabel('Téléphone');\n" : ''}    this.suivant = page.getByRole('button', { name: '${c.suivant ?? 'Continuer'}', exact: true });
    this.erreur = page.getByRole('alert');
  }

  async remplir(p: Personne) {
    await this.prenom.fill(p.prenom);
    await this.nom.fill(p.nom);
    await this.email.fill(p.email);
${c.telephone ? '    await this.telephone.fill(p.telephone);\n' : ''}  }

  async valider() {
    await this.suivant.click();
  }
}
`;

const justificatifChamp = (c) => `import { expect, type Locator, type Page } from '@playwright/test';

type Fichier = { name: string; mimeType: string; buffer: Buffer };

// ${c.nom} : écran « Votre justificatif », avec un champ fichier.
export class JustificatifPage {
  readonly champ: Locator;
  readonly recu: Locator;
  readonly suivant: Locator;

  constructor(page: Page) {
    this.champ = page.getByLabel('Justificatif');
    this.recu = page.getByRole('status');
    this.suivant = page.getByRole('button', { name: '${c.suivant ?? 'Continuer'}', exact: true });
  }

  async deposer(fichier: Fichier) {
    await this.champ.setInputFiles(fichier);
    await expect(this.recu).toHaveText(\`Fichier reçu : \${fichier.name}\`);
  }

  async valider() {
    await this.suivant.click();
  }
}
`;

export const justificatifZone = (c) => `import { expect, type Locator, type Page } from '@playwright/test';

type Fichier = { name: string; mimeType: string; buffer: Buffer };

// ${c.nom} : écran « Votre justificatif », avec une zone de dépôt et un bouton.
export class JustificatifPage {
  readonly choisir: Locator;
  readonly recu: Locator;
  readonly suivant: Locator;

  constructor(private page: Page) {
    this.choisir = page.getByRole('button', { name: 'Choisir un fichier' });
    this.recu = page.getByRole('status');
    this.suivant = page.getByRole('button', { name: '${c.suivant ?? 'Continuer'}', exact: true });
  }

  async deposer(fichier: Fichier) {
    const selecteur = this.page.waitForEvent('filechooser');
    await this.choisir.click();
    await (await selecteur).setFiles(fichier);
    await expect(this.recu).toHaveText(\`Fichier reçu : \${fichier.name}\`);
  }

  async valider() {
    await this.suivant.click();
  }
}
`;

const signature = (c) => `import type { Locator, Page } from '@playwright/test';
import type { Personne } from '../../../commun/donnees';

// ${c.nom} : écran « Signature »${c.signature === 'nom' ? ', avec le nom à retaper' : ''}.
export class SignaturePage {
  readonly accord: Locator;
${c.signature === 'nom' ? '  readonly nomSignature: Locator;\n' : ''}  readonly signer: Locator;
  readonly confirmation: Locator;

  constructor(page: Page) {
    this.accord = page.getByLabel('J’accepte les conditions');
${c.signature === 'nom' ? "    this.nomSignature = page.getByLabel('Saisissez votre nom pour signer');\n" : ''}    this.signer = page.getByRole('button', { name: 'Signer', exact: true });
    this.confirmation = page.getByRole('heading', { name: 'Dossier envoyé' });
  }

  async signerPour(p: Personne) {
    await this.accord.check();
${c.signature === 'nom' ? '    await this.nomSignature.fill(p.nom);\n' : ''}    await this.signer.click();
  }
}
`;

const ETAPES = {
  identite: `    const identite = new IdentitePage(page);
    await identite.remplir(PERSONNE);
    await identite.valider();`,
  justificatif: `    const justificatif = new JustificatifPage(page);
    await justificatif.deposer(JUSTIFICATIF);
    await justificatif.valider();`,
  signature: `    const signature = new SignaturePage(page);
    await signature.signerPour(PERSONNE);`,
};

const spec = (c) => {
  const avantIdentite = c.etapes.slice(0, c.etapes.indexOf('identite'));
  const aJustificatif = c.etapes.includes('justificatif');
  return `import { test, expect } from '@playwright/test';
import { ${aJustificatif ? 'JUSTIFICATIF, ' : ''}PERSONNE } from '../../../commun/donnees';
import { IdentitePage } from './IdentitePage';
${aJustificatif ? "import { JustificatifPage } from './JustificatifPage';\n" : ''}import { SignaturePage } from './SignaturePage';

test.describe('${c.nom}', () => {
  test('le parcours complet aboutit', async ({ page }) => {
    await page.goto('/?client=${c.id}');
${c.etapes.map((e) => ETAPES[e]).join('\n')}
    await expect(signature.confirmation).toBeVisible();
  });

  test('l’identité incomplète est refusée', async ({ page }) => {
    await page.goto('/?client=${c.id}');
${avantIdentite.map((e) => ETAPES[e]).join('\n')}${avantIdentite.length ? '\n' : ''}    const identite = new IdentitePage(page);
    await identite.valider();
    await expect(identite.erreur).toHaveText('Champ obligatoire : Prénom');
  });
});
`;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.rmSync(sortie, { recursive: true, force: true });
  for (const c of CLIENTS) {
    const dossier = path.join(sortie, c.id);
    fs.mkdirSync(dossier, { recursive: true });
    fs.writeFileSync(path.join(dossier, 'IdentitePage.ts'), identite(c));
    if (c.etapes.includes('justificatif')) fs.writeFileSync(path.join(dossier, 'JustificatifPage.ts'), c.depot === 'zone' ? justificatifZone(c) : justificatifChamp(c));
    fs.writeFileSync(path.join(dossier, 'SignaturePage.ts'), signature(c));
    fs.writeFileSync(path.join(dossier, 'parcours.spec.ts'), spec(c));
  }
  console.log(`${CLIENTS.length} clients écrits dans ${path.relative(process.cwd(), sortie)}`);
}
