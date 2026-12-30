# Ma séance

Appli de musculation à installer sur téléphone. Site statique, sans compilation. Elle marche hors ligne et garde les données sur le téléphone. Seul le scan des plats demande une connexion.

## Règles de conception

- Chaque information se saisit et se lit à un seul endroit : séance, pas et sommeil dans Séance ; exercices et semaine dans Programme ; calories, protéines et recettes dans Nutrition ; charges, poids et historique dans Progrès.
- 3 séries de 8 à 12 reps (15 pour les abdos). Toutes les séries au maximum : un cran de plus la fois suivante. Pour la traction assistée, un cran d'aide en moins.
- Les objectifs se changent dans les réglages. Le poids n'est jamais écrit dans le code.

## Fichiers

- `js/donnees.js` : exercices, séances, semaines, ingrédients, recettes
- `js/logique.js` : calculs, testés
- `js/dessins.js` : poulie, haltères, courbes
- `js/app.js` : écrans et actions
- `js/scan.js` : estimation d'un plat à partir d'une photo
- `js/sdk/` : SDK officiel d'Anthropic, généré par `npm run sdk`, à ne pas modifier
- `sw.js` : fonctionnement hors ligne

## Scan des plats

- L'appli appelle directement l'API de Claude avec la clé de l'utilisateur, saisie dans l'appli. Il n'y a pas de serveur.
- Ne jamais mettre de clé dans ce dépôt : il est public. La clé est dans le stockage du navigateur (`ma-seance-cle`), à part des données et des sauvegardes.
- Ce stockage est partagé par toutes les pages de `alex-rubinstein.github.io`. N'y publie pas de code auquel tu ne fais pas confiance.
- La photo est réduite sur le téléphone, sans le lieu ni la date, puis envoyée. Elle n'est pas gardée par l'appli.
- Si le modèle refuse une photo à tort, un autre modèle prend le relais (`fallbacks`).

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

Compte en ligne et envoi automatique des pas, code-barres, davantage de recettes.
