# Expérience 07 · Un dossier de pages par client, ou des composants et une config ?

**Question :** quand une application sert plusieurs clients en marque blanche, que coûte un client de plus, et que coûte un changement quand les clients s'accumulent ?

## Le terrain

Une petite application d'inscription fictive (`app/`), servie en local : trois étapes (identité, justificatif, signature), et dix clients qui la configurent chacun à leur façon.

| Client | Étapes | Variations |
|---|---|---|
| Marque A, D | identité, justificatif, signature | aucune |
| Marque B | identité, justificatif, signature | un champ téléphone |
| Marque C | identité, signature | bouton « Suivant » |
| Marque E | identité, justificatif, signature | bouton « Valider », téléphone |
| Marque F | justificatif, identité, signature | ordre des étapes |
| Marque G | identité, justificatif, signature | justificatif par une zone de dépôt |
| Marque H | identité, justificatif, signature | signature en retapant son nom |
| Marque I | identité, signature | bouton « Suivant », téléphone |
| Marque J | identité, justificatif, signature | zone de dépôt, signature par le nom |

Pour chaque client, la même suite de 2 tests : le parcours complet aboutit, et l'identité incomplète est refusée. 20 tests en tout.

## Les stratégies

| | Stratégie | Organisation |
|---|---|---|
| A | **Copie** | un dossier par client (`strategies/copie/marque-*/`) : `IdentitePage`, `JustificatifPage` (si l'étape existe), `SignaturePage` et une spec. Un nouveau client = copier le dossier du client le plus proche, puis adapter ce qui change. |
| B | **Composants** | trois composants partagés (`strategies/composants/composants/`), un parcours qui joue les étapes dans l'ordre de la config (`parcours.ts`), une spec unique qui boucle sur la liste des clients, et un fichier de config par client (`clients/marque-*.ts`). Un nouveau client = son fichier de config et une ligne dans la liste. |

Les deux suites utilisent les mêmes locators (rôles et libellés, `exact: true` sur les boutons) et les mêmes données (`commun/donnees.ts`). Seule l'organisation change.

Les dossiers de la copie sont écrits par `outils/copier-clients.mjs`, qui reproduit le geste « copier puis adapter » sans erreur : chaque copie est fidèle à celle dont elle part. Le code écrit est versionné et se lit tel quel.

## Lancer

```bash
node experiences/07-cout-par-client/measure.mjs 5
```

Le script travaille dans un dépôt Git temporaire où les clients arrivent un par un. Résultats bruts : `resultats.json`.

## Le protocole

1. **L'arrivée de chaque client** : fichiers et lignes ajoutés au code de test, d'après le diff de Git (lignes vides exclues). Pour la copie, on compte aussi les lignes à adapter : celles du nouveau client absentes du client déjà présent le plus proche.
2. **Trois changements**, mesurés dans le code de test à chaque taille, de 1 à 10 clients :
   - **un libellé commun** : le bouton « Signer » devient « Signer le dossier » pour tous ;
   - **un champ commun** : une « Date de naissance » obligatoire s'ajoute à l'identité pour tous ;
   - **une variation propre à un client** : Marque D passe à la zone de dépôt, les autres ne bougent pas.

   Pour chacun, on compte les fichiers et lignes modifiés, et les tests que `playwright test --only-changed` relance.
3. **À 10 clients**, chaque changement est appliqué à l'application : d'abord sans toucher aux tests (combien cassent), puis avec la mise à jour des tests (les deux suites doivent repasser à 20 sur 20).
4. **La durée** de chaque suite à 10 clients, en médiane de 5 runs avec 2 workers.

## Résultats (11/12/2026, Playwright 1.64.1)

### 1. Ce que coûte un client de plus

| Client | Copie : lignes ajoutées | dont à adapter après copie | Composants : lignes ajoutées |
|---|---|---|---|
| 1 · Marque A | 87 | – | **147** |
| 2 · Marque B | 90 | 9 | 9 |
| 3 · Marque C | 63 | 7 | 9 |
| 4 · Marque D | 87 | 6 | 8 |
| 5 · Marque E | 90 | 8 | 10 |
| 6 · Marque F | 90 | 12 | 8 |
| 7 · Marque G | 89 | 12 | 9 |
| 8 · Marque H | 90 | 9 | 9 |
| 9 · Marque I | 66 | 7 | 10 |
| 10 · Marque J | 92 | 9 | 10 |
| **Total à 10 clients** | **844 lignes, 38 fichiers** | | **229 lignes, 17 fichiers** |

- **Le premier client coûte plus cher avec des composants** : 147 lignes au lieu de 87, parce qu'il paie les composants et le parcours.
- **Dès le deuxième, la tendance s'inverse** : 177 lignes au total pour la copie, 156 pour les composants. Chaque client suivant ajoute 63 à 92 lignes d'un côté, 8 à 10 de l'autre.
- **Ce qu'on tape à la main est à peu près pareil** : 6 à 12 lignes à adapter après une copie, 8 à 10 lignes de config. La différence n'est pas dans l'effort d'écriture, elle est dans ce qui reste derrière : 63 à 92 lignes de plus à maintenir à chaque client, contre une dizaine.

### 2. Ce que coûte un changement, selon le nombre de clients

| Changement | Clients | Copie : fichiers · lignes modifiées | Composants : fichiers · lignes modifiées |
|---|---|---|---|
| Libellé commun | 1 | 1 · 1 | 1 · 1 |
| | 10 | **10 · 10** | 1 · 1 |
| Champ commun | 1 | 1 · 3 | 1 · 3 |
| | 10 | **10 · 30** | 1 · 3 |
| Variation d'un client | 4 à 10 | 1 · 7 ajoutées, 5 retirées | 1 · 1 |

Les valeurs intermédiaires sont dans `resultats.json` : pour un changement commun, la copie touche exactement un fichier par client, à chaque taille. Le coût est proportionnel au nombre de clients d'un côté, constant de l'autre.

### 3. Les tests relancés (`--only-changed`)

| Changement, à 10 clients | Copie | Composants |
|---|---|---|
| Libellé commun | 20 / 20 | 20 / 20 |
| Champ commun | 20 / 20 | 20 / 20 |
| Variation d'un client | **2 / 20** | 20 / 20 |

C'est le seul point où la copie gagne. Un changement propre à un client ne relance que ses 2 tests. Avec les composants, la config de Marque D est importée par la liste des clients, que la spec unique importe : Playwright relance les 20 tests.

### 4. Les changements appliqués à l'application, à 10 clients

| Changement | Tests cassés sans mise à jour (copie · composants) | Après mise à jour |
|---|---|---|
| Libellé commun | 10 · 10 | 20 / 20 des deux côtés |
| Champ commun | 10 · 10 | 20 / 20 des deux côtés |
| Variation d'un client | 1 · 1 | 20 / 20 des deux côtés |

Les deux suites voient exactement les mêmes changements : les 10 parcours complets cassent quand le bouton ou le formulaire change, et seul le parcours de Marque D casse quand son dépôt change. Ce qui diffère, c'est le prix de la réparation.

### 5. La durée (2 workers, médiane de 5 runs)

| Copie | Composants |
|---|---|
| 2,6 s | 2,7 s |

Les runs se chevauchent (2,6 à 2,7 s pour la copie, 2,6 à 3,7 s pour les composants) : l'organisation ne change pas la durée de manière mesurable. Les deux suites font le même travail dans le navigateur.

## Ce qu'on peut en dire

- **La copie est un coût différé** : ajouter un client par copie ne demande pas plus d'effort qu'écrire une config, 6 à 12 lignes à adapter contre 8 à 10. Mais chaque copie laisse 63 à 92 lignes de plus à maintenir, et c'est là que le prix tombe.
- **Le prix tombe au premier changement commun** : un libellé, un champ, une attente à corriger. Avec la copie, il faut toucher un fichier par client : 10 ici, 45 ou 100 ailleurs. Avec les composants, c'est un fichier, quel que soit le nombre de clients.
- **Les composants ont un coût d'entrée** : le premier client coûte 69 % de lignes en plus. Ce coût est remboursé dès le deuxième client.
- **La copie isole mieux les changements d'un seul client** : 2 tests relancés au lieu de 20. Avec des composants, une config de client modifiée relance toute la suite, sauf à découper la spec par client.
- **Ce qu'en tirer pour une suite** : dès qu'un deuxième client arrive, extraire les écrans communs en composants, et réserver aux clients ce qui les distingue vraiment (étapes, libellés, variantes). La variante elle-même (zone de dépôt, signature par le nom) vit dans le composant, une fois.

## Limites

- **Les copies sont parfaites** : le script copie sans erreur et sans dérive. Dans un vrai dépôt, les copies divergent avec le temps (une correction faite chez un client et pas chez les autres) : un changement commun n'y est plus un simple rechercher-remplacer, et la copie coûte plus cher que mesuré ici.
- **Une application fictive et petite** : 3 écrans, 2 tests par client. Les proportions dépendent du nombre d'écrans et de tests. Le caractère proportionnel du coût de la copie, lui, ne dépend pas de la taille.
- **Les variations sont choisies à la main**, comme des différences plausibles entre clients. Un client qui ne ressemble à aucun autre demanderait plus de code dans les deux stratégies.
- **Le nombre de lignes n'est pas le temps passé** : relire 10 fichiers pour vérifier qu'une modification est partout n'est pas compté, pas plus que comprendre le parcours piloté par la config la première fois.
