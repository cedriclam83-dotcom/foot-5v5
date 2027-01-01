# Audit : du jeu PC FootUE au navigateur

Référence : `Reference_FootUE_20270101.zip` (144 fichiers, empreintes vérifiées). Chaque ligne dit ce qui existe sur PC, où c'est dans la version web, et quel essai le vérifie.

## Fonctions

| Jeu PC (Source/FootUE) | Version web | État | Essai |
|---|---|---|---|
| `FootJoueur` : corps, tenue, gestes enchaînés (`Geste`, `Coupe`, `Avance`) | `src/joueur.js`, `src/squelette.js` | Porté : vrais corps, 26 os, 60 gestes et leurs miroirs, fondus d'entrée et de sortie | `gestes`, `modes gestes` |
| Courses au pied (mannequin Epic) | `assets/courses.geo` | Remplacé : animations Epic réservées à Unreal, courses de la version web à la place | `gestes` |
| `MeilleureCible`, `VitessePasse`, `Passe`, `Lache` | `src/sim.js` : `passTarget`, `pass` | Porté : même choix de partenaire, vitesse réglée sur le frottement du web | `passes` |
| `Gardien`, `LeGardien`, `JoueGardien` : relance | `src/sim.js` : `keeper` | Corrigé par Astra, conservé, vérifié en vrai match | `regress-control-gk`, `modes gardien` |
| `Technique`, `Envole`, `JoueSombrero` | `src/sim.js` : `trick`, `envole` | Porté : roulette, crochet, sombrero, élastico, petit pont, rainbow flick. Passement de jambes, double talonnade et jongles non repris | `regress-control-gk`, `cla` |
| `Special`, `JoueScene`, `PassePouvoir` : scène au ralenti, curseur à arrêter | `src/sim.js` : `power` ; `src/view.js` : `camera` | Porté pour Magma, Granit, Volt, Nova | `ressources`, `images p1..p4` |
| `Dragon`, `CacheDragon` | `src/pouvoirs.js` : `Dragon` | Porté : vrai modèle, corps qui suit la tête, scène puis tir | `ressources` |
| `Element`, `MajElements`, `Pic` : rhinocéros, requin, aigle, pics, éclairs, vent, galaxie | `src/pouvoirs.js` | Porté avec les vrais modèles | `ressources` |
| `Decor`, `Public`, `Banc` : stade de nuit, grillage, panneaux, tribunes | `src/stadium.js` | Porté. Public refait avec la recette d'origine, car ses modèles n'existent qu'en `.uasset`. Herbe calculée | `ressources`, `fluide` |
| `FootFX` : traînée, anneaux, étincelles, confettis | `src/fx.js` | Porté, intensités ramenées à la lecture du PC | `images` |
| `FootHUD` : score, style, jauge, radar, panneau de pouvoir, carte du buteur, vitesse max | `src/main.js`, `src/style.css` | Porté | `images` |
| `Menu`, `OuvrePageL`, `Vitrine`, `Habille` : onglets, tuiles, avatars, bannières, titres | `src/main.js`, `src/profil.js` | Porté. 16 titres sur 18 : « Roi du pinch » et « Le Mur » demandent des actions absentes du web | `manette`, `ressources` |
| `Regle` : au temps, premier à trois, entraînement | `src/sim.js`, option `mode` | Porté | `modes` |
| `Son`, `Foule`, `JoueHymne` | `src/audio.js` | 7 sons et 3 musiques d'origine. Passe, tir, poteau, « ooh » : synthèse, les originaux n'existent qu'en `.uasset` | `ressources` |
| `FootSalon`, `FootNet` (Epic Online Services) | `src/net.js`, `src/main.js` | Réseau web conservé (navigateur à navigateur), écrans refaits | `multi`, `internet` |
| `DebutRejeu`, `Filme` : ralenti des buts | absent | **Non porté** | |
| `Pince` : pinch | absent | **Non porté** | |
| Deux joueurs sur le même écran, vestiaire, mode classé | absent | **Non porté** | |

## Ressources qui demandent un export depuis Unreal

Elles n'existent qu'en `.uasset`. Aucun export n'a été lancé, pour ne pas gêner l'autre compilation.

- `SM_Foule_0` à `SM_Foule_7` et `MI_Foule_*` : public, refait avec la recette d'origine `foot_public.py`.
- `G_decu`, `G_decu2` : gestes de déception, refaits avec leur recette.
- `S_passe`, `S_tir`, `S_poteau`, `S_foule_ooh` : remplacés par une synthèse.
- `S_musique` (« Coup d'envoi ») : absente.
