// Réunit les mouvements tirés par outils/mixamo.mjs dans assets/mixamo.geo (même format que gestes.geo), coupés au bon moment.
// Usage : node outils/mixamo-lot.mjs <dossier des .json>      Nom : [fichier, début, fin] en secondes. Le jeu déplace le joueur : le bassin ne garde que sa hauteur.
import { readFileSync, writeFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib';
const D = process.argv[2], C = {
  plongemx: ['Goalkeeper_Diving_Save', .35, 1.6], relplonge: ['Goalkeeper_Diving_Save', 1.9, 3.1], plongebloc: ['Goalkeeper_Body_Block', .2, 1.1], relbloc: ['Goalkeeper_Body_Block', 1.3, 2.25], plongebloc2: ['Goalkeeper_Body_Block_1', .2, 1.15], relbloc2: ['Goalkeeper_Body_Block_1', 1.35, 2.35],
  captemx: ['Goalkeeper_Catch', .3, 1.05], ramasse: ['Goalkeeper_Catch_2', .6, 1.55], lance: ['Goalie_Throw', 1, 2], degage: ['Goalkeeper_Placing_Ball_1', 5.75, 6.75], dirige: ['Goalkeeper_Directing', 3.4, 6.2], chasse: ['Goalkeeper_Sidestep', 0, 9],
  ciseau: ['Scissor_Kick', .4, 1.3], relciseau: ['Scissor_Kick', 1.9, 2.75], glissemx: ['Soccer_Tackle', .2, 1], relglisse: ['Soccer_Tackle', 1, 1.77], fauche: ['Soccer_Tackle_1', .07, 1], relfauche: ['Soccer_Tackle_1', 1.35, 2.27] };
const plans = t => { const b = Buffer.from(t.buffer), n = t.length, r = Buffer.alloc(b.length); for (let i = 0; i < n; i++) { r[i] = b[i * 2]; r[n + i] = b[i * 2 + 1]; } return r; }, mem = {}, meta = {}, buf = []; let o = 0, os, bind;
for (const [n, [f, a, b]] of Object.entries(C)) {
  const J = mem[f] ??= JSON.parse(readFileSync(`${D}/${f}.json`)); os = J.os; bind ??= J.bind; const i0 = Math.round(a * 30), k = Math.min(J.F.length - 1, Math.round(b * 30)) - i0 + 1, t = new Int16Array(k * 91), v = new Float64Array(k * 91);
  for (let i = 0; i < k; i++) { const F = J.F[i0 + i]; for (let j = 0; j < 22; j++) { let s = 0; if (i) for (let x = 0; x < 4; x++) s += F[j * 4 + x] * v[(i - 1) * 91 + j * 4 + x]; for (let x = 0; x < 4; x++) v[i * 91 + j * 4 + x] = F[j * 4 + x] * (s < 0 ? -1 : 1); } v.set([bind.Hips[0], bind.Hips[1], J.R[i0 + i][2]], i * 91 + 88); }
  for (let c = 0; c < 91; c++) { let p = 0; for (let i = 0; i < k; i++) { const w = Math.round(v[i * 91 + c] * (c < 88 ? 32767 : 10000)); t[c * k + i] = w - p; p = w; } } meta[n] = [k, o, 1]; buf.push(plans(t)); o += t.byteLength;
}
const h = Buffer.from(JSON.stringify({ os, bind, g: meta })), l = Buffer.alloc(4); l.writeUInt32LE(h.length); const z = gzipSync(Buffer.concat([l, h, ...buf]), { level: 9 }); writeFileSync('assets/mixamo.geo', z); console.log(Object.keys(meta).length, 'gestes', z.length, 'octets');
