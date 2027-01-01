# Foot 5v5 navigateur : rapport de restauration (relais 00)

1er janvier 2027. Version d'essai, **non publiée**. Le lien public https://cedriclam83-dotcom.github.io/foot-5v5/ n'a pas été touché : il ne changera qu'après l'essai et l'accord de Cédric.

## En bref

- Le jeu web utilise maintenant les vrais joueurs, le dragon, les bêtes, le stade, les menus et les sons du jeu PC. {{RES}} ressources converties sont chargées puis réellement affichées ou jouées pendant l'essai.
- L'interface multi est refaite : créer un salon, ou rejoindre avec un code ou un lien.
- Le multi marche à huit navigateurs sur un même ordinateur. Il marche aussi entre deux navigateurs par les vrais relais d'Internet.
- **Reste à faire par des humains :** un essai avec deux appareils et deux réseaux différents. Je n'ai pas pu le faire, et je n'ai pas testé avec dix personnes.

## Essayer

1. **Seul :** ouvrir `Foot5v5_SOLO.html` dans Chrome ou Edge. Rien à installer.
2. **En ligne, sur un ordinateur :** double-cliquer sur `Essayer_en_ligne.cmd`. Le jeu s'ouvre ; ouvrir la même adresse dans une deuxième fenêtre, créer un salon dans l'une et entrer le code dans l'autre.
3. **En ligne, à plusieurs appareils :** le dossier `web/` doit être servi à une adresse en https. Aucune adresse d'essai n'a été créée, car cela publierait le jeu.

À regarder en priorité : le menu, une passe, le tir du dragon (Espace quand la barre est pleine), la relance du gardien, puis un salon à deux. Le mode Entraînement garde les pouvoirs toujours prêts.

## Ce qui a changé

**Joueurs et gestes.** Vrais corps en tenue, deux équipes, 60 gestes du jeu PC et leurs miroirs, plus 5 allures de course du web, avec fondus. En cas d'échec de chargement, le jeu le dit et propose de réessayer : plus de joueur statique de secours.

**Pouvoirs.** Dragon de Magma, séisme et rhinocéros de Granit, foudre et requin de Volt, comète et aigle de Nova. Scène au ralenti, portrait, réplique et curseur à arrêter dans le vert, comme sur PC.

**Passes.** Même choix de partenaire que sur PC. Passes au sol reçues : 65 % avant, 95 % après. Lobs reçus : 86 % avant, 96 % après (240 passes simulées de chaque).

**Commandes.** Les touches n'ont pas changé. Quatre feintes du jeu PC s'ajoutent en tenant « protéger » : sombrero, élastico, petit pont, rainbow flick. La liste complète est dans `README.md` et dans l'onglet Commandes.

**Modes.** Match au temps, premier à trois, entraînement, personnalisé, multi.

**Multi.** Pseudo demandé une fois et gardé. Code court, lien, partage, copie de secours si le presse-papiers est refusé. Joueurs, places, prêts et hôte visibles. Huit humains au plus en 5 contre 5 ; l'ordinateur joue les places libres et toujours les deux gardiens. Un joueur coupé retrouve sa place en revenant.

## Défauts trouvés et corrigés

- Changer de joueur en solo changeait deux fois pour un seul appui, et ramenait souvent au départ. Le défaut était déjà dans la base d'Astra.
- Valider un code avec Entrée appuyait aussitôt sur « Annuler ».
- Le son du filet ne partait pas au moment du but.
- L'allègement des modèles déchirait la texture des tenues.
- En entraînement, un adversaire pouvait rester au centre du terrain.
- Une image refusée par une carte graphique surchargée est maintenant redemandée.

## Essais

{{ESSAIS}}

Hors de cette série, `test/internet.mjs` a réussi trois fois, dont une sur la version livrée : 4 relais publics joints sur 5, invité entré en 8 à 10 secondes. Les deux navigateurs étaient sur le même ordinateur, donc la latence mesurée (1 à 2 ms) ne dit rien d'un vrai trajet.

Un premier passage complet avait donné 16 séries sur 18. Les deux essais multi, lancés en même temps, ouvraient dix fenêtres 3D et la carte graphique refusait les dernières. Ils sont maintenant lancés l'un après l'autre, et le tableau ci-dessus vient du passage complet suivant, sur la version livrée.

## Vitesse et poids

Mesures en 1920 x 1080, Chrome, carte AMD RX 7700 XT, écran à 144 images par seconde. Le temps mesuré est donc limité par l'écran, pas par le jeu. Aucun ordinateur modeste ni vrai téléphone n'a été mesuré.

{{FLUIDITE}}

- Page : {{POIDS_PAGE}}. Ressources à part : {{POIDS_RES}}, gardées en cache. Fichier solo : {{POIDS_SOLO}}.
- Menu affiché en 1 à 2 secondes et match prêt en 3 secondes environ, depuis le disque de l'ordinateur.

## Limites

- **Non porté :** ralenti des buts, pinch, deux joueurs sur le même écran, vestiaire, mode classé, double talonnade, passement de jambes, jongles et passes enchaînées en l'air hors pouvoirs.
- **Blocage, export Unreal nécessaire :** modèles du public, sons de passe, tir, poteau et « ooh », musique « Coup d'envoi ». Le public est refait avec la recette d'origine, les quatre sons sont synthétisés, la musique manque. Liste exacte dans `AUDIT_RESSOURCES.md`.
- **Courses au pied :** celles du PC appartiennent à Epic et ne sont permises que dans Unreal. Le web garde les siennes.
- **Profondeur :** 18 % des passes en profondeur arrivent à un partenaire simulé qui ne court pas vers le ballon. Ce chiffre ne dit pas grand-chose du vrai jeu ; à juger manette en main.
- **Réseau :** certains réseaux d'entreprise ou mobiles bloquent la liaison directe. Le jeu l'annonce, mais ne peut pas le contourner sans serveur relais.
- **Salon plein :** un visiteur de plus est refusé avec un message, il ne regarde plus le match.
- **Hôte :** s'il ferme son onglet, le match s'arrête pour tous.

## Reconstruire depuis les sources

Dans `sources/` : `node outils/installer.mjs .`, `node build.mjs`, `node build.mjs solo`, puis `node test/tout.mjs`. La reconstruction dans un dossier vide a donné exactement la même page, le même fichier solo et les mêmes ressources.

Sur le PC de Cédric, npm est en panne (un de ses fichiers manque) et le PATH de Windows contient un guillemet en trop après `C:\Program Files\nodejs`. Je n'ai rien changé à ces réglages ; `outils/installer.mjs` et le lanceur fonctionnent sans eux.

## Licences à confirmer par Cédric avant publication

`LICENCES.txt` reprend les crédits d'origine. Le fichier du jeu PC ne dit rien des modèles, textures, sons, musiques et images propres à FootUE (dragon, bêtes, stade, tenues, menus). Leur droit d'usage sur un site public est à confirmer. Ont été laissées de côté : les textures d'herbe sans licence indiquée et la musique « Chevauchée », d'origine inconnue.

## Contenu du lot

| Élément | Rôle |
|---|---|
| `Foot5v5_SOLO.html` | Le jeu seul, en un fichier |
| `Essayer_en_ligne.cmd`, `servir.mjs` | Lance la version en ligne sur cet ordinateur seulement |
| `web/` | La version à servir en https, solo et en ligne |
| `sources/` | Le code, les ressources converties, les outils et les essais |
| `captures/` | Vraies images du jeu (`avant_…` : la base d'Astra) et séquence `match.mp4` (image 3D, sans panneaux ni son) |
| `AUDIT_RESSOURCES.md` | Chaque fonction et chaque ressource, de l'original au web |
| `TESTS.json`, `RESSOURCES_TEST.json` | Résultats bruts |
| `modifications.diff`, `fichiers_modifies.txt` | Écart avec la base d'Astra |
| `SHA256SUMS.txt` | Empreinte de chaque fichier |

Base : `Foot5v5_Astra_sources_ESSAI.zip`, elle-même issue du commit public `ac56c37646528c514fc8716acfdfc746dcf1034a`. Le projet Unreal, ses sauvegardes et Arkanoid Zombie n'ont pas été modifiés, et aucune compilation Unreal n'a été lancée.

## Fichiers modifiés

```
{{FICHIERS}}
```
