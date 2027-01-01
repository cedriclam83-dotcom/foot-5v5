// Gestes d'origine joués sur le squelette du jeu PC. Même calcul que Content/Python/foot_gestes.py, dans le repère de la page. Sans affichage.
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const conj = q => [-q[0], -q[1], -q[2], q[3]], rot = (q, v) => mul(mul(q, [v[0], v[1], v[2], 0]), conj(q)), norm = v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); }, sub = (a, b) => a.map((x, i) => x - b[i]);
const arc = (a, b) => { a = norm(a); b = norm(b); return norm([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + a[0] * b[0] + a[1] * b[1] + a[2] * b[2]]); };
const LIEN = { pelvis: 'Hips', spine_01: 'Spine', spine_03: 'Spine1', spine_05: 'Spine2', neck_01: 'Neck', head: 'Head' }; for (const [l, S] of [['l', 'Left'], ['r', 'Right']]) for (const [a, b] of [['clavicle', 'Shoulder'], ['upperarm', 'Arm'], ['lowerarm', 'ForeArm'], ['hand', 'Hand'], ['thigh', 'UpLeg'], ['calf', 'Leg'], ['foot', 'Foot'], ['ball', 'ToeBase']]) LIEN[a + '_' + l] = S + b;
// Épaisseur du corps autour de chaque os, pour qu'un joueur couché repose sur l'herbe sans s'y enfoncer.
const GROS = { pelvis: .11, spine_02: .11, spine_04: .12, head: .1, hand_l: .03, hand_r: .03, lowerarm_l: .045, lowerarm_r: .045, upperarm_l: .07, upperarm_r: .07, calf_l: .06, calf_r: .06, foot_l: .075, foot_r: .075, ball_l: .008, ball_r: .008 };
export class Squelette {
  constructor(sq, ...sources) {
    this.os = sq; this.n = sq.length; this.id = Object.fromEntries(sq.map((b, i) => [b.n, i])); this.loc = sq.map(b => b.p < 0 ? { p: b.pos, q: b.rot } : { p: rot(conj(sq[b.p].rot), sub(b.pos, sq[b.p].pos)).slice(0, 3), q: mul(conj(sq[b.p].rot), b.rot) });
    this.g = {}; this.mem = new Map(); const C = a => [a[0], a[2], a[1]], W = k => sq[this.id[k]].pos;
    for (const s of sources) { const fix = {}; for (const [l, S] of [['l', 'Left'], ['r', 'Right']]) { for (const [a, b, x, y] of [['upperarm_', 'lowerarm_', 'Arm', 'ForeArm'], ['lowerarm_', 'hand_', 'ForeArm', 'Hand'], ['thigh_', 'calf_', 'UpLeg', 'Leg'], ['calf_', 'foot_', 'Leg', 'Foot']]) fix[a + l] = arc(sub(W(b + l), W(a + l)), C(sub(s.bind[S + y], s.bind[S + x]))); fix['hand_' + l] = fix['lowerarm_' + l]; } for (const k in s.g) this.g[k] = { d: s.g[k], s, fix }; }
    this.ech = W('pelvis')[1] / sources[0].bind.Hips[2];
  }
  // Pose mondiale d'une image d'un geste (repos pour les os absents).
  pose(c, i) { const w = [], p = [], N = this.n; this.os.forEach((b, j) => { const P = b.p; if (P < 0) { w.push(b.rot); p.push(b.pos); return; } const q = Array.from(c.q.subarray((i * N + j) * 4, (i * N + j) * 4 + 4)); w.push(mul(w[P], q)); if (b.n === 'pelvis') p.push(Array.from(c.h.subarray(i * 3, i * 3 + 3))); else { const v = rot(w[P], this.loc[j].p); p.push([0, 1, 2].map(x => p[P][x] + v[x])); } }); return [w, p]; }
  // Gestes de déception : même recette que Content/Python/foot_reactions.py (tête basse, ou mains sur la tête), posée sur le repos du jeu web.
  deception(nom, tete, duree = 3) {
    const src = this.clip('idle'), N = this.n, n = Math.round(duree * 30) + 1, I = this.id, c = { nom, n, t: duree, q: new Float32Array(n * N * 4), h: new Float32Array(n * 3), bas: new Float32Array(n), pied: [] }, doux = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, add = (a, b) => a.map((x, i) => x + b[i]), sc = (a, k) => a.map(x => x * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], axe = (v, d) => { const s = Math.sin(d * Math.PI / 360); return [v[0] * s, v[1] * s, v[2] * s, Math.cos(d * Math.PI / 360)]; }, R = (q, v) => rot(q, v).slice(0, 3);
    const pli = tete ? { spine_01: -2, spine_02: -2, spine_03: -2, neck_01: 5, neck_02: 5, head: 7 } : { spine_01: 3, spine_02: 4, spine_03: 4, spine_04: 3, spine_05: 3, neck_01: 10, neck_02: 8, head: 12 }, up = [0, 1, 0], av = [0, 0, 1], g = [1, 0, 0];
    for (let i = 0; i < n; i++) {
      const t = i / 30, k = doux(t / .45), fi = i % (src.n - 1), [W] = this.pose(src, fi), w = [], p = [], non = tete ? 0 : Math.sin(t * 3.2) * 9 * doux((t - .5) / .4) * (1 - doux((t - 2.2) / .5)), L = j => Array.from(src.q.subarray((fi * N + j) * 4, (fi * N + j) * 4 + 4));
      this.os.forEach((b, j) => { const P = b.p; if (P < 0) { w.push(b.rot); p.push(b.pos); return; } if (b.n === 'pelvis') { w.push(W[j]); p.push(Array.from(src.h.subarray(fi * 3, fi * 3 + 3))); return; } p.push(add(p[P], R(w[P], this.loc[j].p))); let q = mul(w[P], L(j)); if (pli[b.n]) q = mul(axe(g, pli[b.n] * k), q); if (b.n === 'neck_01') q = mul(axe(up, non), q); w.push(norm(q)); });
      for (const [s, sg] of [['_l', 1], ['_r', -1]]) {
        const E = I['upperarm' + s], C = I['lowerarm' + s], H = I['hand' + s], e = p[E], a1 = Math.hypot(...sub(p[C], e)), a2 = Math.hypot(...sub(p[H], p[C])); let but = tete ? add(add(p[I.head], sc(g, sg * .12)), [0, .15, .01]) : add(add(p[I.pelvis], sc(g, sg * .21)), [0, .09, .03]); const pole = tete ? add(add(e, sc(g, sg * .6)), [0, .2, .22]) : add(add(e, sc(g, sg * .55)), [0, -.2, -.35]);
        but = add(sc(p[H], 1 - k), sc(but, k)); const d = sub(but, e), l = Math.min(Math.hypot(...d), (a1 + a2) * .985), u = norm(d); but = add(e, sc(u, l)); let v = sub(pole, e); v = norm(sub(v, sc(u, dot(v, u)))); const ca = Math.max(-1, Math.min(1, (a1 * a1 + l * l - a2 * a2) / (2 * a1 * l))), r0 = sub(p[C], e), vx = norm(sub(r0, sc(u, dot(r0, u)))), v2 = norm(add(sc(vx, 1 - k), sc(v, k))), cou = add(e, add(sc(u, a1 * ca), sc(v2, a1 * Math.sqrt(1 - ca * ca))));
        const q1 = norm(mul(arc(r0, sub(cou, e)), w[E])); w[E] = q1; let q2 = mul(q1, L(C)); q2 = norm(mul(arc(R(q2, this.loc[H].p), sub(but, cou)), q2)); w[C] = q2; p[C] = cou; let q3 = mul(q2, L(H)); if (tete) { const o = R(q3, this.loc[H].p); q3 = mul(arc(o, add(sc(norm(o), 1 - k * .8), sc(norm([-sg * .75, .35, -.25]), k * .8))), q3); } w[H] = norm(q3); p[H] = but;
      }
      this.os.forEach((b, j) => { const l = b.p < 0 ? b.rot : norm(mul(conj(w[b.p]), w[j])), o = (i * N + j) * 4; let sg = 1; if (i) { let z = 0; for (let x = 0; x < 4; x++) z += l[x] * c.q[o - N * 4 + x]; if (z < 0) sg = -1; } for (let x = 0; x < 4; x++) c.q[o + x] = l[x] * sg; }); c.h.set(p[I.pelvis], i * 3);
    }
    this.mem.set(nom, c); return c;
  }
  a(nom) { return nom === 'decu' || nom === 'decu2' || !!this.g[nom.replace(/_m$/, '')]; }
  // Renvoie { n, t, q: rotations locales, h: place du bassin } ; calculé au premier usage puis gardé.
  clip(nom) {
    let c = this.mem.get(nom); if (c) return c; if (nom === 'decu' || nom === 'decu2') return this.deception(nom, nom === 'decu2'); const mir = nom.endsWith('_m'), e = this.g[mir ? nom.slice(0, -2) : nom]; if (!e) throw new Error('Geste inconnu : ' + nom);
    const { d, s, fix } = e, N = this.n, q = new Float32Array(d.n * N * 4), h = new Float32Array(d.n * 3), src = this.os.map(b => { let n = LIEN[b.n]; if (!n) return -1; if (mir) n = n.startsWith('Left') ? n.replace('Left', 'Right') : n.replace('Right', 'Left'); return s.os.indexOf(n); }), H = s.bind.Hips, base = this.os[this.id.pelvis].pos, bas = new Float32Array(d.n), pied = [new Float32Array(d.n * 3), new Float32Array(d.n * 3)];
    for (let i = 0; i < d.n; i++) {
      const w = [], p = [], r = [0, 1, 2].map(x => (d.r(i, x) - H[x]) * this.ech); if (mir) r[0] = -r[0]; let fond = 9;
      this.os.forEach((b, j) => {
        const k = src[j], P = b.p; if (P < 0) { w.push(b.rot); p.push(b.pos); q.set(b.rot, (i * N + j) * 4); return; }
        if (k >= 0) { const a = [0, 1, 2, 3].map(x => d.q(i, k, x)); if (mir) { a[1] = -a[1]; a[2] = -a[2]; } const g = [-a[0], -a[2], -a[1], a[3]], f = fix[b.n]; w.push(norm(mul(f ? mul(g, f) : g, b.rot))); } else w.push(mul(w[P], this.loc[j].q));
        if (b.n === 'pelvis') p.push([base[0] + r[0], base[1] + r[2], base[2] + r[1]]); else { const v = rot(w[P], this.loc[j].p); p.push([0, 1, 2].map(x => p[P][x] + v[x])); }
        const l = norm(mul(conj(w[P]), w[j])), o = (i * N + j) * 4; let sg = 1; if (i) { let z = 0; for (let x = 0; x < 4; x++) z += l[x] * q[o - N * 4 + x]; if (z < 0) sg = -1; } for (let x = 0; x < 4; x++) q[o + x] = l[x] * sg;
        if (GROS[b.n]) fond = Math.min(fond, p[j][1] - GROS[b.n]);
      });
      const y = Math.max(0, -fond); h.set([p[this.id.pelvis][0], p[this.id.pelvis][1] + y, p[this.id.pelvis][2]], i * 3); bas[i] = fond; ['ball_l', 'ball_r'].forEach((k, z) => pied[z].set(p[this.id[k]], i * 3));
    }
    c = { nom, n: d.n, t: (d.n - 1) / 30, q, h, bas, pied }; this.mem.set(nom, c); return c;
  }
  // Course : vitesse naturelle (pied posé immobile) et calage des foulées, pour mélanger marche et course sans patiner.
  foulee(nom) {
    const c = this.clip(nom), k = c.n - 1; if (c.v !== undefined) return c; let s = 0, m = 0; for (const P of c.pied) { const ys = Array.from({ length: k }, (_, i) => P[i * 3 + 1]), b = Math.min(...ys); for (let i = 0; i < k; i++) { const j = (i + 1) % k; if (P[i * 3 + 1] < b + .045 && P[j * 3 + 1] < b + .045) { const v = (P[i * 3 + 2] - P[j * 3 + 2]) * 30; if (v > 0) { s += v; m++; } } } }
    c.v = m ? s / m : 0; let b = 0; for (let i = 1; i < k; i++) if (c.pied[0][i * 3 + 2] > c.pied[0][b * 3 + 2]) b = i; c.ph = b / k; c.pas = c.v * c.t; return c;
  }
}
