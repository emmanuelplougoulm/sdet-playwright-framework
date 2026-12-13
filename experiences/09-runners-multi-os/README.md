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

## Résultats (13/12/2026, Playwright 1.64.1, [run GitHub 49115598112](https://github.com/emmanuelplougoulm/sdet-playwright-framework/actions/runs/49115598112))

### 1. Chaque machine contre ses propres références

| | ubuntu | macos | windows | docker |
|---|---|---|---|---|
| Stabilité : échecs sur 5 runs × 3 captures | 0 | 0 | 0 | 0 |
| D2 prix illisible | 3/3 | 3/3 | 3/3 | 3/3 |
| D3 police de secours | 3/3 | 3/3 | 3/3 | 3/3 |
| D5 bouton recouvert | 3/3 | 3/3 | 3/3 | 3/3 |
| D6 écart d'espacement | 3/3 | 3/3 | 3/3 | 3/3 |
| Durée d'un run de la suite (médiane de 5) | 0,96 s | 1,43 s | 1,43 s | 1,02 s |

Chaque machine, avec ses propres références, est stable et rattrape les 4 défauts, aux deux runs.

### 2. Chaque machine contre les références des autres (part de pixels différents, carte système / carte web / page)

| Captures de ↓ contre références de → | ubuntu | macos | windows | docker |
|---|---|---|---|---|
| **ubuntu** | – | 3,87 % / 1,37 % / 0,40 % | 4,15 % / 1,42 % / 0,42 % | 3,82 % / **identique** / 0,29 % |
| **macos** | 3,87 % / 1,37 % / 0,40 % | – | 2,77 % / 0,16 % / 0,22 % | 3,10 % / 1,37 % / 0,34 % |
| **windows** | 4,15 % / 1,42 % / 0,42 % | 2,77 % / 0,16 % / 0,22 % | – | 3,09 % / 1,42 % / 0,34 % |
| **docker** | 3,82 % / **identique** / 0,29 % | 3,10 % / 1,37 % / 0,34 % | 3,09 % / 1,42 % / 0,34 % | – |

Et contre les machines locales :

- **docker (GitHub) contre docker-local (mon Mac) : les 3 captures identiques.**
- **macos (GitHub) contre mac-local (mon Mac) : les 3 captures identiques**, avec macOS 25 sur le runner et macOS 27 sur le Mac.

Les écarts entre machines sont du même ordre que les défauts : la police de secours (D3) touche 2,9 à 4,2 % de la carte système selon la machine, le changement de machine 2,8 à 4,2 %.

### 3. Ce que l'utilisateur voit vraiment (carte « police système »)

| | Police dessinée | Largeur du nom | Largeur de la description | Lignes de la description | Hauteur de la carte |
|---|---|---|---|---|---|
| ubuntu | DejaVu Sans | 188 px | 194 px | 2 | 309 px |
| macos | SF (`.SF NS`) | 164 px | 178 px | 2 | 309 px |
| windows | Segoe UI | 166 px | 170 px | 2 | 309 px |
| docker | WenQuanYi Zen Hei | 164 px | 168 px | 2 | 309 px |

Sur la carte « police web », Inter partout, avec les mêmes largeurs au pixel près (arrondies sous Linux). Aucun texte ne déborde, sur aucune machine.

### 4. Le coût

| | Linux | macOS | Windows |
|---|---|---|---|
| Durée du job « propre » (installation comprise) | 56 s (73 s dans Docker) | 76 s | 95 s |
| Minutes facturées par job (arrondi à la minute supérieure) | 1 (2 dans Docker) | 2 | 2 |
| Prix par minute, dépôt privé, runner standard | 0,006 $ | 0,062 $ | 0,010 $ |

Grille relevée le 13/12/2026 sur docs.github.com (« Actions runner pricing ») ; ce dépôt est public, le run n'a rien coûté. Une minute de macOS coûte un peu plus de 10 fois une minute de Linux.

**Ce qu'aurait coûté ce run sur un dépôt privé** (8 jobs, chacun arrondi à la minute supérieure) : 7 minutes Linux (dont les deux jobs Docker), 3 minutes macOS, 4 minutes Windows, soit 7 × 0,006 + 3 × 0,062 + 4 × 0,010 = **0,27 $**. Pour comparer deux façons de faire à périmètre égal (un job « propre », sans les comparaisons croisées) : les trois systèmes, 1 minute Linux + 2 minutes macOS + 2 minutes Windows, soit **0,15 $** ; la seule image Docker, 2 minutes Linux, soit **0,012 $**.

Jeux de références à maintenir : 1 pour une image Docker partagée, 3 pour une suite par système (4 avec l'image Docker en plus).

## Hypothèses, écrites avant la mesure sur les runners

1. **Chaque machine est stable contre ses propres références** : 0 échec sur 5 runs, sur les quatre machines.
2. **Chaque machine rattrape les 4 défauts contre ses propres références.** Les défauts viennent du CSS : ils changent l'écran quel que soit le système.
3. **Toutes les paires de machines différentes échouent en croisé**, y compris le runner Ubuntu contre l'image Docker : les deux sont sous Linux, mais n'ont pas les mêmes polices installées.
4. **L'image Docker donne les mêmes pixels sur GitHub et sur mon Mac** (docker contre docker-local : 0 échec). C'est ce qui permet à toute une équipe de partager des références.
5. **La carte « police web » diffère moins d'une machine à l'autre que la carte « police système »**, mais elle échoue quand même en croisé (même fichier de police, pas les mêmes pixels).
6. **Sur la carte « police système », chaque système dessine une police différente**, et les largeurs de texte changent. Sur cette page, aucune ligne de plus ni de débordement : la mise en page est la même partout. C'est le vrai enjeu de l'objection : l'écart que les runners voient est-il un écart que l'utilisateur remarque ?
7. **Le coût est surtout dans la maintenance** : quatre jeux de références au lieu d'un, et chaque changement voulu de l'interface demande de régénérer les références sur chaque système, donc sur chaque runner (on ne peut pas faire les références macOS depuis Linux). Le job macOS est le plus long.

## Ce que la mesure dit des hypothèses

1. **Confirmée.** 0 échec sur 5 runs, sur les quatre machines.
2. **Confirmée.** Les 4 défauts sont rattrapés partout, contre les références de la machine.
3. **À moitié.** Toutes les paires échouent en croisé, mais le runner Ubuntu et l'image Docker dessinent la carte « police web » au pixel près : seule la police système les sépare.
4. **Confirmée, et au-delà.** L'image Docker donne les mêmes pixels sur GitHub et sur mon Mac. Le runner macOS de GitHub donne aussi les mêmes pixels que mon Mac.
5. **Confirmée.** La carte « police web » diffère de 0 à 1,4 %, la carte « police système » de 2,8 à 4,2 %. Mac et Windows sont presque d'accord sur la police web (0,16 %), Linux est à part.
6. **Confirmée.** Quatre polices différentes, des largeurs de texte de 168 à 194 px (16 % d'écart), mais la même mise en page partout : même nombre de lignes, même hauteur de carte, aucun débordement. Et l'image Docker dessine la carte avec une police chinoise, que ne verra aucun utilisateur.
7. **À moitié.** 3 ou 4 jeux de références au lieu d'un, et le job macOS coûte environ 10 fois plus à la minute que Linux. Mais le job le plus long est celui de Windows (95 s), pas celui de macOS (76 s).

## Ce qu'on peut en dire

- **Une suite par système fonctionne.** Chaque runner, avec ses propres références, est aussi stable et rattrape les mêmes défauts que l'image Docker. Ce n'est pas plus fragile, c'est plus cher : trois jeux de références à régénérer à chaque changement voulu, sur trois runners.
- **Les runners voient bien des écarts réels entre systèmes.** Sur cette page, ces écarts changent les pixels (jusqu'à 16 % de largeur de texte), pas la mise en page. Une page plus serrée (un bouton de largeur fixe, un titre sur une ligne) pourrait déborder sur un système et pas sur les autres : c'est ce cas que les runners rattraperaient, et que l'image Docker ne verrait pas.
- **L'image Docker ne ressemble à aucun utilisateur.** Elle rend la police système avec une police chinoise. Elle sert à détecter les changements du code, pas à montrer ce que voit un client.
- **Les deux réponses ne s'excluent pas.** L'image Docker pour chaque commit (une seule référence, le run le moins cher), et les runners macOS et Windows pour une question différente, moins souvent : la page tient-elle sur chaque système ?
