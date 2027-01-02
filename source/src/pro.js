// Joueurs humains du mode Club : corps, visage, peau, coiffure, tenue, numéro et nom. Homme : footballeur Mixamo (Adobe) ; femme : Universal Base Characters de Quaternius (CC0).
import * as T from 'three'; import { modele, texture, octets, marque } from './ressources.js'; import { GLSL } from './visage.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }, ent = (v, a, b, d) => Number.isFinite(+v) ? cl(Math.round(+v), a, b) : d;
// --- Choix proposés
export const PEAUX = ['#eec0a6', '#dfa685', '#cb906b', '#b97f57', '#96603d', '#754628', '#643b25', '#4f3022'], CHEVEUX = [['Noir', '#16120f'], ['Brun', '#35231a'], ['Châtain', '#5f4029'], ['Blond', '#b98f52'], ['Platine', '#dccfae'], ['Roux', '#96431c'], ['Gris', '#8a8a88'], ['Bleu', '#1f5fd0'], ['Rouge', '#c02626'], ['Rose', '#e0629c']], YEUX = [['Marron', '#5a3216'], ['Noisette', '#80602c'], ['Vert', '#4a7a44'], ['Bleu', '#3f78b4'], ['Gris', '#75828c']];
export const COIFFURES = [['Chauve'], ['Rasé', '', 1], ['Court', 'court', 1], ['Dégradé', 'haut', .88], ['Naturel', 'pack:m', .7], ['Afro', 'afro', 1], ['Crête', 'crete', .5], ['Tresses', 'tresses', 1], ['Long', 'pack:f', 1], ['Chignon', 'chignon', 1], ['Queue de cheval', 'lisse+queue', 1],
  // nom, calotte + mèches, densité dessous, côtés rasés, retouche des cheveux du pack
  ['Rasé dégradé', '', 1, .12], ['Brosse', 'brosse', .9, .5], ['Mèches courtes', 'pack:m', .8, 1, 1], ['Coiffé en arrière', 'pack:m', .8, .6, 2], ['Plaqué', 'arriere', 1], ['Boucles', 'court+boucles', 1], ['Mulet', 'court+mulet', 1], ['Vanilles', 'court+dreads', 1], ['Dreads longues', 'lisse+longues', 1], ['Nattes', 'tresses+nattes', 1], ['Carré', 'pack:f', 1, 1, 3], ['Macarons', 'lisse+macarons', 1], ['Couettes', 'lisse+couettes', 1]], BARBES = ['Aucune', 'Trois jours', 'Courte', 'Bouc', 'Moustache'], VISAGES = ['Ovale', 'Carré', 'Fin', 'Rond', 'Marqué', 'Long', 'Doux', 'Anguleux', 'Large', 'Allongé'];
export const CHAUSSURES = [['Blanc', '#f2f2ee'], ['Noir', '#17181c'], ['Orange', '#ff5a1e'], ['Jaune', '#e6f21e'], ['Rose', '#ff3f92'], ['Bleu', '#1d7bff'], ['Vert', '#1fd37a'], ['Or', '#d2a23a']], GABARITS = ['Très fin', 'Fin', 'Normal', 'Costaud', 'Très costaud'];
export const ACCESSOIRES = ['Aucun', 'Poignets', 'Brassard', 'Poignets et brassard'], TATOUAGES = ['Aucun', 'Bras gauche', 'Bras droit', 'Deux bras'];
export const DEFAUT = { s: 0, v: 0, p: 1, c: 4, cc: 1, b: 0, y: 0, t: 180, g: 2, n: 10, m: '', k: 2, ml: 0, o: 1, a: 0, ta: 0 };
// Un look reçu d'un pote est toujours remis dans les limites.
export function propre(l) { const o = l && typeof l === 'object' ? l : {}, D = DEFAUT; return { s: ent(o.s, 0, 1, D.s), v: ent(o.v, 0, VISAGES.length - 1, D.v), p: ent(o.p, 0, PEAUX.length - 1, D.p), c: ent(o.c, 0, COIFFURES.length - 1, D.c), cc: ent(o.cc, 0, CHEVEUX.length - 1, D.cc), b: ent(o.b, 0, BARBES.length - 1, D.b), y: ent(o.y, 0, YEUX.length - 1, D.y), t: ent(o.t, 160, 200, D.t), g: ent(o.g, 0, 4, D.g), n: ent(o.n, 1, 99, D.n), m: String(o.m ?? '').replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 12).toUpperCase(), k: ent(o.k, 0, CHAUSSURES.length - 1, D.k), ml: ent(o.ml, 0, 1, D.ml), o: ent(o.o, 0, 1, D.o), a: ent(o.a, 0, ACCESSOIRES.length - 1, D.a), ta: ent(o.ta, 0, TATOUAGES.length - 1, D.ta) }; }
const NOMS = ['ROSSI', 'DIALLO', 'MARTIN', 'SILVA', 'KONE', 'BERNARD', 'NOVAK', 'LOPEZ', 'TRAORE', 'MEYER', 'PETIT', 'COSTA', 'BENALI', 'MOREAU', 'JANSEN', 'OKAFOR', 'GARCIA', 'ROUX', 'SATO', 'CAMARA'];
// Joueur de l'ordinateur : apparence tirée d'une graine, donc la même chez tout le monde.
export function hasard(g, poste = 0) { let a = 2166136261; for (const c of String(g)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); const r = n => { a = Math.imul(a ^ a >>> 15, 2246822519) + 0x9e3779b9 | 0; return ((a ^ a >>> 13) >>> 0) % n; }; r(9); r(9); const E = String(g).slice(0, -1); let eq = 7; for (const c of E) eq = (eq * 31 + c.charCodeAt(0)) >>> 0; const libre = typeof g === 'number', p = libre ? r(8) : (eq + [0, 5, 2, 7, 4][poste % 5]) % 8, s = 0, vis = libre ? r(10) : (eq + poste * 3) % 10; return { s, v: vis, p, c: p > 4 ? [1, 5, 18, 7, 16, 3, 19, 2, 20, 11][libre ? r(10) : (poste * 3 + eq) % 10] : [4, 2, 13, 1, 16, 14, 3, 11, 17, 12, 15][libre ? r(11) : (poste * 3 + eq) % 11], cc: p > 3 ? r(7) ? 0 : 4 : [0, 1, 1, 2, 3, 2, 5][r(7)], b: [0, 2, 1, 3, 0, 1, 0, 4][libre ? r(8) : (eq + poste) % 8], y: p > 3 ? 0 : r(5), t: (s ? 166 : 174) + r(s ? 12 : 18) + (poste === 0 ? 5 : 0), g: 1 + r(3), n: poste ? [0, 9, 4, 11, 8][poste] : 1, m: NOMS[r(NOMS.length)], k: r(8), ml: r(4) === 0 ? 1 : 0, a: [0, 0, 1, 0][r(4)], ta: [0, 0, 0, 1, 2, 3][r(6)], o: 0 }; }
// --- Visages : tous partent du même visage naturel, avec des proportions d'une vraie équipe.
// mâchoire, joues, nez large, nez long, menton, sourcils, lèvres, largeur, écart des yeux, hauteur des sourcils, bouche, oreilles
const F = [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [.07, -.2, .22, -.2, .3, .6, .1, .01, .4, -.5, .1, .2], [-.06, -.35, -.2, .5, .1, 0, -.3, -.045, -.5, .4, -.1, 0], [.02, .3, .2, -.5, -.5, -.2, .6, .02, .5, .6, .02, .5], [.05, -.7, .05, .9, .5, .9, -.3, 0, -.4, -.7, .08, .6], [-.05, -.3, -.1, .6, .9, .3, .2, -.03, 0, .2, -.06, .9],
  [-.05, .1, -.15, -.4, -.4, -.4, .5, -.01, .3, .7, -.08, -.4], [.08, -.8, -.18, .3, .7, .7, -.4, -.025, -.2, -.4, .12, 0], [.05, -.1, .34, .2, 0, .4, .8, .025, .8, 0, .16, .3], [-.03, -.5, .1, .9, 1.1, .1, 0, -.04, -.6, .5, 0, .4]];
function traits(p, i, R, f, peau) {
  const x = p[i] / R.l, y = (p[i + 1] - R.y) / .1, z = (p[i + 2] - R.z) / R.p; if (y < -1.6) return; const G = (a, b, c, r) => Math.exp(-((Math.abs(x) - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) / (r * r)), nez = G(.0, -.3, 1.08, .26), levre = G(0, -.62, .98, .2), ep = peau > 4 ? .35 : 0;
  // Joues creusées et mâchoire resserrée pour tous les hommes : un visage un peu plus fin, sans perdre le naturel.
  const af = R.l > .077 ? .3 : 0, creux = af * G(.60, -.56, .62, .34), pom = af * G(.66, -.16, .66, .22), bas = ss(-.15, -.75, y) * (1 - ss(-1.05, -1.5, y)), dx = f[7] * ss(-1.3, -.9, y) + f[0] * bas * ss(.35, .7, Math.abs(x)) + (f[2] + ep * .5) * G(.16, -.38, .95, .2); p[i] *= 1 + dx - af * (.03 * ss(-1.3, -.9, y) + .115 * ss(-.28, -.85, y) * (1 - ss(-1.0, -1.55, y)) * ss(.25, .7, Math.abs(x))); p[i] -= Math.sign(x) * (creux * .0058 - pom * .0012); p[i + 2] += pom * .0015 - creux * .0035; const jo = f[1] * G(.62, -.42, .55, .38); p[i] += Math.sign(x) * jo * .007; p[i + 2] += jo * .004 + (f[3] * .007 - ep * .004) * nez + (f[6] + ep * 1.4) * .0035 * levre + f[5] * .0035 * G(.35, .24, .9, .24); p[i + 1] -= f[3] * .004 * nez + f[4] * .008 * ss(-.6, -1.02, y) * (1 - ss(-1.1, -1.45, y)) * ss(.0, .5, z); p[i + 2] += f[4] * .004 * G(0, -1, .8, .35);
  const sx = Math.sign(x); p[i] += sx * (f[8] * .0028 * G(.42, .02, .85, .34) + f[11] * .005 * ss(.96, 1.15, Math.abs(x)) * (1 - ss(.35, .5, Math.abs(y + .1)))) + p[i] * f[10] * G(.2, -.63, .95, .24); p[i + 1] += f[9] * .0035 * G(.4, .26, .9, .2);
}
// --- Chargement
let INFOS = null; const M = {}, TX = {}; export const pret = () => !!INFOS && !!M.m && !!M.f && !!TX.peau_m;
let en = null; export const charge = () => en ??= (async () => { const noms = ['peau_m', 'relief_m', 'cheveux_m', 'peau_f', 'relief_f', 'cheveux_f', 'oeil', 'oeil_m', 'visage_m'], [i, m, f, ...t] = await Promise.all([octets('modeles/pro.json'), modele('modeles/pro_m.geo'), modele('modeles/pro_f.geo'), ...noms.map(n => texture(`persos/pro_${n}.webp`, { srgb: /peau|oeil|visage/.test(n) }))]); INFOS = JSON.parse(new TextDecoder().decode(i)); M.m = m; M.f = f; noms.forEach((n, k) => { TX[n] = t[k]; }); })().catch(e => { en = null; throw e; });
export const os = l => INFOS[l.s ? 'f' : 'm'].os;
export const echelle = l => l.t / (l.s ? 166 : 177);
// --- Corps assemblé : une seule maille, chaque sommet porte sa matière (peau 0, maillot 1, short 2, chaussettes 3, chaussures 4, yeux 5, cheveux 6, poils 7, gants 8, bords 9, manches 10)
const geos = new Map(); function corps(l, gk, q) {
  const k = [l.s, l.v, l.c, l.b > 1 ? l.b : 0, l.g, gk || l.ml ? 1 : 0, gk ? 1 : 0, l.p > 4 ? 1 : 0, q ? 1 : 0].join(); let G = geos.get(k); if (G) { geos.delete(k); geos.set(k, G); return G; }
  const S = l.s ? 'f' : 'm', A = M[S], R = INFOS[S].tete, L = [], suf = q ? '' : '_p', aj = (n, z, o = {}) => { const g = A[n + suf] || (q ? null : null); if (g) L.push({ g, z, ...o }); }, b = (l.g - 2) * .5, ma = Math.max(0, b), [C, fil] = (COIFFURES[l.c][1] || '').split('+'), va = COIFFURES[l.c][4];
  aj('tete', 0, { tete: 1 }); if (INFOS[S].atlas && (gk || l.ml)) aj('manches', 10, { gr: 1 }); else aj('bras', gk || l.ml ? 10 : 0, { e: gk || l.ml ? .009 : 0, gr: 1 }); aj('mains', gk ? 8 : 0, { e: gk ? .006 : 0 }); aj('jambes', 0, { gr: .8 }); aj('maillot', 1, { gr: 1 }); aj('maillot_dos', 1, { gr: 1, dos: 1 }); aj('bords', 9, { gr: 1 }); aj('short', 2, { gr: .8 }); aj('chaussettes', 3, { gr: .7 }); aj('chaussures', 4); aj('yeux', 5, { tete: 1 }); aj('cils', 7, { tete: 1 }); aj('sourcils', 7, { tete: 1 });
  if (C) { const autre = C.startsWith('pack:') && C[5] !== S; if (autre) { const B = M[C[5]]['c_pack' + suf], r = INFOS[C[5]].tete; L.push({ g: B, z: 6, pack: 1, tete: 1, de: r, va }); } else aj(C.startsWith('pack:') ? 'c_pack' : 'c_' + C, 6, { tete: 1, pack: C.startsWith('pack:'), va }); if (fil) aj('c_f_' + fil, 6, { tete: 1, dos: 1 }); }
  if (l.b >= 2 && q) L.push({ g: A.tete, z: 6, barbe: l.b, tete: 1 });
  let n = 0, t = 0; for (const o of L) { n += o.g.attributes.position.count; t += o.g.index.count; } const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), Z = new Float32Array(n), I = new Uint8Array(n * 4), W = new Uint8Array(n * 4), X = new Uint32Array(t); let v = 0, x = 0;
  for (const o of L) {
    const a = o.g.attributes, m = a.position.count, p = a.position.array, no = a.normal.array; P.set(p, v * 3); N.set(no, v * 3); U.set(a.uv.array, v * 2); I.set(a.skinIndex.array, v * 4); W.set(a.skinWeight.array, v * 4); Z.fill(o.z + (o.pack ? .25 : 0) + (o.dos ? .5 : 0), v, v + m); const ga = new Uint8Array(m).fill(1);
    for (let i = 0; i < m; i++) { const j = (v + i) * 3; if (o.de) { const r = o.de; P[j] *= R.l / r.l * 1.02; P[j + 1] = R.y + (P[j + 1] - r.y) * (R.h - R.y) / (r.h - r.y); P[j + 2] = R.z + (P[j + 2] - r.z) * R.p / r.p; }
      if (o.va === 3) { const y = R.y - .088; if (P[j + 1] < y) P[j + 1] = y + (P[j + 1] - y) * .16; } else if (o.va) { const c = [0, R.y + .03, R.z], a = [R.l, R.h - R.y - .03, R.p], d = [0, 1, 2].map(k => P[j + k] - c[k]), s = Math.hypot(d[0] / a[0], d[1] / a[1], d[2] / a[2]), e = s > 1.02 ? (1.02 + (s - 1.02) * (o.va === 1 ? .48 : .66)) / s : 1; for (let k = 0; k < 3; k++) P[j + k] = c[k] + d[k] * e; if (o.va === 2) { const h = ss(.5, 1.5, (P[j + 1] - R.y) / .1); P[j + 2] -= h * .016; } }
      if (o.barbe) { const f = poils(P[j] / R.l, (P[j + 1] - R.y) / .1, (P[j + 2] - R.z) / R.p, o.barbe); ga[i] = f > .15 ? 1 : 0; const e = .0045 * ss(.1, .7, f) * (o.barbe === 2 ? 1.1 : .9) - .0008; for (let c = 0; c < 3; c++) P[j + c] += N[j + c] * e; }
      let e = o.e || 0; if (o.gr) { const y = P[j + 1], pg = INFOS[S].os, h = pg[P[j] > 0 ? 13 : 21], lim = o.z === 0 || o.z === 10 ? y > .9 ? ss(.0, .1, Math.hypot(P[j] - h[0], y - h[1], P[j + 2] - h[2])) : 1 : (o.z === 1 || o.z === 9) && y > 1.3 ? ss(.09, .18, Math.hypot(P[j], P[j + 2] - pg[7][2])) : 1; e += lim * b * .011 * o.gr + (o.z === 1 || o.z === 9 ? ma * .006 * ss(1.1, 1.35, y) + Math.min(0, b) * .004 : 0); } if (e) for (let c = 0; c < 3; c++) P[j + c] += N[j + c] * e * (c === 1 && o.z < 3 && o.z > 0 ? .2 : 1);
      if (o.tete) traits(P, j, R, F[l.v], l.p); }
    const ix = o.g.index.array; for (let i = 0; i < ix.length; i += 3) { if (o.barbe && !(ga[ix[i]] && ga[ix[i + 1]] && ga[ix[i + 2]])) continue; X[x++] = ix[i] + v; X[x++] = ix[i + 1] + v; X[x++] = ix[i + 2] + v; } v += m;
  }
  G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 3)); G.setAttribute('uv', new T.BufferAttribute(U, 2)); G.setAttribute('aZ', new T.BufferAttribute(Z, 1)); G.setAttribute('skinIndex', new T.BufferAttribute(I, 4)); G.setAttribute('skinWeight', new T.BufferAttribute(W, 4, true)); G.setIndex(new T.BufferAttribute(X.slice(0, x), 1)); G.name = 'pro:' + k; geos.set(k, G); if (geos.size > 24) { const [a, g] = geos.entries().next().value; g.dispose(); geos.delete(a); } return G;
}
// Zone de barbe : 2 courte, 3 bouc, 4 moustache. Même dessin que dans la carte graphique.
function poils(x, y, z, b) { const X = Math.abs(x), lev = 1 - ss(.9, 1.25, Math.hypot(X / .36, (y + .63) / .085)), mou = ss(.42, .34, X) * (1 - ss(-.015, .02, Math.abs(y + .487 + .28 * X * X) - .05 * (1 - 3 * X * X))) * ss(.6, .7, z), ligne = -.1 + (-.62 + .1) * ss(.3, .72, z), joue = ss(ligne + .06, ligne - .06, y) * ss(.12, .26, z) * ss(-1.22, -1.05, y), men = ss(.36, .28, X) * ss(-.66, -.72, y) * ss(.35, .5, z) * ss(-1.22, -1.05, y), con = ss(.46, .4, X) * ss(.3, .36, X) * ss(.6, .7, z) * ss(-.8, -.7, y) * (1 - ss(-.47, -.43, y)); return (b === 2 ? Math.max(joue, mou, men, con) : b === 3 ? Math.max(mou, men, con) : mou) * (1 - lev); }
// --- Tenue dessinée : devant à gauche, dos à droite. Motif, écusson, numéro et nom.
export function dessine(g, w, h, k, l, gk) {
  const W2 = w / 2, m = h / 512, [c1, c2] = gk ? [k.gk || '#e6c21a', '#15181f'] : [k.c1, k.c2]; for (const dos of [0, 1]) { g.save(); g.translate(dos * W2, 0); g.beginPath(); g.rect(0, 0, W2, h); g.clip(); g.fillStyle = c1; g.fillRect(0, 0, W2, h); g.fillStyle = c2; const X = W2 / 2;
    if (!gk) switch (k.motif % 6) { case 1: for (let i = -6; i < 7; i += 2) g.fillRect(X + (i - .5) * 34 * m, 0, 34 * m, h); break; case 2: g.save(); g.translate(X, h * .5); g.rotate(-.62 * (dos ? -1 : 1)); g.fillRect(-h, -30 * m, h * 2, 60 * m); g.restore(); break; case 3: for (let y = 60; y < 520; y += 76) g.fillRect(0, y * m, W2, 38 * m); break; case 4: g.globalAlpha = .9; g.fillRect(dos ? 0 : X, 0, X, h); g.globalAlpha = 1; break; case 5: g.globalAlpha = .28; for (let y = -500; y < 600; y += 44) { g.beginPath(); g.moveTo(0, y * m); g.lineTo(X, (y + 150) * m); g.lineTo(W2, y * m); g.lineTo(W2, (y + 14) * m); g.lineTo(X, (y + 164) * m); g.lineTo(0, (y + 14) * m); g.fill(); } g.globalAlpha = 1; break; }
    // Tissu ton sur ton : fines lignes en biais, à peine visibles, comme sur un vrai maillot.
    g.save(); g.globalAlpha = .07; g.strokeStyle = '#000'; g.lineWidth = 5 * m; for (let i = -40; i < 80; i++) { g.beginPath(); g.moveTo(i * 14 * m, 0); g.lineTo(i * 14 * m + h * .35, h * .5); g.lineTo(i * 14 * m, h); g.stroke(); } g.restore();
    if (dos && !gk && [1, 3].includes(k.motif % 6)) { g.fillStyle = c1; g.beginPath(); g.roundRect(X - 104 * m, 128 * m, 208 * m, 236 * m, 14 * m); g.fill(); }
    const lum = c => { const q = new T.Color(c); return q.r * .3 + q.g * .59 + q.b * .11; }, enc = lum(c1) > .32 ? '#11151f' : '#ffffff', con = lum(c1) > .32 ? '#ffffff' : '#0c1020', txt = (t, x, y, s, e) => { g.font = `800 ${s * m}px "Barlow Condensed",Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = e * m; g.strokeStyle = con; if (k.motif && !gk) g.strokeText(t, x, y); g.fillStyle = enc; g.fillText(t, x, y); };
    if (dos) { if (l.m) { const s = Math.min(44, 300 / Math.max(5, l.m.length) * 1.15); txt(l.m, X, 158 * m, s, 7); } txt(String(l.n), X, 268 * m, 176, 12); } else { txt(String(l.n), X - 42 * m, 176 * m, 46, 6); txt('CITY 5', X, 252 * m, l.s ? 38 : 50, 7); const ex = X + 44 * m, ey = 172 * m, r = 21 * m; if (k.logo?.complete && k.logo.naturalWidth) g.drawImage(k.logo, ex - r * 1.15, ey - r * 1.2, r * 2.3, r * 2.4); else { g.beginPath(); g.moveTo(ex - r * .8, ey - r); g.lineTo(ex + r * .8, ey - r); g.lineTo(ex + r * .8, ey + r * .2); g.quadraticCurveTo(ex + r * .6, ey + r, ex, ey + r * 1.2); g.quadraticCurveTo(ex - r * .6, ey + r, ex - r * .8, ey + r * .2); g.fillStyle = con; g.fill(); g.lineWidth = 3 * m; g.strokeStyle = enc; g.stroke(); } }
    g.restore(); }
}
// Numéro du short, en blanc sur noir : la couleur vient de la tenue.
const NUM = new Map(); function numero(n) { let t = NUM.get(n); if (!t) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.font = '800 118px "Barlow Condensed",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 64, 68); t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; NUM.set(n, t); } return t; }
const lin = h => new T.Color(h), FRAG = `
varying vec3 vR;varying vec2 vU;varying float vZ;uniform sampler2D uKit,uOeil,uChev,uCils;uniform vec3 uTon,uCheveu,uYeux,uC1,uC2,uShort,uBas,uShoe,uGant,uSourcil;uniform vec4 uTete,uMail;uniform vec3 uPoil;uniform float uMeche,uGarde,uVis2;uniform vec2 uAcc;uniform sampler2D uVis,uNum;
float gZ,gR,gH;
float ha(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float no(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(ha(i),ha(i+vec3(1,0,0)),f.x),mix(ha(i+vec3(0,1,0)),ha(i+vec3(1,1,0)),f.x),f.y),mix(mix(ha(i+vec3(0,0,1)),ha(i+vec3(1,0,1)),f.x),mix(ha(i+vec3(0,1,1)),ha(i+vec3(1,1,1)),f.x),f.y),f.z);}
${GLSL}
#if defined(ATLAS) && !defined(LEGER)
// Plis du tissu : tirés en biais des aisselles vers la taille, serrés au-dessus du short et au creux des manches.
float cret(float n,float d){n=n*2.-1.;return 1.-sqrt(n*n+d);}
float plis(vec3 p){float X=sqrt(p.x*p.x+.0025);if(gZ>1.5&&gZ<2.5){float a=no(vec3(p.x*13.+p.y*5.,p.y*4.5,p.z*13.)+3.),b=no(vec3(p.x*30.-p.y*12.,p.y*9.,p.z*30.));return cret(a,.02)*.011+cret(b,.03)*.0035;}
float h=p.y-uMail.x,br=smoothstep(.17,.25,X),ba=1.-smoothstep(.0,.30,h),ai=1.-smoothstep(.05,.24,length(vec2(X-.17,(h-.34)*.8)));vec3 w=p+.02*vec3(no(p*9.),no(p*9.+5.),no(p*9.+11.));
float a=cret(no(vec3(w.x*12.+h*7.*p.x/X,h*5.-X*7.+p.x*9.,w.z*13.)),.018),b=cret(no(vec3(w.x*11.,w.y*26.+X*14.+p.x*8.,w.z*11.)+9.),.03),c=cret(no(vec3(w.x*34.,w.y*16.,w.z*34.)),.04),m=cret(no(vec3(X*30.,w.y*9.,w.z*13.)+2.),.03);
return mix(a*(.007+.011*max(ai,ba*.7))+b*ba*.011+c*.003,m*.0065+c*.002,br);}
float maille(vec3 p){vec2 t=vec2(p.x+p.z,p.y)*1150.;float f=1.-smoothstep(.3,.9,max(fwidth(t.x),fwidth(t.y)));return f>0.?f*(.5+.5*sin(t.x)*sin(t.y)):0.;}
#endif
float rel(vec3 p){
#if defined(ATLAS) && !defined(LEGER)
if(gZ<2.5||gZ>9.5)return plis(p);
#endif
if(gZ>5.5&&gZ<6.5)return gH*.0016+no(p*170.)*.0012+no(p*vec3(420.,60.,60.))*.0006;if(gZ>3.5&&gZ<4.5)return no(p*300.)*.00018;if(gZ>2.5&&gZ<3.5)return no(vec3(p.x*18.,p.y*60.,p.z*18.))*.0022;
float bas=1.-smoothstep(0.,.35,p.y-uMail.w),n1=no(vec3(p.x*17.+p.y*9.,p.y*6.,p.z*17.)),n2=no(vec3(p.x*34.-p.y*16.,p.y*13.,p.z*34.)+7.);n1=n1*2.-1.;n2=n2*2.-1.;return (1.-sqrt(n1*n1+.012))*.0105*(.5+.5*bas)+(1.-sqrt(n2*n2+.02))*.004+no(p*900.)*.00012;}
float barbe(vec3 q,float b){float X=abs(q.x),y=q.y,z=q.z,g=(no(q*vec3(9.,9.,9.))-.5)*.10,lev=1.-smoothstep(.8,1.3,length(vec2(X/.36,(y+.63)/.085)));
float mo=(1.-smoothstep(.26,.44,X))*(1.-smoothstep(-.03,.035,abs(y+.492+.42*X*X+g*.15)-.052*(1.-1.6*X*X)))*smoothstep(.55,.7,z)*(.72+.28*smoothstep(0.,.05,X)),li=-.13-.50*smoothstep(.3,.75,z)+g,jo=(1.-smoothstep(li-.16,li+.10,y))*smoothstep(.08,.30,z)*smoothstep(-1.3,-1.02,y),me=(1.-smoothstep(.20,.40,X+g*.4))*(1.-smoothstep(-.78,-.66,y))*smoothstep(.35,.5,z)*smoothstep(-1.25,-1.02,y),co=(1.-smoothstep(.36,.47,X))*smoothstep(.27,.37,X)*smoothstep(.6,.7,z)*smoothstep(-.85,-.7,y)*(1.-smoothstep(-.54,-.44,y))*.8;float r=b<2.5?max(max(jo,mo),max(me,co)):b<3.5?max(mo,max(me,co)):mo;return r*(1.-lev);}
`, CORPS = `
gZ=floor(vZ+.1);bool pk=fract(vZ+.1)>.2;gR=.6;gH=0.;vec3 q=vec3(vR.x/uTete.z,(vR.y-uTete.x)/.1,(vR.z-uTete.y)/uTete.w);vec3 co;
if(gZ<.5){
#if defined(ATLAS) && !defined(LEGER)
co=(vR.y>1.3&&abs(vR.x)<.14?texture2D(uVis,vec2(vU.x*2.-1.,vU.y/.33)).rgb:texture2D(map,vU).rgb)*uTon;
#else
co=texture2D(map,vU).rgb*uTon;
#endif
gR=.52;
#ifndef LEGER
float gr=no(vR*900.);gR+=.1*gr-.08*smoothstep(.3,.9,q.y)*step(-1.4,q.y);co*=.95+.1*no(vR*55.+uVis2*7.);
if(uVis2>.5&&q.y>-1.4){float ta=no(vR*620.+uVis2*13.),ro=smoothstep(.75,.2,length(vec2(abs(q.x)-.45,(q.y+.35)*1.2)));co*=mix(vec3(1.),vec3(1.05,.95,.93),ro*fract(uVis2*.37));if(uVis2==2.||uVis2==6.)co*=1.-.16*smoothstep(.62,.85,ta)*smoothstep(.95,.35,length(vec2(q.x,(q.y+.22)*1.9)))*step(.3,q.z);}
#endif
#ifdef ATLAS
// Bras : t va du coude (0) à la main (1), ou de l'épaule au coude dans la manche.
if(vR.y<1.4&&abs(vR.x)>.2){vec3 p=vec3(abs(vR.x),vR.yz),A=vec3(.3341,1.2432,-.0139),D=vec3(.0945,-.1217,.1305);float t=dot(p-A,D)/dot(D,D);
#ifndef LEGER
if((vR.x>0.?uAcc.y==1.||uAcc.y==3.:uAcc.y>1.5)&&t<.80){vec3 w=p*vec3(1.,1.,1.)+.012*vec3(no(p*38.),no(p*38.+4.),no(p*38.+9.));float n=no(w*34.),n2=no(w*72.+3.),f=max(fwidth(n)*1.5,.02),e=1.-smoothstep(.035,.035+f,abs(fract(n*4.)-.5)*.5);e=max(e,smoothstep(.60,.60+f*2.,n)*(.55+.45*step(.5,fract((p.x-p.y)*160.))));e=max(e,smoothstep(.70,.74,n2)*.8);float an=step(.70,t)*step(t,.735)+step(.755,t)*step(t,.77);e=max(e*step(t,.69),an);co=mix(co,co*.22+vec3(.004,.008,.012),e*.82);}
#endif
if((uAcc.x==1.||uAcc.x==3.)&&t>.80&&t<.97){float c=abs(t-.885)/.085;co=mix(uC2,uC1,step(.55,abs(t-.885)/.085*.9))*(.82+.18*smoothstep(1.,.7,c));gR=.9;}}
#endif
if(q.y>-1.45){if(uPoil.x>0.){float h=cheveu(q)+(no(vec3(vR.x*1100.,vR.y*160.,vR.z*1100.))-.5)*.10+(no(vR*90.)-.5)*.05;float d=uPoil.x*smoothstep(-.05,.13,h)*mix(uPoil.z,1.,smoothstep(.15,.75,q.y));co=mix(co,uCheveu*.8+co*.06,d*.93);gR=mix(gR,.75,d);}if(uPoil.y>.5){float b=uPoil.y<1.5?barbe(q,2.)*.42:barbe(q,uPoil.y)*.9;float po=no(vec3(vR.x*1500.,vR.y*420.+no(vR*200.)*3.,vR.z*1500.)),pq=no(vec3(vR.x*2600.,vR.y*900.,vR.z*2600.)+5.);b=smoothstep(.02,.95,b*(.62+.5*po+.25*pq));co=mix(co,uSourcil*(.55+.5*po),clamp(b,0.,1.)*.9);gR=mix(gR,.8,b);}}}
#ifdef ATLAS
else if(gZ<1.5){bool ar=fract(vZ+.1)>.4;vec2 k=vec2(ar?.75-vR.x/1.68:.25+vR.x/1.68,(vR.y-uMail.x)/uMail.y);k.x=ar?clamp(k.x,.502,.998):clamp(k.x,.002,.498);co=texture2D(uKit,k).rgb;vec3 a=vec3(abs(vR.x),vR.yz);float zc=abs(a.z+.018),s=a.x>.18?.817*(a.x-.1824)+.576*(a.y-1.4584):a.y-1.4584-(.1824-a.x)*.30+.012,ep=step(-.005,s)*step(.085,a.x);
vec3 cb=uGarde>.5?vec3(.02):uC2;co=mix(co,cb,ep*(1.-smoothstep(.0125,.0135,zc)));co=mix(co,cb,ep*smoothstep(.0175,.0185,zc)*(1.-smoothstep(.0215,.0225,zc)));
float fl=step(a.x,.24)*step(a.y,1.33)*step(.09,a.x),fz=abs(a.z-.012);co=mix(co,cb,fl*(1.-smoothstep(.030,.0315,fz)));co*=1.-.35*fl*(1.-smoothstep(.0,.0016,abs(fz-.0345)));
if(uAcc.x>1.5&&vR.x>.18){float t=dot(a-vec3(.1824,1.4584,-.02),vec3(.1517,-.2152,.006))/.0694;if(t>.30&&t<.56){co=mix(vec3(.95,.75,.05),vec3(.02),step(.105,abs(t-.43)));}}
co*=texture2D(map,vU).r;gR=.8;}
else if(gZ<2.5){vec3 cs=uC1;if(dot(abs(uShort-uC1),vec3(1.))<.15)cs=uC2;if(uGarde>.5)cs=vec3(.9,.7,.05);co=uShort;float fz=abs(vR.z-.012),fl=step(.13,abs(vR.x));co=mix(co,cs,fl*(1.-smoothstep(.016,.0172,fz)));co=mix(co,cs,fl*smoothstep(.0205,.0215,fz)*(1.-smoothstep(.0245,.0255,fz)));
float yb=vR.y-.5434;co*=1.-.3*(1.-smoothstep(.0,.0014,abs(yb-.026)))*step(0.,yb);vec2 n=vec2((vR.x-.115)/.085+.5,(.665-vR.y)/.085+.5);if(vR.z>0.&&n.x>0.&&n.x<1.&&n.y>0.&&n.y<1.)co=mix(co,cs,texture2D(uNum,n).r);co*=sqrt(texture2D(map,vU).r);gR=.8;}
else if(gZ<3.5){co=mix(uBas,uC2,step(uMail.w-.035,vR.y)*step(vR.y,uMail.w-.018));co=mix(co,uC2,step(uMail.w-.050,vR.y)*step(vR.y,uMail.w-.043));float xl=abs(vR.x)-.128,an=atan(xl,vR.z-.008)*34.,fw=fwidth(an);co*=(.93+.10*sin(an)*(1.-smoothstep(.8,2.2,fw)))*(.94+.12*no(vec3(vR.x*260.,vR.y*900.,vR.z*260.)));co*=1.-.12*step(vR.y,.17)*(.5+.5*sin(vR.y*900.));co*=texture2D(map,vU).r;gR=.9;}
else if(gZ<4.5){vec3 t=texture2D(map,vU).rgb;float l=dot(t,vec3(.333));float cu=1.-smoothstep(.16,.34,l);vec3 dt=dot(uShoe,vec3(.333))<.05?vec3(.75):vec3(.03);co=mix(dt*(.35+l),uShoe*(.50+4.2*l),cu);co=mix(co,vec3(.02),step(vR.y,.014)*.8);gR=mix(.5,.30,cu);}
#endif
else if(gZ<1.5){bool ar=vU.x>1.;float x=ar?vU.x-2.:vU.x;vec2 k=vec2(ar?.75-x/1.68:.25+x/1.68,(vU.y-uMail.x)/uMail.y);k.x=ar?clamp(k.x,.502,.998):clamp(k.x,.002,.498);co=texture2D(uKit,k).rgb;gR=.78;}
else if(gZ<2.5){co=uShort;float x=vU.x>1.?vU.x-2.:vU.x;gR=.78;co=mix(co,uC2,step(abs(vU.y-uMail.z-.012),.006));}
else if(gZ<3.5){co=mix(uBas,uC2,step(.80,vU.y)*step(vU.y,.9));gR=.85;
#ifndef LEGER
co*=.9+.1*sin(vU.x*90.);
#endif
}
else if(gZ<4.5){float u=abs(vU.x-.5),t=vU.y;co=uShoe*.8;gR=.42;float se=smoothstep(.335,.345,u);float ba=smoothstep(.02,.012,abs(t-.50-(u-.25)*.55)-.022)*step(.14,u)*(1.-se);co=mix(co,uShoe.g>.5&&uShoe.r>.5?vec3(.02):vec3(.9),ba);float la=step(u,.055)*step(.36,t)*step(t,.64);co=mix(co,co*.45,la);co=mix(co,vec3(.85),la*step(.55,fract(t*26.)));co=mix(co,vec3(.03),step(t,.30)*step(u,.1));co=mix(co,vec3(.06,.065,.07),se);gR=mix(gR,.6,max(se,la));}
else if(gZ<5.5){vec4 e=texture2D(uOeil,vU);float d=length(vU-.5),ir=1.-smoothstep(.095,.108,d);
#ifdef ATLAS
float lu=dot(e.rgb,vec3(.4,.4,.2));co=mix(mix(vec3(dot(e.rgb,vec3(.25,.6,.15))),e.rgb,.35)*1.9*smoothstep(.34,.16,d),uYeux*(lu*9.+.05),ir);gR=.06;
#else
float lu=dot(e.rgb,vec3(.4,.4,.2));vec3 c=uYeux*(lu*5.+.12);co=mix(vec3(.60,.57,.54)*smoothstep(.42,.1,d),d<.045?vec3(.004):c,ir);gR=.08;
#endif
}
else if(gZ<6.5&&pk&&uMeche>.5){vec4 h=texture2D(uChev,vU);float al=clamp((h.a-.36)/max(fwidth(h.a),.02)+.5,0.,1.);if(al<.02)discard;diffuseColor.a=al;co=uCheveu*(.35+1.3*h.b);gR=.68;}
else if(gZ<6.5){if(!pk){float al=smoothstep(-.035,.05,cheveu(q)+(no(vec3(vR.x*900.,vR.y*120.,vR.z*900.))-.5)*.07);if(al<.02)discard;diffuseColor.a=al;}co=uCheveu;bool fi=fract(vZ+.1)>.5;float s=pk&&!fi?0.:no(vec3(vU.x*70.,vU.y*3.,1.));co*=.6+.55*s+.35*no(vR*60.);gR=pk?.5:.82;gH=s;if(uTete.w<0.)gR=.9;}

#ifdef ATLAS
else if(gZ<7.5){if(texture2D(uCils,vU).a<.45)discard;co=vec3(.012,.009,.007);gR=.9;}
#endif
else if(gZ<7.5){co=uSourcil*.75+uTon*vec3(.51,.215,.135)*.16;gR=.8;}
else if(gZ<8.5){co=uGant;gR=.7;}
else if(gZ<9.5){co=uC2;gR=.75;}
else{co=uC1;gR=.78;
#ifdef ATLAS
co*=texture2D(map,vU).r;
#endif
}
#if defined(ATLAS) && !defined(LEGER)
if((gZ>.5&&gZ<2.5)||gZ>9.5){float f=plis(vR);co*=.76+min(.3,f*24.);float ma=maille(vR);co*=1.-.07*ma;gR=clamp(gR-.06+.1*no(vR*40.)+.1*ma,0.,1.);}
#endif
diffuseColor.rgb=co;`, RELIEF = `
#ifdef ATLAS
if(gZ<4.5||(gZ>8.5)){
#else
if(gZ<.5){
#endif
#ifndef LEGER
vec3 mN=texture2D(normalMap,vU).xyz*2.-1.;mN.xy*=gZ>.5&&gZ<2.5?.6:.9;normal=normalize(tbn*mN);
#endif
}
#ifndef LEGER
else if(gZ<6.5&&gZ>5.5&&fract(vZ+.1)>.2&&fract(vZ+.1)<.5){vec3 mN=texture2D(uChev,vU).xyz*2.-1.;if(uMeche>.5)mN.z=sqrt(max(.1,1.-dot(mN.xy,mN.xy)));normal=normalize(tbn*mN);}
else if(gZ<5.5&&gZ>4.5){}
#ifndef ATLAS
else
#endif
#ifdef ATLAS
if((gZ>.5&&gZ<2.5)||(gZ>4.5&&gZ<8.5&&!(gZ<5.5)&&!(gZ<6.5&&fract(vZ+.1)>.2))||gZ>9.5)
#endif
{vec3 p=vR,g0=vec3(0.);float e=.0012,H=rel(p);g0=(vec3(rel(p+vec3(e,0,0)),rel(p+vec3(0,e,0)),rel(p+vec3(0,0,e)))-H)/e;
vec3 vS=dFdx(-vViewPosition),vT=dFdy(-vViewPosition);vec3 r1=cross(vT,normal),r2=cross(normal,vS);float de=dot(vS,r1)*faceDirection;vec3 gd=sign(de)*(dot(g0,dFdx(vR))*r1+dot(g0,dFdy(vR))*r2);normal=normalize(abs(de)*normal-gd);}
#endif
`;
// --- Habille un joueur : matière, corps et os. k = tenue du club { c1, c2, short, bas, motif, logo, gk }
export function matiere(l, k, gk, q) {
  l = propre(l); const S = l.s ? 'f' : 'm', R = INFOS[S].tete, B = INFOS[S].maillot, m = new T.MeshStandardMaterial({ map: TX['peau_' + S], normalMap: q ? TX['relief_' + S] : null, roughness: 1, metalness: 0, side: T.DoubleSide, envMapIntensity: 1, emissive: 0xffffff, emissiveIntensity: 0 }); m.emissive.set(k.lueur || 0xffc24a);
  const cv = document.createElement('canvas'); cv.width = q ? 1024 : 512; cv.height = cv.width / 2; dessine(cv.getContext('2d'), cv.width, cv.height, k, l, gk); const kit = new T.CanvasTexture(cv); kit.colorSpace = T.SRGBColorSpace; kit.flipY = false; kit.anisotropy = 8; if (k.logo && !k.logo.complete) k.logo.addEventListener('load', () => { dessine(cv.getContext('2d'), cv.width, cv.height, k, l, gk); kit.needsUpdate = true; }, { once: true }); const num = numero(l.n), AT = INFOS[S].atlas, sol = INFOS[S].sol || 0, moy = AT ? [.50, .292, .215] : [.51, .215, .135], ton = lin(PEAUX[l.p]), C = COIFFURES[l.c], ch = lin(CHEVEUX[l.cc][1]), c1 = lin(gk ? k.gk || '#e6c21a' : k.c1), c2 = lin(gk ? '#15181f' : k.c2), noir = lin('#14171e');
  const U = { uKit: { value: kit }, uOeil: { value: AT ? TX.oeil_m : TX.oeil }, uCils: { value: TX.cheveux_m }, uVis: { value: TX.visage_m }, uNum: { value: num }, uGarde: { value: gk ? 1 : 0 }, uVis2: { value: l.v }, uAcc: { value: new T.Vector2(l.a, l.ta) }, uMeche: { value: C[1] === 'pack:m' ? 1 : 0 }, uChev: { value: TX['cheveux_' + (C[1]?.[5] && C[1].startsWith('pack') ? C[1][5] : S)] }, uTon: { value: new T.Vector3(ton.r / moy[0], ton.g / moy[1], ton.b / moy[2]) }, uCheveu: { value: ch }, uSourcil: { value: l.cc > 6 ? lin('#2a1d16') : ch.clone().multiplyScalar(.8) }, uYeux: { value: lin(YEUX[l.y][1]) }, uC1: { value: c1 }, uC2: { value: c2 }, uShort: { value: gk ? noir : lin(k.short) }, uBas: { value: gk ? c1 : lin(k.bas) }, uShoe: { value: lin(CHAUSSURES[l.k][1]) }, uGant: { value: lin('#e9ecef') }, uTete: { value: new T.Vector4(R.y, R.z, R.l, R.p) }, uMail: { value: new T.Vector4(B.haut + sol + .05, B.bas - B.haut - .05, INFOS[S].short.bas, AT ? .43 : B.bas - .04) }, uPoil: { value: new T.Vector3(l.c ? C[2] ?? 1 : 0, l.b, l.c === 3 || l.c === 6 ? .68 : C[3] ?? 1) } };
  if (!q) m.defines = { ...m.defines, LEGER: 1 }; if (AT) m.defines = { ...m.defines, ATLAS: 1 }; m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aZ;varying vec3 vR;varying vec2 vU;varying float vZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;vU=uv;vZ=aZ;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG).replace('#include <map_fragment>', CORPS).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', RELIEF).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
if(gZ<.5){}
else{float y=dot(reflectedLight.indirectDiffuse,vec3(.3,.59,.11)),d=dot(diffuseColor.rgb,vec3(.3,.59,.11));reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,diffuseColor.rgb*y/max(d,.003),.7);}`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=step(.5,gZ)*step(gZ,3.5)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.5);'); }; m.customProgramCacheKey = () => 'pro' + (q ? 1 : 0) + (AT ? 'a' : ''); m.alphaToCoverage = true; m.userData.kit = kit; return m;
}
export const geometrie = (l, gk, q) => corps(propre(l), gk, q);
