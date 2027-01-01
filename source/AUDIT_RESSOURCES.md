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

## Chaque ressource

Essai de couverture `test/ressources.mjs` : 139 chargées et 139 réellement affichées ou jouées, sur 139.

| Source d'origine | Fichier web | Taille et conversion | Usage réel | Vérifié |
|---|---|---|---|---|
| `src/classic-assets/mouvements.js`<br>`src/classic-assets/corps.js` | `assets/courses.geo` | 14 Ko, drib 15 images, jog 15 images, sprint 15 images, idle 76 images, walk 30 images | mouvements des dix joueurs | chargé, affiché |
| `Content/Python/gestes.json`<br>`Content/Python/gestes2.json`<br>`Content/Python/gestes3.json` | `assets/gestes.geo` | 162 Ko, 60 gestes, 30 images/s, miroirs recalculés | mouvements des dix joueurs | chargé, affiché |
| `Import/menu/menu_avatar0.png` | `assets/menu/menu_avatar0.webp` | 8 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar1.png` | `assets/menu/menu_avatar1.webp` | 6 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar10.png` | `assets/menu/menu_avatar10.webp` | 7 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar11.png` | `assets/menu/menu_avatar11.webp` | 6 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar12.png` | `assets/menu/menu_avatar12.webp` | 7 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar13.png` | `assets/menu/menu_avatar13.webp` | 8 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar14.png` | `assets/menu/menu_avatar14.webp` | 10 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar15.png` | `assets/menu/menu_avatar15.webp` | 8 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar16.png` | `assets/menu/menu_avatar16.webp` | 9 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar17.png` | `assets/menu/menu_avatar17.webp` | 8 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar18.png` | `assets/menu/menu_avatar18.webp` | 10 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar19.png` | `assets/menu/menu_avatar19.webp` | 7 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar2.png` | `assets/menu/menu_avatar2.webp` | 7 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar20.png` | `assets/menu/menu_avatar20.webp` | 19 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar21.png` | `assets/menu/menu_avatar21.webp` | 12 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar22.png` | `assets/menu/menu_avatar22.webp` | 12 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar23.png` | `assets/menu/menu_avatar23.webp` | 13 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar3.png` | `assets/menu/menu_avatar3.webp` | 9 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar4.png` | `assets/menu/menu_avatar4.webp` | 6 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar5.png` | `assets/menu/menu_avatar5.webp` | 15 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar6.png` | `assets/menu/menu_avatar6.webp` | 7 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar7.png` | `assets/menu/menu_avatar7.webp` | 8 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar8.png` | `assets/menu/menu_avatar8.webp` | 12 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_avatar9.png` | `assets/menu/menu_avatar9.webp` | 10 Ko, 256 x 256 | avatar | chargé, affiché |
| `Import/menu/menu_ban0.png` | `assets/menu/menu_ban0.webp` | 39 Ko, 960 x 240 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban1.png` | `assets/menu/menu_ban1.webp` | 31 Ko, 960 x 240 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban10.png` | `assets/menu/menu_ban10.webp` | 7 Ko, 960 x 180 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban11.png` | `assets/menu/menu_ban11.webp` | 8 Ko, 960 x 180 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban12.png` | `assets/menu/menu_ban12.webp` | 11 Ko, 960 x 180 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban13.png` | `assets/menu/menu_ban13.webp` | 10 Ko, 960 x 180 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban14.png` | `assets/menu/menu_ban14.webp` | 10 Ko, 960 x 180 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban15.png` | `assets/menu/menu_ban15.webp` | 8 Ko, 960 x 180 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban16.png` | `assets/menu/menu_ban16.webp` | 9 Ko, 960 x 180 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban17.png` | `assets/menu/menu_ban17.webp` | 10 Ko, 960 x 180 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban2.png` | `assets/menu/menu_ban2.webp` | 33 Ko, 960 x 240 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban3.png` | `assets/menu/menu_ban3.webp` | 44 Ko, 960 x 240 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban4.png` | `assets/menu/menu_ban4.webp` | 7 Ko, 960 x 180 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban5.png` | `assets/menu/menu_ban5.webp` | 7 Ko, 960 x 180 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban6.png` | `assets/menu/menu_ban6.webp` | 23 Ko, 960 x 180 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban7.png` | `assets/menu/menu_ban7.webp` | 9 Ko, 960 x 180 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban8.png` | `assets/menu/menu_ban8.webp` | 13 Ko, 960 x 180 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_ban9.png` | `assets/menu/menu_ban9.webp` | 25 Ko, 960 x 180 (source 1024) | bannière | chargé, affiché |
| `Import/menu/menu_classe.png` | `assets/menu/menu_classe.webp` | 20 Ko, 960 x 600 | illustration de menu | chargé, affiché |
| `Import/menu/menu_embleme1.png` | `assets/menu/menu_embleme1.webp` | 84 Ko, 896 x 512 | carte du joueur et panneau de pouvoir | chargé, affiché |
| `Import/menu/menu_embleme2.png` | `assets/menu/menu_embleme2.webp` | 60 Ko, 896 x 512 | carte du joueur et panneau de pouvoir | chargé, affiché |
| `Import/menu/menu_embleme3.png` | `assets/menu/menu_embleme3.webp` | 72 Ko, 896 x 512 | carte du joueur et panneau de pouvoir | chargé, affiché |
| `Import/menu/menu_embleme4.png` | `assets/menu/menu_embleme4.webp` | 71 Ko, 896 x 512 | carte du joueur et panneau de pouvoir | chargé, affiché |
| `Import/menu/menu_entrainement.png` | `assets/menu/menu_entrainement.webp` | 29 Ko, 960 x 600 | illustration de menu | chargé, affiché |
| `Import/menu/menu_perso.png` | `assets/menu/menu_perso.webp` | 29 Ko, 960 x 600 | illustration de menu | chargé, affiché |
| `Import/menu/menu_potes.png` | `assets/menu/menu_potes.webp` | 40 Ko, 960 x 600 | illustration de menu | chargé, affiché |
| `Import/menu/menu_rapide.png` | `assets/menu/menu_rapide.webp` | 43 Ko, 960 x 600 | illustration de menu | chargé, affiché |
| `Import/menu/menu_titre.png` | `assets/menu/menu_titre.webp` | 235 Ko, 1920 x 823 (source 2048) | illustration de menu | chargé, affiché |
| `Import/menu/menu_trois.png` | `assets/menu/menu_trois.webp` | 70 Ko, 960 x 600 | illustration de menu | chargé, affiché |
| `Import/betes/betes.json` | `assets/modeles/betes.geo` | 1763 Ko, 7 pièces, 309820 triangles, cm vers m | rhinocéros, requin, aigle | chargé, affiché |
| `Import/dragon/dragon.json` | `assets/modeles/dragon.geo` | 90 Ko, 4 pièces, 49708 triangles, cm vers m | dragon de Magma (scène et tir) | chargé, affiché |
| `Import/elem/elem.json` | `assets/modeles/elements.geo` | 420 Ko, 11 pièces, 69594 triangles, cm vers m | pics, éclairs, vent, galaxie | chargé, affiché |
| `Import/gardien.json` | `assets/modeles/perso_gardien.geo` | 390 Ko, corps en tenue, 2 niveaux de détail, 2677 combinaisons de poids | corps du joueur, deux niveaux de détail | chargé, affiché |
| `Import/granit.json` | `assets/modeles/perso_granit.geo` | 419 Ko, corps en tenue, 2 niveaux de détail, 3120 combinaisons de poids | corps du joueur, deux niveaux de détail | chargé, affiché |
| `Import/magma.json` | `assets/modeles/perso_magma.geo` | 398 Ko, corps en tenue, 2 niveaux de détail, 2746 combinaisons de poids | corps du joueur, deux niveaux de détail | chargé, affiché |
| `Import/nova.json` | `assets/modeles/perso_nova.geo` | 389 Ko, corps en tenue, 2 niveaux de détail, 2645 combinaisons de poids | corps du joueur, deux niveaux de détail | chargé, affiché |
| `Import/volt.json` | `assets/modeles/perso_volt.geo` | 392 Ko, corps en tenue, 2 niveaux de détail, 2657 combinaisons de poids | corps du joueur, deux niveaux de détail | chargé, affiché |
| `Content/Python/foot_public.py`<br>`assets/modeles/perso_magma.geo`<br>`assets/modeles/perso_nova.geo`<br>et 2 autres | `assets/modeles/public.geo` | 80 Ko, 24 pièces, 7663 triangles, cm vers m | public des tribunes | chargé, affiché |
| `Content/Characters/Mannequins/Meshes/SK_Mannequin.uasset` | `assets/modeles/squelette.json` | 2 Ko, 26 os, pose de repos mondiale, mètres | os et pose de repos | chargé, affiché |
| `Import/stade/stade.json` | `assets/modeles/stade.geo` | 14 Ko, 8 pièces, 51080 triangles, cm vers m | stade, grillage, panneaux, muret | chargé, affiché |
| `Import/matiere_gardien.jpg` | `assets/persos/matiere_gardien.webp` | 1 Ko, 512 x 512 (source 2048) | matière | chargé, affiché |
| `Import/matiere_granit.jpg` | `assets/persos/matiere_granit.webp` | 55 Ko, 512 x 512 (source 2048) | matière | chargé, affiché |
| `Import/matiere_magma.jpg` | `assets/persos/matiere_magma.webp` | 30 Ko, 512 x 512 (source 2048) | matière | chargé, affiché |
| `Import/matiere_nova.jpg` | `assets/persos/matiere_nova.webp` | 24 Ko, 512 x 512 (source 2048) | matière | chargé, affiché |
| `Import/matiere_volt.jpg` | `assets/persos/matiere_volt.webp` | 47 Ko, 512 x 512 (source 2048) | matière | chargé, affiché |
| `Import/normale_gardien.jpg` | `assets/persos/normale_gardien.webp` | 38 Ko, 1024 x 1024 (source 4096) | relief | chargé, affiché |
| `Import/normale_granit.jpg` | `assets/persos/normale_granit.webp` | 125 Ko, 1024 x 1024 (source 4096) | relief | chargé, affiché |
| `Import/normale_magma.jpg` | `assets/persos/normale_magma.webp` | 107 Ko, 1024 x 1024 (source 4096) | relief | chargé, affiché |
| `Import/normale_nova.jpg` | `assets/persos/normale_nova.webp` | 41 Ko, 1024 x 1024 (source 4096) | relief | chargé, affiché |
| `Import/normale_volt.jpg` | `assets/persos/normale_volt.webp` | 47 Ko, 1024 x 1024 (source 4096) | relief | chargé, affiché |
| `Import/peau_gardien.jpg` | `assets/persos/peau_gardien.webp` | 357 Ko, 2048 x 2048 (source 4096) | peau et tenue bleue | chargé, affiché |
| `Import/peau_gardien_1.jpg` | `assets/persos/peau_gardien_1.webp` | 357 Ko, 2048 x 2048 (source 4096) | peau et tenue rouge | chargé, affiché |
| `Import/peau_gardien_1.jpg` | `assets/persos/peau_gardien_1_p.webp` | 115 Ko, 768 x 768 (source 4096) | peau et tenue rouge, image légère | chargé, affiché |
| `Import/peau_gardien.jpg` | `assets/persos/peau_gardien_p.webp` | 114 Ko, 768 x 768 (source 4096) | peau et tenue bleue, image légère | chargé, affiché |
| `Import/peau_granit.jpg` | `assets/persos/peau_granit.webp` | 514 Ko, 2048 x 2048 (source 4096) | peau et tenue bleue | chargé, affiché |
| `Import/peau_granit_1.jpg` | `assets/persos/peau_granit_1.webp` | 509 Ko, 2048 x 2048 (source 4096) | peau et tenue rouge | chargé, affiché |
| `Import/peau_granit_1.jpg` | `assets/persos/peau_granit_1_p.webp` | 134 Ko, 768 x 768 (source 4096) | peau et tenue rouge, image légère | chargé, affiché |
| `Import/peau_granit.jpg` | `assets/persos/peau_granit_p.webp` | 136 Ko, 768 x 768 (source 4096) | peau et tenue bleue, image légère | chargé, affiché |
| `Import/peau_magma.jpg` | `assets/persos/peau_magma.webp` | 521 Ko, 2048 x 2048 (source 4096) | peau et tenue bleue | chargé, affiché |
| `Import/peau_magma_1.jpg` | `assets/persos/peau_magma_1.webp` | 509 Ko, 2048 x 2048 (source 4096) | peau et tenue rouge | chargé, affiché |
| `Import/peau_magma_1.jpg` | `assets/persos/peau_magma_1_p.webp` | 127 Ko, 768 x 768 (source 4096) | peau et tenue rouge, image légère | chargé, affiché |
| `Import/peau_magma.jpg` | `assets/persos/peau_magma_p.webp` | 141 Ko, 768 x 768 (source 4096) | peau et tenue bleue, image légère | chargé, affiché |
| `Import/peau_nova.jpg` | `assets/persos/peau_nova.webp` | 337 Ko, 2048 x 2048 (source 4096) | peau et tenue bleue | chargé, affiché |
| `Import/peau_nova_1.jpg` | `assets/persos/peau_nova_1.webp` | 350 Ko, 2048 x 2048 (source 4096) | peau et tenue rouge | chargé, affiché |
| `Import/peau_nova_1.jpg` | `assets/persos/peau_nova_1_p.webp` | 109 Ko, 768 x 768 (source 4096) | peau et tenue rouge, image légère | chargé, affiché |
| `Import/peau_nova.jpg` | `assets/persos/peau_nova_p.webp` | 104 Ko, 768 x 768 (source 4096) | peau et tenue bleue, image légère | chargé, affiché |
| `Import/peau_volt.jpg` | `assets/persos/peau_volt.webp` | 383 Ko, 2048 x 2048 (source 4096) | peau et tenue bleue | chargé, affiché |
| `Import/peau_volt_1.jpg` | `assets/persos/peau_volt_1.webp` | 390 Ko, 2048 x 2048 (source 4096) | peau et tenue rouge | chargé, affiché |
| `Import/peau_volt_1.jpg` | `assets/persos/peau_volt_1_p.webp` | 120 Ko, 768 x 768 (source 4096) | peau et tenue rouge, image légère | chargé, affiché |
| `Import/peau_volt.jpg` | `assets/persos/peau_volt_p.webp` | 119 Ko, 768 x 768 (source 4096) | peau et tenue bleue, image légère | chargé, affiché |
| `Import/pouvoir_gardien.jpg` | `assets/persos/pouvoir_gardien.webp` | 2 Ko, 1024 x 1024 (source 2048) | lueur du pouvoir | chargé, affiché |
| `Import/pouvoir_granit.jpg` | `assets/persos/pouvoir_granit.webp` | 114 Ko, 1024 x 1024 (source 2048) | lueur du pouvoir | chargé, affiché |
| `Import/pouvoir_magma.jpg` | `assets/persos/pouvoir_magma.webp` | 18 Ko, 1024 x 1024 (source 2048) | lueur du pouvoir | chargé, affiché |
| `Import/pouvoir_nova.jpg` | `assets/persos/pouvoir_nova.webp` | 5 Ko, 1024 x 1024 (source 2048) | lueur du pouvoir | chargé, affiché |
| `Import/pouvoir_volt.jpg` | `assets/persos/pouvoir_volt.webp` | 13 Ko, 1024 x 1024 (source 2048) | lueur du pouvoir | chargé, affiché |
| `Import/sons/ambiance.wav` | `assets/sons/ambiance.aac` | 188 Ko, 2 voie(s), 44100 Hz, 16.00 s (relu : 16.02 s) | son de match | chargé, joué |
| `Import/sons/bip.wav` | `assets/sons/bip.aac` | 2 Ko, 1 voie(s), 44100 Hz, 0.16 s (relu : 0.16 s) | son de match | chargé, joué |
| `Import/sons/filet.wav` | `assets/sons/filet.aac` | 5 Ko, 1 voie(s), 44100 Hz, 0.42 s (relu : 0.44 s) | son de match | chargé, joué |
| `Import/sons/foule_but.wav` | `assets/sons/foule_but.aac` | 70 Ko, 2 voie(s), 44100 Hz, 6.00 s (relu : 6.01 s) | son de match | chargé, joué |
| `Import/sons/foule_ole.wav` | `assets/sons/foule_ole.aac` | 44 Ko, 2 voie(s), 44100 Hz, 3.70 s (relu : 3.72 s) | son de match | chargé, joué |
| `Import/sons/musique2.wav` | `assets/sons/musique2.aac` | 578 Ko, 2 voie(s), 44100 Hz, 36.92 s (relu : 36.94 s) | musique | chargé, joué |
| `Import/sons/musique3.wav` | `assets/sons/musique3.aac` | 570 Ko, 2 voie(s), 44100 Hz, 36.46 s (relu : 36.48 s) | musique | chargé, joué |
| `Import/sons/musique4.wav` | `assets/sons/musique4.aac` | 492 Ko, 2 voie(s), 44100 Hz, 31.48 s (relu : 31.49 s) | musique | chargé, joué |
| `Import/sons/sifflet.wav` | `assets/sons/sifflet.aac` | 6 Ko, 1 voie(s), 44100 Hz, 0.47 s (relu : 0.49 s) | son de match | chargé, joué |
| `Import/sons/sifflet_fin.wav` | `assets/sons/sifflet_fin.aac` | 23 Ko, 1 voie(s), 44100 Hz, 1.97 s (relu : 1.97 s) | son de match | chargé, joué |
| `Import/betes/bete_aigle.png` | `assets/textures/bete_aigle.webp` | 103 Ko, 2048 x 1024 | aigle de Nova | chargé, affiché |
| `Import/betes/bete_aigle_e.png` | `assets/textures/bete_aigle_e.webp` | 69 Ko, 2048 x 1024 | aigle de Nova | chargé, affiché |
| `Import/betes/bete_aile1.png` | `assets/textures/bete_aile1.webp` | 171 Ko, 2048 x 1024 | aigle de Nova | chargé, affiché |
| `Import/betes/bete_aile1_e.png` | `assets/textures/bete_aile1_e.webp` | 88 Ko, 2048 x 1024 | aigle de Nova | chargé, affiché |
| `Import/betes/bete_aile2.png` | `assets/textures/bete_aile2.webp` | 172 Ko, 2048 x 1024 | aigle de Nova | chargé, affiché |
| `Import/betes/bete_aile2_e.png` | `assets/textures/bete_aile2_e.webp` | 96 Ko, 2048 x 1024 | aigle de Nova | chargé, affiché |
| `Import/betes/bete_rcorps.png` | `assets/textures/bete_rcorps.webp` | 176 Ko, 2048 x 1024 | rhinocéros de Granit | chargé, affiché |
| `Import/betes/bete_rcorps_e.png` | `assets/textures/bete_rcorps_e.webp` | 159 Ko, 2048 x 1024 | rhinocéros de Granit | chargé, affiché |
| `Import/betes/bete_requin.png` | `assets/textures/bete_requin.webp` | 171 Ko, 2048 x 1024 | requin de Volt | chargé, affiché |
| `Import/betes/bete_requin_e.png` | `assets/textures/bete_requin_e.webp` | 128 Ko, 2048 x 1024 | requin de Volt | chargé, affiché |
| `Import/betes/bete_rpatte.png` | `assets/textures/bete_rpatte.webp` | 145 Ko, 2048 x 1024 | rhinocéros de Granit | chargé, affiché |
| `Import/betes/bete_rpatte_e.png` | `assets/textures/bete_rpatte_e.webp` | 137 Ko, 2048 x 1024 | rhinocéros de Granit | chargé, affiché |
| `Import/betes/bete_rtete.png` | `assets/textures/bete_rtete.webp` | 193 Ko, 2048 x 1024 | rhinocéros de Granit | chargé, affiché |
| `Import/betes/bete_rtete_e.png` | `assets/textures/bete_rtete_e.webp` | 159 Ko, 2048 x 1024 | rhinocéros de Granit | chargé, affiché |
| `Import/dragon/dragon_corps.png` | `assets/textures/dragon_corps.webp` | 114 Ko, 1024 x 1024 | dragon de Magma (scène et tir) | chargé, affiché |
| `Import/dragon/dragon_corps_e.png` | `assets/textures/dragon_corps_e.webp` | 182 Ko, 1024 x 1024 | dragon de Magma (scène et tir) | chargé, affiché |
| `Import/dragon/dragon_patte.png` | `assets/textures/dragon_patte.webp` | 29 Ko, 640 x 580, transparence | dragon de Magma (scène et tir) | chargé, affiché |
| `Import/dragon/dragon_patte_e.png` | `assets/textures/dragon_patte_e.webp` | 124 Ko, 640 x 580 | dragon de Magma (scène et tir) | chargé, affiché |
| `Import/dragon/dragon_queue.png` | `assets/textures/dragon_queue.webp` | 17 Ko, 640 x 440, transparence | dragon de Magma (scène et tir) | chargé, affiché |
| `Import/dragon/dragon_queue_e.png` | `assets/textures/dragon_queue_e.webp` | 89 Ko, 640 x 440 | dragon de Magma (scène et tir) | chargé, affiché |
| `Import/dragon/dragon_tete.png` | `assets/textures/dragon_tete.webp` | 127 Ko, 1360 x 880, transparence | dragon de Magma (scène et tir) | chargé, affiché |
| `Import/dragon/dragon_tete_e.png` | `assets/textures/dragon_tete_e.webp` | 272 Ko, 1360 x 880 | dragon de Magma (scène et tir) | chargé, affiché |
| `Import/elem/elem_galaxie.png` | `assets/textures/elem_galaxie.webp` | 40 Ko, 1024 x 1024 | pics, éclairs, vent, galaxie | chargé, affiché |
| `Import/elem/elem_roche.png` | `assets/textures/elem_roche.webp` | 103 Ko, 1024 x 1024 | pics, éclairs, vent, galaxie | chargé, affiché |
| `Import/elem/elem_roche_e.png` | `assets/textures/elem_roche_e.webp` | 94 Ko, 1024 x 1024 | pics, éclairs, vent, galaxie | chargé, affiché |
| `Import/elem/elem_vent.png` | `assets/textures/elem_vent.webp` | 31 Ko, 1024 x 256 | pics, éclairs, vent, galaxie | chargé, affiché |
| `Import/stade/stade_led.png` | `assets/textures/stade_led.webp` | 22 Ko, 2048 x 128 | stade, grillage, panneaux, muret | chargé, affiché |
| `Import/stade/stade_muret.png` | `assets/textures/stade_muret.webp` | 19 Ko, 1024 x 128 | stade, grillage, panneaux, muret | chargé, affiché |
