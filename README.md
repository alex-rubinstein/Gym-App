# Ma séance

Appli de musculation à installer sur téléphone. Site statique, sans dépendance ni compilation. Elle marche hors ligne et garde les données sur le téléphone.

## Règles de conception

- Chaque information se saisit et se lit à un seul endroit : séance, pas et sommeil dans Séance ; exercices et semaine dans Programme ; calories, protéines et recettes dans Nutrition ; charges, poids et historique dans Progrès.
- 3 séries de 8 à 12 reps (15 pour les abdos). Toutes les séries au maximum : un cran de plus la fois suivante. Pour la traction assistée, un cran d'aide en moins.
- Les objectifs se changent dans les réglages. Le poids n'est jamais écrit dans le code.

## Fichiers

- `js/donnees.js` : exercices, séances, semaines, ingrédients, recettes
- `js/logique.js` : calculs, testés
- `js/dessins.js` : poulie, haltères, courbes
- `js/app.js` : écrans et actions
- `sw.js` : fonctionnement hors ligne

## Commandes

- `npm start` : ouvre l'appli sur http://localhost:8080
- `npm test` : tests des calculs
- `npm run e2e` : parcours complet, demande Playwright
- `npm run version-appli` : à lancer avant chaque mise en ligne, sinon les téléphones ne voient pas la mise à jour

## Mise en ligne

GitHub Pages publie la branche `gh-pages` : https://alex-rubinstein.github.io/Gym-App/

1. `npm run version-appli`, puis `npm test`
2. Commit sur `main` et `git push origin main main:gh-pages`

## Prochaines étapes

Compte en ligne et envoi automatique des pas, scan photo des plats, code-barres, davantage de recettes.
