# Foot 5 contre 5

Jeu de foot arcade dans le navigateur, seul ou avec ses potes. Un joueur ouvre un salon et envoie le lien ; les autres cliquent et jouent, sans compte ni installation.

- `index.html` : le jeu complet, prêt à être servi par GitHub Pages (fabriqué, ne pas modifier à la main).
- `src/` : le code. `npm install`, puis `npm run build` refait `index.html`.
- `npm test` : joue des matchs entiers sans affichage. `test/internet.mjs` : ouvre un salon entre deux navigateurs par Internet.

Le match tourne chez le joueur qui ouvre le salon. Les navigateurs se trouvent par des relais publics (bibliothèque Trystero), puis se parlent directement. Certains réseaux d'entreprise ou mobiles bloquent cette liaison directe.

Bibliothèques : Three.js et Trystero (licence MIT), police Barlow Condensed (licence OFL).
