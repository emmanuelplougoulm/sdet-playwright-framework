# Expérience 09 · Une suite visuelle par système : ce qu'apportent les runners macOS et Windows, et à quel prix

> Les hypothèses ont été écrites avant la mesure sur les runners GitHub, avec le protocole. Seul un essai local (Mac et image Docker, voir plus bas) a tourné avant, pour vérifier que les scripts marchent.

**D'où vient la question :** l'expérience 06 a montré qu'une suite visuelle lancée sur une autre machine que celle de ses références échoue sans bug (20 captures sur 21), et que la même image Docker pour tout le monde règle le problème. En commentaire, on m'a objecté qu'en restant sous Linux, on ferme les yeux sur ce que voient les utilisateurs Mac et Windows, et que GitHub propose des runners Ubuntu, macOS et Windows justement pour ça.

**Question :** si chaque système a ses propres références et tourne sur son propre runner, la suite est-elle stable ? Rattrape-t-elle les mêmes défauts ? Voit-elle des écarts réels entre systèmes, que l'image Docker seule ne voit pas ? Et combien coûte-t-elle de plus ?

## Le terrain

Une page statique (`page/index.html`) : deux cartes produit identiques, reprises du site de démo des expériences 04 à 06 (nom, description, prix, quantité, bouton « Add to cart », 250 px de large comme les cartes de l'accueil).

- **Carte « police web »** : la police Inter, chargée depuis un fichier (`page/inter-400.woff2`). Le même fichier sur toutes les machines.
- **Carte « police système »** : la pile de polices système de Bootstrap 5. Chaque système prend la sienne.

Une page statique plutôt que le site de démo : le site tourne dans Docker (`compose.yml` de l'expérience 04), et les runners macOS et Windows ne font pas tourner les conteneurs Linux.

**Captures :** chaque carte seule, puis la page entière (1280 × 800). Comparaison stricte, comme la stratégie A de l'expérience 06 : un seul pixel différent suffit (`maxDiffPixels: 0`).

## Les machines

| | Machine | Où |
|---|---|---|
| ubuntu | runner `ubuntu-latest` | GitHub Actions |
| macos | runner `macos-latest` | GitHub Actions |
| windows | runner `windows-latest` | GitHub Actions |
| docker | image `mcr.microsoft.com/playwright:v1.64.1-noble` sur `ubuntu-latest` | GitHub Actions |
| mac-local | mon Mac | en local |
| docker-local | la même image Docker, sur mon Mac (Colima) | en local |

Chromium de Playwright 1.64.1 partout. Ce n'est pas Safari sur Mac, ni Edge sur Windows : c'est le même moteur, sur des systèmes différents.

## Les changements

Les défauts de l'expérience 06 qui ont un sens sur cette page, activés par un paramètre d'URL (`?defaut=`) :

| | Défaut | Ce que voit l'utilisateur |
|---|---|---|
| D2 | le prix passe en gris très clair (`#c8c8c8`) | un prix presque illisible |
| D3 | une police absente remplace les polices de la page : le navigateur retombe sur une police à empattements | toute la typographie change |
| D5 | une marge négative fait remonter le bouton sur le champ quantité | le bouton chevauche le champ |
| D6 | les espacements internes des cartes passent de 1rem à 0,75rem | un écart de maquette, à peine visible |

## La mesure

`mesure.mjs` tourne sur chaque machine, en deux phases (workflow `.github/workflows/exp09-runners-multi-os.yml`, lancé à la main).

**Phase « propre » :** chaque machine contre ses propres références.

1. Les références sont faites sur la machine.
2. **Stabilité :** 5 runs sur la page d'origine.
3. **Défauts :** chaque défaut, 2 runs. Une capture est en échec si elle échoue aux deux runs.
4. **Rendu réel :** pour chaque carte, la police réellement dessinée par le navigateur (par le protocole DevTools), la largeur du texte de chaque bloc, son nombre de lignes, et la hauteur de la carte. C'est ce que l'utilisateur voit, indépendamment des captures.

**Phase « croisée » :** les captures de chaque machine comparées aux références de chaque autre (2 runs par paire), avec la part de pixels différents.

**Le coût :**

1. Le nombre de jeux de références à maintenir.
2. La durée de chaque job, relevée dans l'API de GitHub.
3. Les minutes facturées pour un dépôt privé, d'après la grille de GitHub en vigueur le jour de la mesure (ce dépôt est public : ses runners standards sont gratuits).

Résultats bruts : `brut/` (un fichier par phase et par machine).

## Lancer

Sur GitHub : onglet Actions, workflow « Expérience 09 · runners multi-OS », bouton « Run workflow ». Les résultats sont dans les artefacts du run.

En local (depuis la racine du repo) :

```bash
node experiences/09-runners-multi-os/mesure.mjs propre mac-local
docker run --rm -v "$PWD":/w -w /w --ipc=host mcr.microsoft.com/playwright:v1.64.1-noble \
  node experiences/09-runners-multi-os/mesure.mjs propre docker-local
node experiences/09-runners-multi-os/mesure.mjs croise mac-local
```

## Essai local (13/12/2026), avant les runners

Lancé pour vérifier les scripts, il donne déjà deux points :

- **Mac et Docker, chacun contre ses propres références :** 0 échec sur 5 runs. Les 4 défauts sont rattrapés des deux côtés.
- **Mac contre les références Docker :** les 3 captures échouent (carte police système 3,1 %, carte police web 1,4 %, page 0,3 %), sans aucun défaut.
- **Rendu réel de la carte « police système » :** SF sur le Mac, WenQuanYi Zen Hei dans Docker (une police chinoise, comme dans l'expérience 06). La description fait 178 px de large sur le Mac et 168 px dans Docker, sur 2 lignes des deux côtés. La carte fait la même hauteur.

## Hypothèses, écrites avant la mesure sur les runners

1. **Chaque machine est stable contre ses propres références** : 0 échec sur 5 runs, sur les quatre machines.
2. **Chaque machine rattrape les 4 défauts contre ses propres références.** Les défauts viennent du CSS : ils changent l'écran quel que soit le système.
3. **Toutes les paires de machines différentes échouent en croisé**, y compris le runner Ubuntu contre l'image Docker : les deux sont sous Linux, mais n'ont pas les mêmes polices installées.
4. **L'image Docker donne les mêmes pixels sur GitHub et sur mon Mac** (docker contre docker-local : 0 échec). C'est ce qui permet à toute une équipe de partager des références.
5. **La carte « police web » diffère moins d'une machine à l'autre que la carte « police système »**, mais elle échoue quand même en croisé (même fichier de police, pas les mêmes pixels).
6. **Sur la carte « police système », chaque système dessine une police différente**, et les largeurs de texte changent. Sur cette page, aucune ligne de plus ni de débordement : la mise en page est la même partout. C'est le vrai enjeu de l'objection : l'écart que les runners voient est-il un écart que l'utilisateur remarque ?
7. **Le coût est surtout dans la maintenance** : quatre jeux de références au lieu d'un, et chaque changement voulu de l'interface demande de régénérer les références sur chaque système, donc sur chaque runner (on ne peut pas faire les références macOS depuis Linux). Le job macOS est le plus long.
