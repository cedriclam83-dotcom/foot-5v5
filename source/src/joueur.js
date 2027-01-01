// Joueurs : corps, tenues et gestes du jeu PC. Les déclenchements reprennent FootMatch.cpp (départ, contact, vitesse, fondus).
// Aucune règle ici : on montre l'état calculé par sim.js.
import * as T from 'three'; import { modele, texture, squelette, marque } from './ressources.js'; import { ST, CHARS } from './sim.js';
export const NOMS = ['gardien', 'magma', 'granit', 'volt', 'nova'];
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), au = L => L[Math.random() * L.length | 0], PI = Math.PI;
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
let S = null; const kits = new Map();
// Tenue d'un personnage pour une équipe et un niveau d'image. Léger : corps allégé et images réduites.
const noms = (ch, t, q) => { const n = NOMS[ch], p = `persos/peau_${n}${t ? '_1' : ''}${q ? '' : '_p'}.webp`; return { geo: `modeles/perso_${n}.geo`, peau: p, lueur: `persos/pouvoir_${n}.webp`, ...(q ? { relief: `persos/normale_${n}.webp`, matiere: `persos/matiere_${n}.webp` } : {}) }; };
export async function charge(q, liste, avance) {
  const L = liste.map(([ch, t]) => [ch + '-' + t + '-' + (q ? 1 : 0), noms(ch, t, q)]).filter(([k]) => !kits.has(k)); let fait = 0; const P = [squelette().then(s => { S = s; }), ...L.map(async ([k, n]) => { const [g, peau, lueur, relief, mat] = await Promise.all([modele(n.geo), texture(n.peau), texture(n.lueur), n.relief && texture(n.relief, { srgb: false }), n.matiere && texture(n.matiere, { srgb: false })]); kits.set(k, { geo: g[q ? 'haut' : 'bas'], peau, lueur, relief, mat, noms: Object.values(n) }); })];
  for (const p of P) p.then(() => avance?.(++fait / P.length), () => { }); await Promise.all(P);
}
export const pret = (q, liste) => !!S && liste.every(([ch, t]) => kits.has(ch + '-' + t + '-' + (q ? 1 : 0)));
const LOIN = 30, BRAS = ['clavicle', 'upperarm', 'lowerarm', 'hand'].flatMap(x => [x + '_l', x + '_r']), COUCHE = /^(plonge|chute|glisse|bouscule2|retourne|scorpion)/, JOIES = ['but1', 'but2', 'but3', 'joie2'];
export class Joueur {
  constructor(ch, team, q) {
    this.ch = ch; this.team = team; this.g = new T.Group(); this.corps = new T.Group(); this.g.add(this.corps); this.g.name = 'joueur:' + NOMS[ch]; const N = S.n;
    this.os = S.os.map(b => { const o = new T.Bone(); o.name = b.n; return o; }); S.os.forEach((b, i) => { const { p, q } = S.loc[i]; this.os[i].position.fromArray(p); this.os[i].quaternion.fromArray(q); if (b.p >= 0) this.os[b.p].add(this.os[i]); });
    const inv = S.os.map(b => new T.Matrix4().compose(new T.Vector3(...b.pos), new T.Quaternion(...b.rot), new T.Vector3(1, 1, 1)).invert()); this.sq = new T.Skeleton(this.os, inv); this.mat = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, emissive: 0xffffff, emissiveIntensity: .15, envMapIntensity: 1 });
    this.maille = new T.SkinnedMesh(new T.BufferGeometry(), this.mat); this.maille.frustumCulled = false; this.maille.castShadow = true; this.maille.receiveShadow = true; this.corps.add(this.os[0], this.maille); this.maille.bind(this.sq, new T.Matrix4()); this.habille(q);
    for (const k of ['o', 'av', 'x', 'y']) { this[k] = new Float32Array(N * 4); this[k + 'h'] = new Float32Array(3); } this.o.set(S.loc.flatMap(l => l.q)); this.oh.set(S.os[S.id.pelvis].pos);
    this.phase = Math.random(); this.repos = Math.random() * 2.5; this.fd = 0; this.ft = 0; this.ge = null; this.st = -1; this.stT = 0; this.cap = null; this.pente = this.avant = this.lueur = this.dv = this.demi = this.saut = this.vs = this.prise = 0; this.depuis = 9; this.appuis = 0; this.journal = [];
  }
  habille(q) { const k = kits.get(this.ch + '-' + this.team + '-' + (q ? 1 : 0)), m = this.mat; if (!k) return false; this.maille.geometry = k.geo; m.map = k.peau; m.emissiveMap = k.lueur; m.normalMap = k.relief || null; m.normalScale.set(1, -1); m.roughnessMap = k.mat || null; m.roughness = k.mat ? 1 : .7; m.needsUpdate = true; marque(this.maille, ...k.noms, 'gestes.geo', 'courses.geo', 'modeles/squelette.json'); return true; }
  // --- Gestes
  joue(nom, { de = 0, v = 1, fi = .06, fo = .2, coupe, suite, tient } = {}) {
    if (nom.endsWith('_m') && !S.g[nom.slice(0, -2)]?.d.miroir) nom = nom.slice(0, -2); const c = S.clip(nom); this.fige(fi); const lie = COUCHE.test(nom); if (lie && suite === undefined) suite = [nom.startsWith('glisse') ? 'releve2' : 'releve', { de: nom.startsWith('glisse') ? .2 : 0, v: 1.75, fi: .1, fo: .18 }];
    this.ge = { nom, c, t: cl(de, 0, c.t - .02), v, fin: coupe ? Math.min(c.t, de + coupe * v) : c.t, fo, suite, tient, lie }; this.depuis = 0; this.journal.push(nom); if (this.journal.length > 60) this.journal.shift(); return this.ge;
  }
  fige(d) { this.av.set(this.o); this.avh.set(this.oh); this.ft = 0; this.fd = d; }
  ech(c, t, q, h) { const f = cl(t * 30, 0, c.n - 1), i = Math.min(c.n - 2, f | 0), u = f - i, n = S.n * 4, a = i * n, b = a + n; for (let k = 0; k < n; k++) q[k] = c.q[a + k] + (c.q[b + k] - c.q[a + k]) * u; for (let k = 0; k < 3; k++) h[k] = c.h[i * 3 + k] + (c.h[i * 3 + 3 + k] - c.h[i * 3 + k]) * u; }
  mele(a, ah, b, bh, u, o, oh, os) { const go = j => { const k = j * 4, s = a[k] * b[k] + a[k + 1] * b[k + 1] + a[k + 2] * b[k + 2] + a[k + 3] * b[k + 3] < 0 ? -1 : 1; let l = 0; for (let x = k; x < k + 4; x++) { o[x] = a[x] * (1 - u) + b[x] * s * u; l += o[x] * o[x]; } l = 1 / Math.sqrt(l || 1); for (let x = k; x < k + 4; x++) o[x] *= l; }; if (os) { for (const j of os) go(j); return; } for (let j = 0; j < S.n; j++) go(j); for (let k = 0; k < 3; k++) oh[k] = lerp(ah[k], bh[k], u); }
  // Marche, course et sprint mélangés sur la même foulée : le pied posé suit la vraie vitesse.
  course(v, balle, arriere, dt) {
    const L = ['idle', 'walk', balle ? 'drib' : 'jog', 'sprint'].map((n, i) => i ? S.foulee(n) : S.clip(n)), V = [0, L[1].v, L[2].v, L[3].v]; let i = 0; while (i < 2 && v > V[i + 1]) i++; const u = cl((v - V[i]) / (V[i + 1] - V[i])), pas = i ? lerp(L[i].pas, L[i + 1].pas, u) : L[1].pas;
    this.phase = (this.phase + (arriere ? -1 : 1) * v / pas * dt + 1) % 1; this.repos = (this.repos + dt) % L[0].t; const t = k => k ? (this.phase + L[k].ph) % 1 * L[k].t : this.repos; this.ech(L[i], t(i), this.x, this.xh); if (u > .001) { this.ech(L[i + 1], t(i + 1), this.y, this.yh); this.mele(this.x, this.xh, this.y, this.yh, i ? u : Math.sqrt(u), this.x, this.xh); }
  }
  tourne(j, a) { let w = [0, 0, 0, 1]; const ch = []; for (let p = S.os[j].p; p >= 0; p = S.os[p].p) ch.push(p); for (const p of ch.reverse()) w = mul(w, p ? Array.from(this.o.subarray(p * 4, p * 4 + 4)) : S.os[0].rot); const y = [0, Math.sin(a / 2), 0, Math.cos(a / 2)], c = [-w[0], -w[1], -w[2], w[3]]; this.o.set(mul(mul(mul(c, y), w), Array.from(this.o.subarray(j * 4, j * 4 + 4))), j * 4); }
  gauche(b, p) { const f = this.cap ?? p.face; return -(b.x - p.x) * Math.sin(f) + (b.z - p.z) * Math.cos(f) < -.06; }
  // --- Événements du match
  evenement(e, p, s) {
    const b = s.ball, v = Math.hypot(p.vx, p.vz), run = cl(v / 7), G = this.gauche(b, p), m = (a, c) => G === c ? a : a + '_m', AV = .07;
    const frappe = (nom, contact, vite, apres, o = {}) => this.joue(nom, { de: Math.max(0, contact - AV * vite), v: vite, fi: .05, coupe: AV + apres, ...o });
    switch (e.k) {
      case 'kick': { const sol = e.v < .55, V = Math.hypot(b.vx, b.vz), r = 1 + .35 * run, ap = lerp(.26, .11, run); if (!p.s) { this.joue('relance', { de: .12, fi: .05 }); return AV; } if (this.scene) { this.scene = null; return AV; } sol ? (b.owner >= 0 || V > 10.3 ? frappe(m('passint', false), .28, r, ap) : frappe(m('passe', false), .1, r, ap)) : frappe(m('tircourt', true), .16, r, ap); return AV; }
      case 'shot': {
        const r = 1 + .35 * run, ap = lerp(.44, .26, run); if (this.scene) { this.scene = null; if (e.type === 6) this.joue('sp0', { de: .3, v: 1.5 }); return AV; } if (p.st === ST.VOLLEY) { this.volee(p, b); return AV; }
        if (e.km > 92) frappe(...(Math.random() < .45 ? [m('tirdemi', false), .05] : [m('puissante', true), .34]), r, ap); else if (this.ch === 4 && Math.random() < .25) frappe(m('rabona', false), .2, r, ap); else frappe(m('tircourt', true), .16, r, ap); return AV;
      }
      case 'swing': this.joue('tacle', { de: .02, v: 1.25, fi: .04 }); break; case 'block': this.joue(m('contre', false), { de: .1, v: 1.15, fi: .04 }); break;
      case 'wave': this.joue(this.ch === 2 ? 'sp0' : 'sp3', { de: .3, v: 1.5 }); break;
      case 'take': if (!p.s) { this.attrape(b.y); break; } if (this.ge && !this.ge.tient && this.depuis < .3) break; if (b.y > 1) this.joue('poitrine', { de: .16, v: 1.1, fi: .05 }); else if (b.y > .52) this.joue(m('cuisse', false), { de: .07, v: 1.1, fi: .05 }); else if (v < 2.3 && e.passe) this.joue(m('amorti', false), { de: .11, v: 1.3 }); break;
    } return 0;
  }
  volee(p, b) { const de = (n, c) => this.joue(n, { de: c - .07, v: 1.1, fi: .05, fo: .25 }), G = this.gauche(b, p); if (p.volK === 2) b.y < 1.25 && Math.random() < .5 ? de('scorpion', .26) : de('retourne', .33); else if (p.volK === 1) b.y < 1.35 ? de('plongeante', .32) : de(Math.random() < .5 ? 'tete' : 'tete2', this.ge ? .2 : .25); else de(G ? 'volee_m' : 'volee', .28); }
  attrape(y) { if (this.ge?.lie) return; this.joue(y > 1.75 ? 'captehaut' : y < .45 ? 'capteras' : y < .95 ? 'captegenou' : 'capte', { fi: .05 }); }
  // --- Changements d'état
  etat(p, s, dt) {
    const b = s.ball, neuf = p.st !== this.st || (p.st !== ST.CHEER && p.st !== ST.SAD && p.st !== ST.HOLD && p.st !== ST.CAST && p.stT > this.stT + .1), av = this.st; this.st = p.st; this.stT = p.stT; if (!neuf) return;
    if (av === ST.CHEER || av === ST.SAD) { if (this.ge) { this.fige(.2); this.ge = null; } } if (this.depuis < .15 && p.st !== ST.STUN && p.st !== ST.DIVE) return;
    switch (p.st) {
      case ST.KICK: if (!this.scene) this.joue('passe', { de: .05, fi: .05 }); break;
      case ST.VOLLEY: if (this.ge?.nom !== 'retourne') this.volee(p, b); break;
      case ST.SLIDE: this.joue(this.gauche(b, p) ? 'glisse_m' : 'glisse', { de: .17, v: .86, fi: .05, fo: .12 }); break;
      case ST.TRICK: if (p.tour === 1) this.joue('sombrero', { de: .3, v: 1.25, fi: .04, fo: .15 }); else if (p.tour === 2) this.joue('passe', { v: 1.5, fi: .05, fo: .12 }); else if (p.tour === 3) this.joue('controle', { v: 1.4, fi: .05, fo: .12 }); else if (p.hook) this.joue(wrap(p.face - (this.cap ?? p.face)) > 0 ? 'elast_m' : 'elast', { de: .2, v: p.tour === 4 ? 1.75 : 2.2, fi: .04, fo: .12, coupe: p.tour === 4 ? .4 : .34 }); else this.joue('roulette', { de: .05, v: 2.4, fi: .04, fo: .1 }); break;
      case ST.STUN: { const t = p.stT; if (t < .73) { this.joue(au(['bouscule', 'bouscule3', 'chocface']), { fi: .05 }); break; } const n = au(['chute', 'chute2', 'chute3']), c = S.clip(n), A = t + .12, r = cl(c.t / (A - .36), 1, 1.7); this.joue(n, { v: r, fi: .05, suite: ['releve', { v: cl(S.clip('releve').t / Math.max(.2, A - c.t / r), 1.6, 2.6), fi: .1, fo: .18 }] }); break; }
      case ST.DIVE: { const tt = Math.abs(b.vx) > 2 ? (p.x - b.x) / b.vx : .1, t = tt > 0 && tt < .8 ? tt : .1, d = p.diveD * (Math.cos(p.face) > 0 ? 1 : -1) > 0, y = p.diveY, [n, c, base] = y < .75 ? ['plongebas', .36, false] : y < 1.35 && Math.abs(p.vz) < 4 ? ['plongecapte', .17, true] : y < 1.75 ? ['plonge', .31, true] : ['plongehaut', .31, true]; this.joue(n + (d === base ? '' : '_m'), { de: Math.max(0, c - t), v: t > c ? Math.max(.6, c / t) : 1, fi: .05, fo: .3 }); break; }
      case ST.CHEER: this.fete = Math.random() * .4; break;
      case ST.SAD: this.joue(au(['decu', 'decu2']), { fi: .35, v: lerp(.92, 1.12, Math.random()), tient: true }); break;
      case ST.HOLD: if (av !== ST.DIVE && !this.ge) this.attrape(b.y); break;
      case ST.CAST: if (s.cast) { this.scene = { n: -1 }; } break;
    }
  }
  // Scènes de pouvoir, image par image sur l'avancement K (JoueScene).
  joueScene(p, K, dt) {
    const c = this.scene, D = CHARS[p.ch].cast, t = K * D, reste = Math.max(0, D - t), va = (n, g, o) => { if (c.n < n) { c.n = n; if (g) this.joue(g, o); return true; } };
    if (p.ch === 1) { va(0, 'lever', { de: .08, v: 1.7, fi: .03, fo: .08 }); if (reste <= .34) va(1, 'retourne', { de: .33 - Math.min(reste, .33), v: 1, fi: .04, fo: .22 }); this.saut = .95 * Math.sin(cl(1 - reste / .42) * PI / 2); this.demi = lerp(this.demi, K > .15 ? PI : 0, Math.min(1, dt * 14)); }
    else if (p.ch === 2) { va(0, 'sp0', { v: .98 / D, fi: .02, fo: .12 }); this.saut = Math.sin(Math.min(1, K * 1.08) * PI) * 1.65; }
    else if (p.ch === 3) { const q = Math.min(3, K / .5 * 4 | 0); if (K < .5) va(q, ['lever', 'lever_m', 'genou', 'lever'][q], { de: .1, v: 2.7, fi: .03, fo: .05 }); else if (K < .76) va(10, 'sombrero', { de: .28, v: 1.7, fi: .05, fo: .08 }); else if (reste <= .24) va(21, 'volee', { de: .28 - reste * 1.1, v: 1.1, fi: .04, fo: .2 }); }
    else if (p.ch === 4) { const e = cl(t / .64), q = e * e * (3 - 2 * e); va(0, 'sp1', { v: 5.16, fi: .02, fo: .12 }); if (t > .64) va(1, 'lever', { de: .04, v: 1.25, fi: .05, fo: .15 }); if (reste <= .18) va(2, 'volee', { de: .28 - reste * 1.1, v: 1.1, fi: .04, fo: .2 }); this.saut = q * .55 * cl(reste / .3); }
  }
  pose(p, s, dt, moi) {
    const b = s.ball, v = Math.hypot(p.vx, p.vz), balle = b.owner === p.i; if (this.cap === null || Math.hypot(this.g.position.x - p.x, this.g.position.z - p.z) > 4) { this.cap = p.face; this.fd = 0; } this.depuis += dt; this.etat(p, s, dt);
    if (p.st === ST.CAST && s.cast) { this.scene ??= { n: -1 }; this.joueScene(p, cl((s.cast - 100) / 900), dt); } else { if (this.scene && p.st !== ST.CAST && this.depuis > .3) this.scene = null; this.demi = lerp(this.demi, 0, Math.min(1, dt * 7)); if (this.saut > 0) { this.vs -= 13 * dt; this.saut = Math.max(0, this.saut + this.vs * dt); } else this.vs = 0; }
    if (p.st === ST.CHEER) { if (!this.ge && v < 2 && (this.fete -= dt) <= 0) { this.fete = .2 + Math.random() * .5; this.joue(au(JOIES), { v: lerp(.92, 1.12, Math.random()), fi: .22, fo: .3 }); } else if (this.ge && !this.ge.nom.startsWith('rel') && v > 4 && JOIES.includes(this.ge.nom)) { this.fige(.25); this.ge = null; } }
    // Orientation : le corps suit le cap du jeu, avec un très court amorti.
    const f0 = this.cap; this.cap = wrap(this.cap + wrap(p.face - this.cap) * (1 - Math.exp(-(p.st === ST.TRICK ? 30 : 20) * dt))); const vir = dt > 0 ? wrap(this.cap - f0) / dt : 0, droit = p.st === ST.RUN || p.st === ST.KICK;
    // Base : course (les hanches suivent le déplacement, le buste garde le cap), ou garde du gardien.
    let d = v > .5 ? wrap(Math.atan2(p.vz, p.vx) - this.cap) : 0, ar = false; if (!droit && p.st !== ST.HOLD && p.st !== ST.CHEER) d = 0; if (Math.abs(d) > 1.75) { d = wrap(d + PI); ar = true; } this.dv = lerp(this.dv, cl(d, -1.2, 1.2), 1 - Math.exp(-12 * dt));
    const G = this.ge; if (!G || this.ft < this.fd) this.course(p.st === ST.DIVE || p.st === ST.STUN ? 0 : v, balle && !!p.s, ar, dt);
    if (!p.s && !balle && v < .6 && !G) { this.ech(S.clip('garde'), this.repos % S.clip('garde').t, this.y, this.yh); this.garde = Math.min(1, (this.garde || 0) + dt * 4); this.mele(this.x, this.xh, this.y, this.yh, this.garde, this.x, this.xh); } else this.garde = Math.max(0, (this.garde || 0) - dt * 4);
    if (G) { G.t += dt * G.v; this.ech(G.c, Math.min(G.t, G.fin), this.x, this.xh); if (G.t >= G.fin && !G.tient) { const n = G.suite; if (n) this.joue(...n); else { this.fige(G.fo); this.ge = null; } this.depuis = 1; } }
    this.ft += dt; const u = this.fd > 0 ? cl(this.ft / this.fd) : 1; if (u < 1) this.mele(this.av, this.avh, this.x, this.xh, u * u * (3 - 2 * u), this.o, this.oh); else { this.o.set(this.x); this.oh.set(this.xh); }
    if (!G && Math.abs(this.dv) > .04) { this.tourne(S.id.pelvis, -this.dv); for (const n of ['spine_01', 'spine_03', 'spine_05']) this.tourne(S.id[n], this.dv / 3); }
    // Ballon dans les mains : les bras gardent la prise pendant qu'il se relève ou se place.
    this.prise = cl(this.prise + (balle && !p.s && (!G || G.nom.startsWith('rel')) ? dt * 6 : -dt * 9)); if (this.prise > 0) { const c = S.clip('capte'); this.ech(c, c.t, this.y, this.yh); this.mele(this.o, null, this.y, null, this.prise, this.o, null, this.bras ??= BRAS.map(n => S.id[n])); }
    for (let j = 1; j < S.n; j++) this.os[j].quaternion.fromArray(this.o, j * 4); this.os[S.id.pelvis].position.fromArray(this.local(this.oh));
    // Penché dans les virages et vers l'avant à pleine vitesse.
    const k = 1 - Math.exp(-7 * dt), pl = droit && !G ? cl(vir * v * .012, -.23, .23) : 0, pa = droit && !G && Math.abs(d) < .8 && !ar ? .13 * cl((v - 3) / 4) : 0; this.pente = lerp(this.pente, pl, k); this.avant = lerp(this.avant, pa, k);
    this.g.position.set(p.x, this.saut, p.z); this.g.rotation.y = PI / 2 - this.cap + this.demi; this.corps.rotation.set(this.avant, 0, this.pente, 'YXZ');
    const L = this.ch ? p.st === ST.CAST || p.aura > 0 || p.dash ? 1.8 : p.pow >= 1 ? 1 : p.pow * .25 : 0; this.lueur = lerp(this.lueur, L, 1 - Math.exp(-5 * dt)); this.mat.emissiveIntensity = .15 + this.lueur * 2.6;
  }
  local(h) { const r = S.os[0], c = [-r.rot[0], -r.rot[1], -r.rot[2], r.rot[3]]; return mul(mul(c, [h[0] - r.pos[0], h[1] - r.pos[1], h[2] - r.pos[2], 0]), r.rot).slice(0, 3); }
  // Place réelle d'un os, ou milieu des deux mains.
  place(nom, v = new T.Vector3()) { return v.setFromMatrixPosition(this.os[S.id[nom]].matrixWorld); }
  mains(v = new T.Vector3()) { this.g.updateMatrixWorld(true); this.place('hand_l', v); const w = this.place('hand_r', this.m2 ??= new T.Vector3()); v.add(w).multiplyScalar(.5); v.x += Math.cos(this.cap) * .09; v.z += Math.sin(this.cap) * .09; return v; }
  dispose() { this.sq.dispose(); this.mat.dispose(); }
}
// Trajet du ballon pendant la scène (Pose de JoueScene) : x devant le joueur, y hauteur, z côté.
export function ballonScene(ch, K, p, saut, r) {
  const D = CHARS[ch].cast, t = K * D; let X = .5, Y = .2, Z = 0;
  if (ch === 1) { const m = cl(K / .62); X = lerp(.45, -.25, cl(K * 1.6)); Y = K < .62 ? .25 + 3.25 * Math.sin(m * PI / 2) : lerp(3.5, 2.75, (K - .62) / .38); }
  else if (ch === 3) { if (K < .5) { const q = K / .5 * 4, n = Math.min(3, q | 0), f = q - n; X = .48; Y = (n === 2 ? .95 : .45) + Math.sin(f * PI) * (.55 + .4 * n); Z = Math.sin(q * PI) * .1; } else if (K < .76) { const f = (K - .5) / .26; X = .6 + .4 * Math.sin(f * PI); Y = .6 + Math.sin(f * PI * .62) * 2.35; } else { const f = (K - .76) / .24; X = .75; Y = lerp(2.78, .82, f * f); } }
  else if (ch === 4) { const q = cl(t / .64), a = t * 11, R = 1.7 * Math.min(1, q * 3) * (1 - .55 * q * q); X = Math.cos(a) * R; Z = Math.sin(a) * R; Y = saut + 1.5 + Math.sin(a * .5) * .45; if (t > .64) { const f = cl((t - .64) / (D - .64)), z = f < .55 ? lerp(1.5, .42, Math.sin(f / .55 * PI / 2)) : lerp(.42, .95, ((f - .55) / .45) ** 2), g = Math.min(1, f * 3); X = lerp(X, .62 + .14 * Math.sin(f * PI), g); Z = lerp(Z, .12 * Math.cos(f * PI), g); Y = lerp(Y, z, g); } }
  else { X = 1.5; Y = .2 + (K > .9 ? (K - .9) * 4 : 0); }
  const c = Math.cos(p.face), s = Math.sin(p.face); return r.set(p.x + c * X - s * Z, Math.max(.17, Y), p.z + s * X + c * Z);
}
