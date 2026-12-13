// Expérience 09 : une suite visuelle par système, comme le permettent les runners GitHub (Ubuntu, macOS, Windows).
// Ce script tourne sur chaque machine (voir .github/workflows/exp09-runners-multi-os.yml) ; il ne compare jamais
// deux machines entre elles dans la phase « propre », seulement dans la phase « croise ».
//
// Usage (depuis la racine du repo) :
//   node experiences/09-runners-multi-os/mesure.mjs propre <config>
//     références faites sur cette machine, stabilité (5 runs), 4 défauts (2 runs chacun), rendu réel.
//   node experiences/09-runners-multi-os/mesure.mjs croise <config>
//     les captures de cette machine comparées aux références de chaque autre machine présente dans references/.
// Sortie : experiences/09-runners-multi-os/brut/<phase>-<config>.json
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const rel = path.relative(root, here).split(path.sep).join('/');
const [, , phase, config] = process.argv;
if (!['propre', 'croise'].includes(phase) || !config) {
  console.error('usage : mesure.mjs propre|croise <config>');
  process.exit(2);
}
const RUNS_STABILITE = 5;
const DEFAUTS = ['D2', 'D3', 'D5', 'D6'];
const brut = path.join(here, 'brut');
fs.mkdirSync(brut, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'exp09-'));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

let n = 0;
// Lance la suite et renvoie ce que le reporter de mesure a relevé (statut et part de pixels par capture).
function suite({ refs = config, defaut = '', extra = [] } = {}) {
  const sortie = path.join(tmp, `run-${n++}.json`);
  const args = ['playwright', 'test', '-c', `${rel}/playwright.config.ts`, `--reporter=./${rel}/mesure-reporter.ts`, ...extra];
  const r = spawnSync('npx', args, {
    cwd: root, encoding: 'utf8', shell: process.platform === 'win32',
    env: { ...process.env, CONFIG: config, REFS: refs, DEFAUT: defaut, MESURE_SORTIE: sortie },
  });
  if (!fs.existsSync(sortie)) throw new Error(`pas de mesure : ${r.stderr || r.stdout}`);
  return JSON.parse(fs.readFileSync(sortie, 'utf8'));
}
const echecs = (run) => run.captures.filter((c) => c.statut !== 'passed').map((c) => c.titre);

const machine = { config, plateforme: process.platform, arch: process.arch, os: `${os.type()} ${os.release()}`, cpus: os.cpus().length, node: process.version };
const resultat = { date: new Date().toISOString(), phase, machine };

if (phase === 'propre') {
  log('références');
  fs.rmSync(path.join(here, 'references', config), { recursive: true, force: true });
  const ref = suite({ extra: ['captures', '--update-snapshots=all'] });
  resultat.references = { dureeMs: ref.dureeMs, fichiers: fs.readdirSync(path.join(here, 'references', config)) };

  log('stabilité');
  resultat.stabilite = [];
  for (let i = 0; i < RUNS_STABILITE; i++) {
    const run = suite({ extra: ['captures'] });
    resultat.stabilite.push({ dureeMs: run.dureeMs, echecs: echecs(run), captures: run.captures });
  }

  log('défauts');
  resultat.defauts = {};
  for (const d of DEFAUTS) {
    const runs = [suite({ defaut: d, extra: ['captures'] }), suite({ defaut: d, extra: ['captures'] })];
    resultat.defauts[d] = runs.map((run) => ({ echecs: echecs(run), captures: run.captures }));
  }

  log('rendu');
  const fichierRendu = path.join(tmp, 'rendu.json');
  spawnSync('npx', ['playwright', 'test', '-c', `${rel}/playwright.config.ts`, 'rendu'], {
    cwd: root, encoding: 'utf8', shell: process.platform === 'win32',
    env: { ...process.env, CONFIG: config, MESURE_RENDU: fichierRendu },
  });
  resultat.rendu = fs.existsSync(fichierRendu) ? JSON.parse(fs.readFileSync(fichierRendu, 'utf8')) : null;
} else {
  resultat.croise = {};
  for (const autre of fs.readdirSync(path.join(here, 'references'))) {
    if (autre === config) continue;
    log(`contre les références de ${autre}`);
    const runs = [suite({ refs: autre, extra: ['captures'] }), suite({ refs: autre, extra: ['captures'] })];
    resultat.croise[autre] = runs.map((run) => ({ echecs: echecs(run), captures: run.captures }));
  }
}

const fichier = path.join(brut, `${phase}-${config}.json`);
fs.writeFileSync(fichier, JSON.stringify(resultat, null, 2));
log('écrit', path.relative(root, fichier));
