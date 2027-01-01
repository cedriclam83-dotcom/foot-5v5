// Carte du joueur : pseudo, avatar, bannière, titre et carrière, avec les seuils du jeu PC. Tout reste dans ce navigateur.
const lire = (k, d) => { try { const v = JSON.parse(localStorage.getItem('foot5-' + k)); return v ?? d; } catch { return d; } }, garder = (k, v) => { try { localStorage.setItem('foot5-' + k, JSON.stringify(v)); } catch { } };
export const NA = 24, NB = 18;
export const STATS = ['Buts', 'Passes décisives', 'Tirs', 'Arrêts', 'Passes réussies', 'Récupérations', 'Pouvoirs lancés', 'Pinchs', 'Reprises acrobatiques', 'Contres', 'Gestes techniques', 'Frappe la plus forte', 'Victoires', 'Niveau'];
// [nom, statistique, seuil, couleur]. Deux titres du jeu PC manquent ici : ils demandent un arrêt du joueur ou un « pinch », qui n'existent pas dans la version navigateur.
const c = (r, g, b) => `rgb(${[r, g, b].map(v => Math.round(v * 255)).join(' ')})`;
export const TITRES = [
  ['Espoir du City', -1, 0, c(.8, .85, .95)], ['Titulaire', 12, 1, c(.55, .8, 1)], ['Buteur', 0, 10, c(1, .6, .15)], ['Machine à buts', 0, 50, c(1, .28, .08)], ['Légende du but', 0, 200, c(1, .82, .2)], ['Meneur de jeu', 1, 15, c(.3, 1, .6)], ['Briseur de chevilles', 10, 60, c(.85, .4, 1)],
  ['Acrobate', 8, 15, c(.35, 1, .95)], ['Voltigeur', 8, 60, c(.55, .45, 1)], ['Maître des pouvoirs', 6, 40, c(1, .35, .75)], ['Dompteur de dragon', 6, 100, c(1, .45, .05)], ['Frappe de mule', 11, 150, c(1, .75, .3)], ['Mur infranchissable', 9, 30, c(.6, .95, .7)], ['Vétéran', 13, 10, c(.75, .8, .9)], ['Champion du City', 12, 25, c(1, .84, .25)], ['Légende du City', 13, 25, c(1, .2, .2)]];
export const DEFIS = [['Gagner 3 matchs', 12, 3], ['Marquer 10 buts', 0, 10], ['Réussir 5 reprises acrobatiques', 8, 5], ['Lancer 8 pouvoirs', 6, 8]];
const entier = (v, n, d) => Number.isInteger(v) && v >= 0 && v < n ? v : d;
export const P = { car: Object.assign(Array(12).fill(0), lire('car', [])), v: lire('victoires', 0), d: lire('defaites', 0), avatar: entier(lire('avatar', 3), NA, 3), ban: entier(lire('ban', 0), NB, 0), titre: entier(lire('titre', 0), TITRES.length, 0) };
export const met = (k, v) => { P[k] = v; garder(k, v); };
export const xp = () => P.v * 120 + P.d * 50 + P.car[0] * 20 + P.car[1] * 15 + P.car[3] * 15 + P.car[10] * 2 + P.car[6] * 5;
export const niveau = () => { const x = xp(), n = Math.floor(Math.sqrt(x / 80)), a = n * n * 80, b = (n + 1) ** 2 * 80; return [n + 1, (x - a) / (b - a)]; };
export const valeur = s => s === 12 ? P.v : s === 13 ? niveau()[0] : P.car[s];
export const debloque = n => TITRES[n][1] < 0 || valeur(TITRES[n][1]) >= TITRES[n][2];
export function compte(n, v = 1) { const avant = TITRES.map((_, i) => debloque(i)); P.car[n] = n === 11 ? Math.max(P.car[n], v) : P.car[n] + v; garder('car', P.car); return TITRES.filter((_, i) => !avant[i] && debloque(i)).map(t => t[0]); }
export function resultat(gagne) { const avant = TITRES.map((_, i) => debloque(i)); gagne ? P.v++ : P.d++; garder('victoires', P.v); garder('defaites', P.d); return TITRES.filter((_, i) => !avant[i] && debloque(i)).map(t => t[0]); }
// Ce qui part aux autres joueurs d'un salon : l'apparence seulement, jamais la carrière.
export const carte = () => [P.avatar, P.ban, P.titre]; export const carteLue = a => [entier(a?.[0], NA, 3), entier(a?.[1], NB, 0), entier(a?.[2], TITRES.length, 0)];
