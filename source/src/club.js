// Mode club : rangs, saisons, joueur et sauvegarde. Aucune dépendance à l'affichage, tout est gardé dans le navigateur.
// Pour renommer un rang, changer `n`. `gift` est la place prévue pour les récompenses, à remplir plus tard.
export const TIERS = [
  { n: 'Bronze', c: ['#f0b27a', '#a8622b', '#5b2f12'], gift: null }, { n: 'Argent', c: ['#ffffff', '#aebaca', '#566273'], gift: null }, { n: 'Or', c: ['#fff2a8', '#f0b21e', '#8a5405'], gift: null }, { n: 'Platine', c: ['#d6fff8', '#3fcfc0', '#0d6b6d'], gift: null },
  { n: 'Diamant', c: ['#d9f0ff', '#3d9bff', '#123f9e'], gift: null }, { n: 'Champion', c: ['#f0d6ff', '#a552f5', '#4a1391'], gift: null }, { n: 'Grand Champion', c: ['#ffd9cf', '#f5443a', '#7d0b1d'], gift: null }, { n: 'Ligue des champions', c: ['#ffffff', '#ffd84a', '#d6457e'], gift: null }];
export const ROM = ['I', 'II', 'III', 'IV'], DIVS = 4, TOP = 84, NB = 6, MOVES = [4, 2, 1, 0, -1, -2];
export const rank = pos => pos >= TOP ? { t: 7, g: 0, d: 0, n: TIERS[7].n, s: '' } : { t: pos / 12 | 0, g: (pos / 4 | 0) % 3, d: pos % 4, n: `${TIERS[pos / 12 | 0].n} ${ROM[(pos / 4 | 0) % 3]}`, s: `division ${ROM[pos % 4]}` };
export const ATTS = [['v', 'Vitesse'], ['t', 'Tir'], ['d', 'Défense'], ['e', 'Endurance'], ['p', 'Pouvoir']], ATT_MAX = 10;
export const COLORS = [['Bleu', 0x1f55c9], ['Rouge', 0xd22c33], ['Vert', 0x1f8f4a], ['Jaune', 0xf0c02c], ['Noir', 0x1d2028], ['Blanc', 0xf2f2f2], ['Ciel', 0x55b4f0], ['Violet', 0x6a35b8], ['Orange', 0xee7a1c], ['Bordeaux', 0x6d1630]];
const int = (v, a, b, d = a) => Number.isFinite(+v) ? Math.min(b, Math.max(a, Math.round(+v))) : d, str = (v, n, d = '') => String(v ?? d).replace(/[\u0000-\u001f]/g, '').trim().slice(0, n) || d, id = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const pick = (l, r = Math.random) => l[r() * l.length | 0], A = ['FC', 'AS', 'Olympique', 'Racing', 'Étoile', 'Union', 'Sporting', 'Dynamo', 'Real', 'Stade'], N = ['Tempête', 'Falaise', 'Canyon', 'Volcan', 'Boréal', 'Mistral', 'Corsaire', 'Granite', 'Mirage', 'Panthère', 'Cobalt', 'Faucon', 'Lagune', 'Météore', 'Tonnerre', 'Ronce', 'Givre', 'Comète', 'Bastion', 'Savane'];
// ---------- Points du joueur ----------
// 3 points au départ, puis 2 par niveau du profil, jusqu'à 10 dans chacun des cinq attributs.
export const pointsPour = niv => Math.min(ATTS.length * ATT_MAX, 3 + 2 * (Math.max(1, niv | 0) - 1));
export function cleanAtts(a, max = ATTS.length * ATT_MAX) { const q = {}; for (const [k] of ATTS) { q[k] = Math.min(max, int(a?.[k], 0, ATT_MAX)); max -= q[k]; } return q; }
export const depense = a => ATTS.reduce((s, [k]) => s + a[k], 0), idJoueur = () => id();
// ---------- Club et saison ----------
const line = (n, c, s) => ({ n, c, s, pts: 0, j: 0, g: 0, d: 0, l: 0, bp: 0, bc: 0 });
function season(c) {
  const used = new Set([c.name]), cols = COLORS.map((_, i) => i).filter(i => i !== c.col); c.T = [line(c.name, c.col, 1)]; for (let i = 1; i < NB; i++) { let n; do n = `${pick(A)} ${pick(N)}`; while (used.has(n)); used.add(n); c.T.push(line(n, cols.splice(Math.random() * cols.length | 0, 1)[0], 0.75 + i * 0.1 + Math.random() * 0.08)); } c.r = 0; c.log = []; return c;
}
export const newClub = (name, col, short) => season({ v: 1, id: id(), name: str(name, 18, 'Mon club'), col, short, pos: 0, best: 0, s: 1, n: 0, w: 0, titles: 0, mem: {}, hist: [] });
export function cleanClub(c) { // vérifie un club reçu d'un pote ou relu depuis la sauvegarde
  if (!c || c.v !== 1 || !c.id || !Array.isArray(c.T) || c.T.length !== NB) return null; const k = COLORS.length - 1; const q = { v: 1, id: str(c.id, 16), name: str(c.name, 18, 'Mon club'), col: int(c.col, 0, k), short: int(c.short, 0, k, 5), pos: int(c.pos, 0, TOP), best: int(c.best, 0, TOP), s: int(c.s, 1, 1e5), n: int(c.n, 0, 1e6), w: int(c.w, 0, 1e6), titles: int(c.titles, 0, 1e5), r: int(c.r, 0, NB - 2), mem: {}, hist: [], log: [] };
  q.T = c.T.map(t => { const o = line(str(t?.n, 24, 'Club'), int(t?.c, 0, k), Number.isFinite(+t?.s) ? Math.min(2, Math.max(0.2, +t.s)) : 1); for (const f of ['pts', 'j', 'g', 'd', 'l', 'bp', 'bc']) o[f] = int(t?.[f], 0, 999); return o; }); q.T[0].n = q.name; q.T[0].c = q.col;
  for (const [i, m] of Object.entries(c.mem || {}).slice(0, 30)) q.mem[str(i, 16)] = { name: str(m?.name, 14, 'Joueur'), lvl: int(m?.lvl, 1, 99), m: int(m?.m, 0, 1e6), g: int(m?.g, 0, 1e6), pd: int(m?.pd, 0, 1e6) }; q.hist = (Array.isArray(c.hist) ? c.hist : []).slice(-8).map(h => ({ s: int(h?.s, 1, 1e5), p: int(h?.p, 0, TOP), c: int(h?.c, 1, NB) })); q.log = (Array.isArray(c.log) ? c.log : []).slice(-NB).map(l => ({ n: str(l?.n, 24), a: int(l?.a, 0, 99), b: int(l?.b, 0, 99) })); return q;
}
// Nom ou couleurs changés par son propriétaire, sans toucher à la saison.
export function rename(c, name, col, short) { c.name = c.T[0].n = str(name, 18, 'Mon club'); c.col = c.T[0].c = col; c.short = short; }
// Calendrier : chaque club rencontre les autres une fois, nous sommes le club 0.
export const pairs = r => { const k = NB - 1, o = [[0, 1 + r % k]], rest = Array.from({ length: k - 1 }, (_, i) => 1 + (r + 1 + i) % k); for (let i = 0; i < rest.length / 2; i++) o.push([rest[i], rest[rest.length - 1 - i]]); return o; };
export const foe = c => c.T[pairs(c.r)[0][1]];
export const level = c => { const L = [[0.86, 0.46, 1.65, 0.8, 0.72, 0.48, 0.12], [0.96, 0.26, 1, 1.5, 1, 1, 0.4], [1.02, 0.15, 0.6, 2.6, 1.18, 1.5, 0.9]], u = Math.min(1.75, Math.max(0, c.pos / TOP * 1.6 + (foe(c).s - 1) * 0.35)), i = Math.min(1, u | 0), o = {}; ['spd', 'think', 'err', 'press', 'gk', 'steal', 'pow'].forEach((k, j) => { o[k] = L[i][j] + (L[i + 1][j] - L[i][j]) * (u - i); }); return o; };
const poisson = m => { let k = 0, p = Math.random(); const e = Math.exp(-m); while (p > e && k < 9) { p *= Math.random(); k++; } return k; };
const put = (a, b, x, y) => { a.j++; b.j++; a.bp += x; a.bc += y; b.bp += y; b.bc += x; if (x === y) { a.pts++; b.pts++; a.d++; b.d++; } else { const [w, l] = x > y ? [a, b] : [b, a]; w.pts += 3; w.g++; l.l++; } };
export const table = c => c.T.map((t, i) => ({ ...t, me: i === 0 })).sort((a, b) => b.pts - a.pts || (b.bp - b.bc) - (a.bp - a.bc) || b.bp - a.bp || (b.me ? 1 : 0) - (a.me ? 1 : 0));
// Enregistre notre résultat, joue les autres matchs de la journée, et termine la saison s'il le faut.
export function result(c, us, them) {
  const P = pairs(c.r); c.log.push({ n: foe(c).n, a: us, b: them }); put(c.T[0], c.T[P[0][1]], us, them); for (const [a, b] of P.slice(1)) { const x = c.T[a], y = c.T[b]; put(x, y, poisson(2.1 * x.s / y.s), poisson(2.1 * y.s / x.s)); } c.n++; if (us > them) c.w++; c.r++;
  if (c.r < NB - 1) return null; const T = table(c), cl = T.findIndex(t => t.me) + 1, from = c.pos; c.pos = Math.min(TOP, Math.max(0, c.pos + MOVES[cl - 1])); c.best = Math.max(c.best, c.pos); if (cl === 1) c.titles++; c.hist.push({ s: c.s, p: from, c: cl }); c.hist = c.hist.slice(-8); const e = { s: c.s, cl, from, to: c.pos, T }; c.s++; season(c); return e;
}
// Carrière de chacun dans le club : matchs, buts, passes décisives.
export function member(c, p, g = 0, pd = 0) { const m = c.mem[p.id] || { m: 0, g: 0, pd: 0 }; c.mem[p.id] = { name: p.name, lvl: p.lvl, m: m.m + 1, g: m.g + g, pd: m.pd + pd }; }
// ---------- Logos des rangs : dessins originaux, de plus en plus riches ----------
let uid = 0; export function emblem(pos, { dim = false } = {}) {
  const { t, g, d } = rank(pos), [a, b, c] = TIERS[t].c, k = 'e' + uid++, top = t === 7, W = [0, 1, 2, 2, 3, 3, 4, 5][t], o = [];
  const poly = (p, f, x = '') => `<polygon points="${p}" fill="${f}" ${x}/>`, both = s => s + `<g transform="matrix(-1 0 0 1 200 0)">${s}</g>`, ol = `stroke="#0a1024" stroke-width="3" stroke-linejoin="round"`;
  let w = ''; for (let i = W - 1; i >= 0; i--) { const y = 62 + i * 17, l = 58 - i * 9 + t * 2.2; w += poly(`70,${y + 20} ${70 - l * 0.55},${y + 4} ${70 - l},${y - 22} ${70 - l * 0.35},${y - 10} 74,${y}`, `url(#${k}${i % 2 ? 'd' : 'l'})`, ol); } o.push(both(w));
  if (top) { let r = ''; for (let i = 0; i < 12; i++) r += `<polygon points="100,92 94,2 106,2" fill="${i % 2 ? '#ff7ab0' : '#ffe680'}" opacity=".55" transform="rotate(${i * 30} 100 92)"/>`; o.unshift(r); }
  if (t >= 5) { const h = [30, 18, 14][t - 5]; o.push(poly(t === 5 ? '72,48 78,26 90,38 100,18 110,38 122,26 128,48' : '64,48 66,18 82,34 90,10 100,26 110,10 118,34 134,18 136,48', `url(#${k}l)`, ol)); for (const x of t === 5 ? [100] : [90, 110]) o.push(`<circle cx="${x}" cy="${t === 5 ? 18 : 10}" r="4.5" fill="#fff" stroke="#0a1024" stroke-width="2"/>`); }
  const S = [['100,40 140,58 140,112 100,146 60,112 60,58', '100,52 129,65 129,107 100,131 71,107 71,65'], ['100,38 142,54 146,100 100,150 54,100 58,54', '100,51 131,63 134,97 100,134 66,97 69,63'], ['100,36 120,48 146,48 142,108 100,154 58,108 54,48 80,48', '100,50 116,60 133,60 130,103 100,136 70,103 67,60 84,60'], ['100,34 124,46 150,42 144,108 120,136 100,156 80,136 56,108 50,42 76,46', '100,49 121,59 136,56 132,103 112,127 100,139 88,127 68,103 64,56 79,59']][Math.min(3, t >> 1)];
  o.push(poly(S[0], `url(#${k}l)`, ol), poly(S[1], `url(#${k}i)`, 'stroke="#0a1024" stroke-width="2"'), `<clipPath id="${k}c"><polygon points="${S[1]}"/></clipPath><g clip-path="url(#${k}c)"><polygon points="100,30 160,30 160,160 100,160" fill="#000" opacity=".22"/><polygon points="50,30 88,30 60,160 50,160" fill="#fff" opacity=".13"/></g>`);
  if (top) o.push(`<path d="M100 58c6 13 24 20 24 42a24 24 0 0 1-48 0c0-10 5-16 10-21 1 7 4 10 8 11-3-12 0-23 6-32z" fill="url(#${k}l)" ${ol}/><path d="M100 92c3 6 10 9 10 17a10 10 0 0 1-20 0c0-7 7-10 10-17z" fill="#fff"/>`);
  else for (let i = 0; i <= g; i++) { const y = 99 - g * 10 + i * 20; o.push(poly(`100,${y - 13} 122,${y + 3} 122,${y + 13} 100,${y - 2} 78,${y + 13} 78,${y + 3}`, '#fff', 'stroke="#0a1024" stroke-width="2.5" stroke-linejoin="round"')); }
  if (!top) for (let i = 0; i < 4; i++) o.push(`<rect x="${62 + i * 20}" y="166" width="16" height="8" transform="skewX(-12) translate(36 0)" fill="${i <= d ? b : '#ffffff2b'}" stroke="#0a1024" stroke-width="1.5"/>`);
  const G = (n, x, y, z) => `<linearGradient id="${k}${n}" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${x}"/><stop offset=".5" stop-color="${y}"/><stop offset="1" stop-color="${z}"/></linearGradient>`;
  return `<svg viewBox="0 0 200 184" role="img" aria-label="${rank(pos).n}" ${dim ? 'opacity=".35"' : ''}><defs>${G('l', a, b, c)}${G('d', b, c, c)}${G('i', c, c, top ? '#2a1036' : '#0d1428')}</defs>${o.join('')}</svg>`;
}
