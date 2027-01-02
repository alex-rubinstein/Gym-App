# Ma séance

Appli de musculation à installer sur téléphone. Site statique, sans compilation. Elle marche hors ligne et garde les données sur le téléphone. Seuls le scan des plats et la réception des pas demandent une connexion.

## Règles de conception

- Chaque information se saisit et se lit à un seul endroit : séance du jour dans Séance ; exercices et semaine dans Programme ; calories, protéines et pas dans Nutrition ; recettes, plats de la semaine et courses dans Cuisine ; charges, poids et historique dans Progrès.
- 3 séries de 8 à 12 reps (15 pour les abdos). Toutes les séries au maximum : un cran de plus la fois suivante. Pour la traction assistée, un cran d'aide en moins.
- « Peu de temps ? » lance 3 exercices d'un seul muscle, ou 30 min de cardio. Les séries comptent dans les progrès et les calories, mais la séance prévue n'est pas cochée (`k: "mini"` dans l'historique).
- Le poids visé et le rythme se changent dans Progrès, les autres objectifs dans les réglages. Le poids n'est jamais écrit dans le code.

## Fichiers

- `js/donnees.js` : exercices, séances, semaines, ingrédients, recettes
- `js/logique.js` : calculs, testés
- `js/dessins.js` : poulie, haltères, courbes
- `js/app.js` : écrans et actions
- `js/scan.js` : estimation d'un plat à partir d'une photo
- `js/aliments.js` : recherche dans la table des aliments
- `js/ciqual.json` : table des aliments, générée par `outils/ciqual.mjs`
- `js/sante.js` : pas envoyés par le raccourci iPhone
- `js/sdk/` : SDK officiel d'Anthropic, généré par `npm run sdk`, à ne pas modifier
- `sw.js` : fonctionnement hors ligne

## Scan des plats

- L'appli appelle directement l'API de Claude avec la clé de l'utilisateur, saisie dans l'appli. Il n'y a pas de serveur.
- Ne jamais mettre de clé dans ce dépôt : il est public. La clé est dans le stockage du navigateur (`ma-seance-cle`), à part des données et des sauvegardes.
- Ce stockage est partagé par toutes les pages de `alex-rubinstein.github.io`. N'y publie pas de code auquel tu ne fais pas confiance.
- La photo est réduite sur le téléphone, sans le lieu ni la date, puis envoyée. Elle n'est pas gardée par l'appli.
- Si le modèle refuse une photo à tort, un autre modèle prend le relais (`fallbacks`).

## Table des aliments

- Source : Ciqual 2025, Anses, version du 3 novembre 2025, https://doi.org/10.57745/RDMHWY, Licence Ouverte 2.0. L'export utilisé vient d'une copie publique. Calories, protéines, glucides et lipides y sont identiques à ceux d'une deuxième copie, sur les 3 484 aliments. 86 aliments sans valeurs suffisantes sont écartés.
- L'IA estime le poids de chaque aliment simple, la table donne les valeurs. Si aucun aliment ne correspond clairement, l'estimation de l'IA est gardée. Les plats composés et les étiquettes ne passent pas par la table.

## Cuisine d'avance

- Ma semaine : plats prévus et nombre de portions. La liste de courses additionne les ingrédients, puis arrondit aux paquets entiers (`ACHAT`, formats américains courants, estimés). Une coche tient tant que la quantité n'augmente pas.
- Propositions : protéines différentes, un seul plat au plus qui se congèle mal. « Proposer d'autres plats » garde les plats choisis à la main et les portions.
- Un plat cuisiné passe dans « Déjà cuisiné ». Ses portions s'ajoutent en un geste depuis Nutrition, celles du frigo avant celles du congélateur. Retirer le repas rend la portion.
- Conservation : 3 jours au frigo, le plus prudent des 3 à 4 jours donnés par l'USDA.

## Repas récents

- Repas des 30 derniers jours : ceux du même moment de la journée d'abord, puis les plus fréquents. Un repas déjà noté ce jour-là n'est pas proposé.

## Recettes

- Écrites pour l'appli. Calories et macros calculées à partir de `ING` (`js/donnees.js`), pour une portion. L'ordre change chaque jour, selon l'heure et les calories restantes.
- Prix : estimations en dollars de janvier 2027 pour un magasin à petits prix de New York. Ils comptent la quantité utilisée, pas le paquet entier. À corriger dans `ING` avec de vrais tickets.
- Repères trouvés : moyennes américaines de novembre 2026 du Bureau of Labor Statistics (blanc de poulet 4,02 $ la livre, bœuf maigre 8,32 $, œufs 2,30 $ la douzaine, bananes 0,65 $, tomates 2,53 $, lait 4,19 $ le gallon), listes non officielles de prix Trader Joe's de 2026 (dinde hachée 4,79 $ la livre, saumon 12,99 $, tofu 1,99 $, cottage cheese 2,99 $, gnocchis 1,99 $), pages Walmart sans date (riz, flocons d'avoine, haricots noirs, brocoli surgelé). Les autres prix sont estimés sans source.

## Code-barres

- Le code est lu sur le téléphone par zxing-wasm (MIT, `npm run codes`), car Safari ne sait pas le faire de façon fiable. Seul son numéro est envoyé à Open Food Facts (https://world.openfoodfacts.org, licence ODbL), sans compte ni clé. Limite : 15 demandes par minute.
- Les valeurs sont remplies par des utilisateurs. L'appli signale une valeur absente, ou des calories qui ne vont pas avec les macros, et refuse une valeur impossible.

## Pas

- Une page web ne peut pas lire Santé. Un raccourci iPhone lit les pas, puis remplace le texte de la fiche n° 1 du dépôt privé `Gym` (`PATCH`). L'appli lit cette fiche à l'ouverture.
- Texte envoyé : `PAS`, les dates, `=`, les valeurs. Une partie `DODO` est ignorée. Ce qui n'est pas compris est montré dans les réglages.
- La clé GitHub n'ouvre que les fiches de ce dépôt privé. Elle est dans le stockage du navigateur (`ma-seance-sante`) et dans le raccourci, jamais dans ce dépôt ni dans les sauvegardes.
- Santé est illisible quand l'iPhone est verrouillé : le raccourci se déclenche donc à l'ouverture d'une appli.

## Calories du jour

- À manger = repos et vie courante + marche + séance ± ajustement − déficit. Il manque une donnée : l'objectif fixe des réglages est utilisé.
- Déficit : calculé à partir du poids visé et du rythme, choisis dans Progrès. 0,3, 0,5 ou 0,7 % du poids par semaine, 7 700 kcal par kg, 500 kcal par jour au plus. Il diminue sur le dernier kilo, puis maintien à 300 g de l'objectif. Prise : moitié moins vite. Pas de déficit pour un objectif sous un IMC de 18,5.
- Ajustement : calories mangées − variation du poids, sur les 4 semaines avant le lundi, comparées à la formule. Il faut 12 jours de repas complets, 6 pesées sur 12 jours. Plus les pesées sont dispersées, moins il compte. 300 kcal au plus.
- Le poids utilisé est lissé (10 % par jour), pour ne pas suivre l'eau.
- Protéines : 1,9 g par kg en perte, 1,6 sinon. Lipides : 30 % des calories hors activité. Le reste en glucides.
- Sources : Helms 2014 (rythme), Murphy et Koehler 2022 (déficit) et méta-régression sur les protéines en déficit (https://www.researchgate.net/publication/388275792).
- Repos : équation de Mifflin-St Jeor, × 1,4 pour la vie courante sans marche. 1,2 est la valeur mesurée chez des personnes qui ne marchent pas (Black 1996) : l'appli l'a utilisée jusqu'au 2 janvier 2027 et donnait environ 350 kcal de trop peu. Comparaison avec les équations officielles DRI 2023, tirées de mesures à l'eau doublement marquée : moins de 9 % d'écart (test « dépense »). Ces équations se trompent elles-mêmes de 266 kcal par jour en moyenne, d'où l'ajustement au poids réel. Marche, en plus du repos : pas × 0,75 m × 0,5 kcal par kg et par km.
- Séance, en plus du repos : 0,085 kcal par kg et par série, récupération comprise. × 1,6 pour les jambes, × 0,8 au poids du corps. Pour 80 kg et une vingtaine de séries de 8 à 12 reps, l'équation de Lytle et al. (2019, https://pubmed.ncbi.nlm.nih.gov/30768553/) et les 3,5 MET du Compendium 2024 donnent tous deux environ 150 kcal. L'effort sans oxygène et l'après-séance ne sont pas comptés : l'estimation est plutôt basse.
- Cardio, en plus du repos : équations de l'ACSM selon la vitesse et la pente du programme, 6,8 MET pour le vélo.
- Le total ne descend jamais sous la dépense au repos. Rythme « Réglé à la main » : déficit, protéines et lipides viennent des réglages.
- C'est une estimation : un tapis de course peut compter à la fois en pas et en séance. Le poids dans Progrès dit si le déficit est réel.

## Commandes

- `npm start` : ouvre l'appli sur http://localhost:8080
- `npm test` : tests des calculs
- `npm run e2e` : parcours complet, demande Playwright
- `npm install` puis `npm run sdk` : met à jour le SDK, après avoir changé sa version dans `package.json`
- `npm run version-appli` : à lancer avant chaque mise en ligne, sinon les téléphones ne voient pas la mise à jour

## Mise en ligne

GitHub Pages publie la branche `gh-pages` : https://alex-rubinstein.github.io/Gym-App/

1. `npm run version-appli`, puis `npm test`
2. Commit sur `main` et `git push origin main main:gh-pages`

## Prochaines étapes

Recettes tirées des captures, réglages du scan après les premiers essais.
