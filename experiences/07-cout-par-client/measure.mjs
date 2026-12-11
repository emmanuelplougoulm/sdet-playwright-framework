// Expérience 07 : que coûte un client de plus, et que coûte un changement quand les clients s'accumulent ?
// Usage (depuis la racine du repo) : node experiences/07-cout-par-client/measure.mjs [runs]
//
// Deux organisations de la même suite (2 tests par client, 10 clients) :
//   copie       : un dossier de pages et une spec par client, copiés du précédent puis adaptés ;
//   composants  : trois composants partagés, un parcours piloté par la config, un fichier de config par client.
//
// Mesures, dans un dépôt Git temporaire où les clients arrivent un par un :
//   1. ce que coûte l'arrivée de chaque client (fichiers et lignes ajoutés, git diff --numstat) ;
//   2. pour la copie, les lignes à adapter après avoir copié le client le plus proche ;
//   3. à chaque taille (1 à 10 clients), ce que coûtent trois changements dans le code de test :
//      un libellé commun, un nouveau champ obligatoire commun, une variation propre à un client ;
//      plus les tests relancés par --only-changed ;
//   4. à 10 clients : chaque changement appliqué à l'application, sans puis avec la mise à jour des tests ;
//   5. la durée de chaque suite à 10 clients (médiane de N runs).
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { CLIENTS, justificatifZone } from './outils/copier-clients.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const runs = Number(process.argv[2] ?? 3);
const tmp = path.join(here, '.mesure');
const STRATEGIES = ['copie', 'composants'];

const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const sh = (cmd, cwd = tmp, env = {}) =>
  execSync(cmd, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...env }, maxBuffer: 64 * 1024 * 1024 });
const git = (args) => sh(`git -c user.name=mesure -c user.email=mesure@localhost ${args}`);
const mediane = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const lignes = (f) => fs.readFileSync(f, 'utf8').split('\n').filter((l) => l.trim() !== '').length;
const fichiersTs = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.ts')).map((f) => path.join(dir, f)) : []);

// Lignes ajoutées et retirées d'après le diff de git, sans compter les lignes vides.
function compter(diff) {
  const l = diff.split('\n');
  // Un fichier apparaît en « --- a/chemin » et « +++ b/chemin » : on retire le préfixe pour ne le compter qu'une fois.
  const chemins = l.filter((x) => (x.startsWith('+++ ') || x.startsWith('--- ')) && !x.endsWith('/dev/null')).map((x) => x.slice(4).replace(/^[ab]\//, ''));
  const fichiers = new Set(chemins);
  const plein = (x) => x.slice(1).trim() !== '';
  return {
    fichiers: fichiers.size,
    ajoutees: l.filter((x) => x.startsWith('+') && !x.startsWith('+++ ') && plein(x)).length,
    retirees: l.filter((x) => x.startsWith('-') && !x.startsWith('--- ') && plein(x)).length,
  };
}
const numstat = (args) => compter(sh(`git diff --no-color --unified=0 ${args}`));

// Lignes à adapter après une copie : lignes du nouveau client absentes du client copié
// (git diff --no-index sort en 1 quand les dossiers diffèrent).
function diffDossiers(a, b) {
  let out = '';
  try { out = sh(`git diff --no-color --no-index --unified=0 "${a}" "${b}"`); } catch (e) { out = e.stdout ?? ''; }
  return compter(out).ajoutees;
}

function lister(projet) {
  let out = '';
  try { out = sh(`npx playwright test -c "${path.join(tmp, 'playwright.config.ts')}" --project=${projet} --list --only-changed`, root); } catch (e) { out = (e.stdout ?? '') + (e.stderr ?? ''); }
  const m = out.match(/Total: (\d+) tests? in (\d+) files?/);
  return m ? Number(m[1]) : 0;
}

function lancer(projet) {
  let out = '';
  try {
    out = sh(`npx playwright test -c "${path.join(tmp, 'playwright.config.ts')}" --project=${projet} --reporter=json`, root, { PORT: '4317' });
  } catch (e) { out = e.stdout ?? ''; }
  const r = JSON.parse(out);
  return { passes: r.stats.expected, echecs: r.stats.unexpected + r.stats.flaky, dureeMs: Math.round(r.stats.duration) };
}

// --- Les changements -------------------------------------------------------------------------------------
// Chaque changement : des remplacements exacts dans l'application, et dans le code de test de chaque stratégie.
const CHANGEMENTS = [
  {
    id: 'libelle-commun',
    description: 'le bouton « Signer » devient « Signer le dossier », pour tous les clients',
    app: [["id=\"signer\">Signer</button>", "id=\"signer\">Signer le dossier</button>"]],
    tests: { tous: [["{ name: 'Signer', exact: true }", "{ name: 'Signer le dossier', exact: true }"]] },
  },
  {
    id: 'champ-commun',
    description: 'un champ obligatoire « Date de naissance » s’ajoute à l’identité, pour tous les clients',
    app: [["['email', 'E-mail', 'email']];", "['email', 'E-mail', 'email'], ['naissance', 'Date de naissance', 'date']];"]],
    tests: { tous: [
      ['  readonly email: Locator;\n', '  readonly email: Locator;\n  readonly naissance: Locator;\n'],
      ["    this.email = page.getByLabel('E-mail');\n", "    this.email = page.getByLabel('E-mail');\n    this.naissance = page.getByLabel('Date de naissance');\n"],
      ['    await this.email.fill(p.email);\n', '    await this.email.fill(p.email);\n    await this.naissance.fill(p.naissance);\n'],
    ] },
  },
  {
    id: 'variation-un-client',
    description: 'Marque D passe à la zone de dépôt pour son justificatif, les autres clients ne changent pas',
    depuis: 4, // n'a de sens qu'une fois Marque D arrivée
    app: [["'marque-d': { nom: 'Marque D', etapes: ['identite', 'justificatif', 'signature'] },", "'marque-d': { nom: 'Marque D', etapes: ['identite', 'justificatif', 'signature'], depot: 'zone' },"]],
    tests: {
      copie: { fichier: 'strategies/copie/marque-d/JustificatifPage.ts', contenu: justificatifZone({ nom: 'Marque D' }) },
      composants: [["  etapes: ['identite', 'justificatif', 'signature'],\n};", "  etapes: ['identite', 'justificatif', 'signature'],\n  depot: 'zone',\n};"]],
      fichierComposants: 'strategies/composants/clients/marque-d.ts',
    },
  },
];

function remplacer(fichier, de, vers) {
  const src = fs.readFileSync(fichier, 'utf8');
  if (!src.includes(de)) return false;
  fs.writeFileSync(fichier, src.split(de).join(vers));
  return true;
}

function appliquerApp(c) {
  for (const [de, vers] of c.app) if (!remplacer(path.join(tmp, 'app/index.html'), de, vers)) throw new Error(`${c.id} : texte introuvable dans l'application`);
}

function appliquerTests(c, strategie) {
  if (c.tests.tous) {
    let touches = 0;
    for (const f of fichiersTs(path.join(tmp, 'strategies', strategie))) for (const [de, vers] of c.tests.tous) if (remplacer(f, de, vers)) touches++;
    if (!touches) throw new Error(`${c.id} : rien à remplacer dans ${strategie}`);
  } else if (strategie === 'copie') {
    fs.writeFileSync(path.join(tmp, c.tests.copie.fichier), c.tests.copie.contenu);
  } else {
    for (const [de, vers] of c.tests.composants) if (!remplacer(path.join(tmp, c.tests.fichierComposants), de, vers)) throw new Error(`${c.id} : texte introuvable`);
  }
}

const annuler = () => { git('checkout -q -- .'); git('clean -qfd'); };

// --- Le dépôt temporaire ----------------------------------------------------------------------------------
fs.rmSync(tmp, { recursive: true, force: true });
fs.mkdirSync(tmp);
for (const entry of ['playwright.config.ts', 'app', 'commun']) fs.cpSync(path.join(here, entry), path.join(tmp, entry), { recursive: true });
git('init -q');
git('add -A');
git('commit -qm base');

const src = (p) => path.join(here, p);
const dst = (p) => path.join(tmp, p);
const variable = (id) => 'marque' + id.slice(-1).toUpperCase();
const index = (k) => `import type { Client } from '../client';
${CLIENTS.slice(0, k).map((c) => `import { ${variable(c.id)} } from './${c.id}';`).join('\n')}

// La liste des clients joués par la suite : ajouter un client, c'est une ligne ici et son fichier.
export const CLIENTS: Client[] = [
${CLIENTS.slice(0, k).map((c) => `  ${variable(c.id)},`).join('\n')}
];
`;

// Le fichier index.ts versionné doit être celui que ce script réécrit pour 10 clients.
if (fs.readFileSync(src('strategies/composants/clients/index.ts'), 'utf8') !== index(CLIENTS.length)) throw new Error('clients/index.ts ne correspond pas à la liste des clients');

const resultats = { date: new Date().toISOString(), playwright: sh('npx playwright --version', root).trim(), arrivees: [], changements: {}, aDixClients: {}, durees: {} };

try {
  for (let k = 1; k <= CLIENTS.length; k++) {
    const c = CLIENTS[k - 1];
    // Arrivée du client k.
    fs.cpSync(src(`strategies/copie/${c.id}`), dst(`strategies/copie/${c.id}`), { recursive: true });
    if (k === 1) {
      for (const p of ['client.ts', 'composants', 'parcours.ts', 'parcours.spec.ts']) fs.cpSync(src(`strategies/composants/${p}`), dst(`strategies/composants/${p}`), { recursive: true });
      fs.mkdirSync(dst('strategies/composants/clients'), { recursive: true });
    }
    fs.cpSync(src(`strategies/composants/clients/${c.id}.ts`), dst(`strategies/composants/clients/${c.id}.ts`));
    fs.writeFileSync(dst('strategies/composants/clients/index.ts'), index(k));
    git('add -A');
    const arrivee = { client: c.id, rang: k };
    for (const s of STRATEGIES) arrivee[s] = numstat(`--cached -- strategies/${s}`);
    // Pour la copie : les lignes à adapter après avoir copié le client déjà présent le plus proche.
    if (k > 1) arrivee.copie.aAdapter = Math.min(...CLIENTS.slice(0, k - 1).map((p) => diffDossiers(`strategies/copie/${p.id}`, `strategies/copie/${c.id}`)));
    git(`commit -qm "client ${c.id}"`);
    resultats.arrivees.push(arrivee);

    // Les trois changements, sur le code de test seulement, à cette taille.
    for (const ch of CHANGEMENTS) {
      if (ch.depuis && k < ch.depuis) continue;
      const mesure = (resultats.changements[ch.id] ??= { description: ch.description, parTaille: [] });
      const ligne = { clients: k };
      for (const s of STRATEGIES) {
        appliquerTests(ch, s);
        ligne[s] = { ...numstat(`-- strategies/${s}`), testsRelances: lister(s), testsAuTotal: 2 * k };
        annuler();
      }
      mesure.parTaille.push(ligne);
    }
    log(`client ${k}/${CLIENTS.length}`, JSON.stringify(arrivee));
  }

  // À 10 clients : taille du code, puis chaque changement appliqué à l'application.
  for (const s of STRATEGIES) {
    const f = fichiersTs(dst(`strategies/${s}`));
    resultats.aDixClients[s] = { fichiers: f.length, lignes: f.reduce((n, x) => n + lignes(x), 0) };
  }
  for (const s of STRATEGIES) {
    const r = lancer(s);
    if (r.echecs || r.passes !== 2 * CLIENTS.length) throw new Error(`la suite ${s} n'est pas verte au départ : ${JSON.stringify(r)}`);
  }
  for (const ch of CHANGEMENTS) {
    const m = resultats.changements[ch.id];
    appliquerApp(ch);
    m.applicationSeule = Object.fromEntries(STRATEGIES.map((s) => [s, lancer(s)]));
    for (const s of STRATEGIES) appliquerTests(ch, s);
    m.applicationEtTests = Object.fromEntries(STRATEGIES.map((s) => [s, lancer(s)]));
    annuler();
    log(ch.id, JSON.stringify({ seule: m.applicationSeule, tests: m.applicationEtTests }));
  }

  // Durée à 10 clients.
  for (const s of STRATEGIES) {
    const d = [];
    for (let i = 0; i < runs; i++) d.push(lancer(s).dureeMs);
    resultats.durees[s] = { runsMs: d, medianeMs: mediane(d) };
  }
  log('durées', JSON.stringify(resultats.durees));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

fs.writeFileSync(path.join(here, 'resultats.json'), JSON.stringify(resultats, null, 2) + '\n');
log('résultats écrits dans resultats.json');
