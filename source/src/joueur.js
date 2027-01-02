// Joueurs : corps, tenues et gestes du jeu PC. Les déclenchements reprennent FootMatch.cpp (départ, contact, vitesse, fondus).
// Aucune règle ici : on montre l'état calculé par sim.js.
import * as T from 'three'; import { modele, texture, squelette, marque } from './ressources.js'; import { ST, CHARS } from './sim.js'; import * as Pro from './pro.js';
export const NOMS = ['gardien', 'magma', 'granit', 'volt', 'nova'];
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), au = L => L[Math.random() * L.length | 0], PI = Math.PI;
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const vers = (r, v) => mul(mul([-r[0], -r[1], -r[2], r[3]], [...v, 0]), r).slice(0, 3); let S = null; const kits = new Map();
// Tenue d'un personnage pour une équipe et un niveau d'image. Léger : corps allégé et images réduites.
const noms = (ch, t, q) => { const n = NOMS[ch], p = `persos/peau_${n}${t ? '_1' : ''}${q ? '' : '_p'}.webp`; return { geo: `modeles/perso_${n}.geo`, peau: p, lueur: `persos/pouvoir_${n}.webp`, ...(q ? { relief: `persos/normale_${n}.webp`, matiere: `persos/matiere_${n}.webp` } : {}) }; };
export async function charge(q, liste, avance) {
  const L = liste.map(([ch, t]) => [ch + '-' + t + '-' + (q ? 1 : 0), noms(ch, t, q)]).filter(([k]) => !kits.has(k)); let fait = 0; const P = [squelette().then(s => { S = s; }), ...L.map(async ([k, n]) => { const [g, peau, lueur, relief, mat] = await Promise.all([modele(n.geo), texture(n.peau), texture(n.lueur), n.relief && texture(n.relief, { srgb: false }), n.matiere && texture(n.matiere, { srgb: false })]); kits.set(k, { geo: g[q ? 'haut' : 'bas'], peau, lueur, relief, mat, noms: Object.values(n) }); })];
  for (const p of P) p.then(() => avance?.(++fait / P.length), () => { }); await Promise.all(P);
}
export const pret = (q, liste) => !!S && liste.every(([ch, t]) => kits.has(ch + '-' + t + '-' + (q ? 1 : 0)));
const LOIN = 30, BRAS = ['clavicle', 'upperarm', 'lowerarm', 'hand'].flatMap(x => [x + '_l', x + '_r']), COUCHE = /^(plonge|chute|glisse|bouscule2|retourne|scorpion|ciseau|fauche)/, JOIES = ['but1', 'but2', 'but3', 'joie2'];
// Personnages d'origine : leurs textures ne changent jamais. En match de club, seul le bleu de la tenue prend la couleur du club.
// En belle image, la texture elle-même donne du relief : fissures creusées, coutures, grain du tissu et de la peau.
const affine = (m, c, q) => {
  const u = { value: new T.Color(c || 0) }, fin = q >= 2; if (!c && !fin) { m.onBeforeCompile = () => { }; m.customProgramCacheKey = () => 'orig'; return; } m.customProgramCacheKey = () => 'orig' + (c ? 'c' : '') + (fin ? 'f' : '');
  m.onBeforeCompile = s => {
    s.uniforms.uClub = u; let f = s.fragmentShader, v = s.vertexShader; f = f.replace('#include <common>', '#include <common>\nuniform vec3 uClub;varying vec3 vR;float haO(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float noO(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(haO(i),haO(i+vec3(1,0,0)),f.x),mix(haO(i+vec3(0,1,0)),haO(i+vec3(1,1,0)),f.x),f.y),mix(mix(haO(i+vec3(0,0,1)),haO(i+vec3(1,0,1)),f.x),mix(haO(i+vec3(0,1,1)),haO(i+vec3(1,1,1)),f.x),f.y),f.z);}');
    v = v.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;');
    let map = '#include <map_fragment>\n'; if (fin) map += '{vec3 fl=texture2D(map,vMapUv,2.).rgb;diffuseColor.rgb=max(diffuseColor.rgb+clamp((sampledDiffuseColor.rgb-fl)*.55,-.12,.12)*diffuse,0.);}\n';
    if (c) map += '{vec3 c=diffuseColor.rgb;float k=smoothstep(.06,.16,(c.g-c.r)/max(c.b,.004))*smoothstep(1.15,1.6,c.b/max(c.g,.002));diffuseColor.rgb=mix(c,uClub*clamp(c.b/.2,.12,1.5),k);}\n';
    f = f.replace('#include <map_fragment>', map);
    if (fin) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float pr=1.-smoothstep(5.,16.,length(vViewPosition));if(pr>0.){vec2 e=vec2(1./2048.,0.);const vec3 Y=vec3(.3,.59,.11);float h0=sqrt(dot(texture2D(map,vMapUv).rgb,Y)),hx=sqrt(dot(texture2D(map,vMapUv+e.xy).rgb,Y))-h0,hy=sqrt(dot(texture2D(map,vMapUv+e.yx).rgb,Y))-h0;vec2 g=vec2(hx,hy);g=clamp(g,-.12,.12)*3.2*pr;normal=normalize(normal-normalize(tbn[0])*g.x-normalize(tbn[1])*g.y);
float fw=max(fwidth(vR.x),max(fwidth(vR.y),fwidth(vR.z))),a=1.-smoothstep(.0004,.0016,fw);if(a>0.){vec3 w=vec3(noO(vR*900.),noO(vR*900.+7.),noO(vR*900.+13.))-.5;normal=normalize(normal+w*.22*a*pr);}}}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-.10+.16*noO(vR*260.),.12,1.);');
    s.fragmentShader = f; s.vertexShader = v;
  }; m.needsUpdate = true;
};
export class Joueur {
  // `pro` : { l: apparence, k: tenue du club } pour un joueur humain du mode Club.
  constructor(ch, team, q, pro) {
    this.ch = ch; this.team = team; this.tenue = team; if (pro?.l.o) { this.teinte = pro.k.c1; this.rond = pro.k.rond ?? pro.k.c1; this.tenue = 0; pro = null; } this.pro = pro || null; const OS = pro ? Pro.os(pro.l) : null, lieu = i => OS ? OS[i] : S.os[i].pos; this.g = new T.Group(); this.corps = new T.Group(); this.g.add(this.corps); this.g.name = 'joueur:' + NOMS[ch]; const N = S.n;
    this.os = S.os.map(b => { const o = new T.Bone(); o.name = b.n; return o; }); S.os.forEach((b, i) => { const { p, q } = S.loc[i]; this.os[i].position.fromArray(OS && b.p >= 0 ? vers(S.os[b.p].rot, OS[i].map((x, a) => x - OS[b.p][a])) : p); this.os[i].quaternion.fromArray(q); if (b.p >= 0) this.os[b.p].add(this.os[i]); });
    const inv = S.os.map((b, i) => new T.Matrix4().compose(new T.Vector3(...lieu(i)), new T.Quaternion(...b.rot), new T.Vector3(1, 1, 1)).invert()); this.sq = new T.Skeleton(this.os, inv); this.mat = pro ? Pro.matiere(pro.l, pro.k, !ch, q) : new T.MeshStandardMaterial({ roughness: 1, metalness: 0, emissive: 0xffffff, emissiveIntensity: .15, envMapIntensity: 1 });
    if (!pro) this.mat.color.setScalar(1.35);  this.maille = new T.SkinnedMesh(new T.BufferGeometry(), this.mat); this.maille.frustumCulled = false; this.maille.castShadow = true; this.maille.receiveShadow = true; this.corps.add(this.os[0], this.maille); this.maille.bind(this.sq, new T.Matrix4()); this.habille(q);
    for (const k of ['o', 'av', 'x', 'y', 'pu', 'pv']) { this[k] = new Float32Array(N * 4); this[k + 'h'] = new Float32Array(3); } this.o.set(S.loc.flatMap(l => l.q)); this.oh.set(S.os[S.id.pelvis].pos); this.pu.set(this.o); this.pv.set(this.o); this.puh.set(this.oh); this.pvh.set(this.oh); this.el = new Float32Array(N); this.elh = [0, 0, 0]; this.regard = this.pg = this.vl = this.elan = 0;
    this.phase = Math.random(); this.repos = Math.random() * 2.5; this.fd = 0; this.ft = 0; this.ge = null; this.st = -1; this.stT = 0; this.cap = null; this.pente = this.avant = this.lueur = this.dv = this.demi = this.saut = this.vs = this.prise = 0; this.depuis = 9; this.appuis = 0; this.journal = [];
  }
  habille(q) { if (this.pro) { const { l, k } = this.pro, e = Pro.echelle(l); this.maille.geometry = Pro.geometrie(l, !this.ch, q); if (this.qm !== undefined && !!q !== this.qm) { this.mat.userData.kit.dispose(); this.mat.dispose(); this.mat = this.maille.material = Pro.matiere(l, k, !this.ch, q); } this.qm = !!q; this.corps.scale.setScalar(e); marque(this.maille, 'modeles/pro_m.geo', 'modeles/pro_f.geo', 'gestes.geo', 'courses.geo', 'mixamo.geo', 'modeles/squelette.json'); return true; } const k = kits.get(this.ch + '-' + this.tenue + '-' + (q ? 1 : 0)), m = this.mat; if (!k) return false; this.maille.geometry = k.geo; m.map = k.peau; m.emissiveMap = k.lueur; m.normalMap = k.relief || null; m.normalScale.set(1.5, -1.5); affine(m, this.teinte, q); m.roughnessMap = k.mat || null; m.roughness = k.mat ? 1 : .7; m.needsUpdate = true; marque(this.maille, ...k.noms, 'gestes.geo', 'courses.geo', 'mixamo.geo', 'modeles/squelette.json'); return true; }
  // --- Gestes
  joue(nom, { de = 0, v = 1, fi = .06, fo = .2, coupe, suite, tient } = {}) {
    if (nom.endsWith('_m') && !S.g[nom.slice(0, -2)]?.d.miroir) nom = nom.slice(0, -2); const c = S.clip(nom); this.fige(fi); const lie = COUCHE.test(nom); if (lie && suite === undefined) suite = [nom.startsWith('glisse') ? 'releve2' : 'releve', { de: nom.startsWith('glisse') ? .2 : 0, v: 1.75, fi: .1, fo: .18 }];
    this.ge = { nom, c, t: cl(de, 0, c.t - .02), v, fin: coupe ? Math.min(c.t, de + coupe * v) : c.t, fo, suite, tient, lie }; this.depuis = 0; this.journal.push(nom); if (this.journal.length > 60) this.journal.shift(); return this.ge;
  }
  // Raccord par inertie : on garde l'écart et l'élan de chaque os au moment du changement, puis on les amortit. Les jambes rejoignent vite le geste (le contact reste juste), le buste et les bras suivent plus souplement.
  fige(d) { this.ft = 0; this.fd = d * 1.9 + .08; this.fj = d * 1.6 + .02; this.neuf = true; }
  ecart() {
    const a = this.av, b = this.avh, P = this.pu, Q = this.pv, X = this.x, dt = this.pdt || 1 / 60; this.neuf = false;
    for (let j = 0; j < S.n; j++) {
      const k = j * 4, log = (A, B) => { let x = A[k + 3] * -B[k] + A[k] * B[k + 3] + A[k + 1] * -B[k + 2] - A[k + 2] * -B[k + 1], y = A[k + 3] * -B[k + 1] - A[k] * -B[k + 2] + A[k + 1] * B[k + 3] + A[k + 2] * -B[k], z = A[k + 3] * -B[k + 2] + A[k] * -B[k + 1] - A[k + 1] * -B[k] + A[k + 2] * B[k + 3], w = A[k + 3] * B[k + 3] + A[k] * B[k] + A[k + 1] * B[k + 1] + A[k + 2] * B[k + 2]; if (w < 0) { x = -x; y = -y; z = -z; w = -w; } const l = Math.hypot(x, y, z), t = 2 * Math.atan2(l, w); return l > 1e-6 ? [x / l, y / l, z / l, t] : [0, 1, 0, 0]; };
      const e = log(P, X), w = log(P, Q); a.set(e, k); this.el[j] = cl((w[0] * e[0] + w[1] * e[1] + w[2] * e[2]) * w[3] / dt, -25, 0);
    }
    for (let k = 0; k < 3; k++) { b[k] = this.puh[k] - this.xh[k]; const v = (this.puh[k] - this.pvh[k]) / dt; this.elh[k] = b[k] * v < 0 ? cl(v, -6, 6) : 0; }
  }
  inertie() {
    const o = this.o, x = this.x, a = this.av, am = (x0, v0, T) => { if (v0 * x0 < 0) T = Math.min(T, -5 * x0 / v0); const t = this.ft; if (t >= T || !x0) return 0; const g = x0 < 0 ? -1 : 1, X = x0 * g, V = v0 * g, A = Math.max(0, (-8 * V * T - 20 * X) / (T * T)), q = A * T * T; return g * (((-(q + 6 * V * T + 12 * X) / (2 * T ** 5) * t + (3 * q + 16 * V * T + 30 * X) / (2 * T ** 4)) * t - (3 * q + 12 * V * T + 20 * X) / (2 * T ** 3)) * t * t * t + A / 2 * t * t + V * t + X); };
    for (let j = 0; j < S.n; j++) { const k = j * 4, t = am(a[k + 3], this.el[j], j === 1 || (j > 13 && j < 18) || j > 21 ? this.fj : this.fd) / 2; if (!t) { for (let i = k; i < k + 4; i++) o[i] = x[i]; continue; } const s = Math.sin(t), c = Math.cos(t), X = a[k] * s, Y = a[k + 1] * s, Z = a[k + 2] * s, bx = x[k], by = x[k + 1], bz = x[k + 2], bw = x[k + 3]; o[k] = c * bx + X * bw + Y * bz - Z * by; o[k + 1] = c * by - X * bz + Y * bw + Z * bx; o[k + 2] = c * bz + X * by - Y * bx + Z * bw; o[k + 3] = c * bw - X * bx - Y * by - Z * bz; }
    for (let k = 0; k < 3; k++) this.oh[k] = this.xh[k] + am(this.avh[k], this.elh[k], this.fj);
  }
  // Fin d'un geste : la foulée reprend sur l'appui le plus proche de la position des jambes.
  cale(v, balle) {
    if (v < 1) return; const c = S.foulee(v > 6 ? 'sprint' : v < 2 ? 'walk' : balle ? 'drib' : 'jog'); let m = 1e9, f = 0;
    for (let i = 0; i < 24; i++) { this.ech(c, (i / 24 + c.ph) % 1 * c.t, this.y, this.yh); let d = 0; for (const j of [14, 15, 22, 23]) { const k = j * 4; d += 1 - Math.abs(this.y[k] * this.pu[k] + this.y[k + 1] * this.pu[k + 1] + this.y[k + 2] * this.pu[k + 2] + this.y[k + 3] * this.pu[k + 3]); } if (d < m) { m = d; f = i / 24; } } this.phase = f;
  }
  ech(c, t, q, h) { const f = cl(t * 30, 0, c.n - 1), i = Math.min(c.n - 2, f | 0), u = f - i, n = S.n * 4, a = i * n, b = a + n; for (let k = 0; k < n; k += 4) { let l = 0; for (let x = k; x < k + 4; x++) { q[x] = c.q[a + x] + (c.q[b + x] - c.q[a + x]) * u; l += q[x] * q[x]; } l = 1 / Math.sqrt(l || 1); for (let x = k; x < k + 4; x++) q[x] *= l; } for (let k = 0; k < 3; k++) h[k] = c.h[i * 3 + k] + (c.h[i * 3 + 3 + k] - c.h[i * 3 + k]) * u; }
  mele(a, ah, b, bh, u, o, oh, os) { const go = j => { const k = j * 4, s = a[k] * b[k] + a[k + 1] * b[k + 1] + a[k + 2] * b[k + 2] + a[k + 3] * b[k + 3] < 0 ? -1 : 1; let l = 0; for (let x = k; x < k + 4; x++) { o[x] = a[x] * (1 - u) + b[x] * s * u; l += o[x] * o[x]; } l = 1 / Math.sqrt(l || 1); for (let x = k; x < k + 4; x++) o[x] *= l; }; if (os) { for (const j of os) go(j); return; } for (let j = 0; j < S.n; j++) go(j); for (let k = 0; k < 3; k++) oh[k] = lerp(ah[k], bh[k], u); }
  // Marche, course et sprint mélangés sur la même foulée : le pied posé suit la vraie vitesse.
  course(v, balle, arriere, dt) {
    this.vl = lerp(this.vl, v, 1 - Math.exp(-14 * dt)); const reel = v; v = this.vl; const L = ['idle', 'walk', balle ? 'drib' : 'jog', 'sprint'].map((n, i) => i ? S.foulee(n) : S.clip(n)), V = [0, L[1].v, L[2].v, L[3].v]; let i = 0; while (i < 2 && v > V[i + 1]) i++; const u = cl((v - V[i]) / (V[i + 1] - V[i])), pas = i ? lerp(L[i].pas, L[i + 1].pas, u) : L[1].pas;
    this.phase = (this.phase + (arriere ? -1 : 1) * reel / pas * dt + 1) % 1; this.repos = (this.repos + dt) % L[0].t; const t = k => k ? (this.phase + L[k].ph) % 1 * L[k].t : this.repos; this.ech(L[i], t(i), this.x, this.xh); if (u > .001) { this.ech(L[i + 1], t(i + 1), this.y, this.yh); this.mele(this.x, this.xh, this.y, this.yh, i ? u : Math.sqrt(u), this.x, this.xh); }
  }
  tourne(j, a) { let w = [0, 0, 0, 1]; const ch = []; for (let p = S.os[j].p; p >= 0; p = S.os[p].p) ch.push(p); for (const p of ch.reverse()) w = mul(w, p ? Array.from(this.o.subarray(p * 4, p * 4 + 4)) : S.os[0].rot); const y = [0, Math.sin(a / 2), 0, Math.cos(a / 2)], c = [-w[0], -w[1], -w[2], w[3]]; const r = mul(mul(mul(c, y), w), Array.from(this.o.subarray(j * 4, j * 4 + 4))), l = Math.hypot(...r) || 1; this.o.set(r.map(x => x / l), j * 4); }
  gauche(b, p) { const f = this.cap ?? p.face; return -(b.x - p.x) * Math.sin(f) + (b.z - p.z) * Math.cos(f) < -.06; }
  // --- Événements du match
  evenement(e, p, s) {
    const b = s.ball, v = Math.hypot(p.vx, p.vz), run = cl(v / 7), G = this.gauche(b, p), m = (a, c) => G === c ? a : a + '_m', AV = .07;
    const frappe = (nom, contact, vite, apres, o = {}) => this.joue(nom, { de: Math.max(0, contact - AV * vite), v: vite, fi: .05, coupe: AV + apres, ...o });
    switch (e.k) {
      case 'kick': { const sol = e.v < .55, V = Math.hypot(b.vx, b.vz), r = 1 + .35 * run, ap = lerp(.26, .11, run); if (!p.s) { V > 15 || b.vy > 6 ? this.joue('degage', { de: .22, v: 1.2, fi: .06, fo: .25 }) : this.joue('lance', { de: .3, v: 1.25, fi: .06, fo: .25 }); return AV; } if (this.scene) { this.scene = null; return AV; } sol ? (b.owner >= 0 || V > 10.3 ? frappe(m('passint', false), .28, r, ap) : frappe(m('passe', false), .1, r, ap)) : frappe(m('tircourt', true), .16, r, ap); return AV; }
      case 'shot': {
        const r = 1 + .35 * run, ap = lerp(.44, .26, run); if (this.scene) { this.scene = null; if (e.type === 6) this.joue('sp0', { de: .3, v: 1.5 }); return AV; } if (p.st === ST.VOLLEY) { this.volee(p, b); return AV; }
        if (e.km > 92) frappe(...(Math.random() < .45 ? [m('tirdemi', false), .05] : [m('puissante', true), .34]), r, ap); else if (this.ch === 4 && Math.random() < .25) frappe(m('rabona', false), .2, r, ap); else frappe(m('tircourt', true), .16, r, ap); return AV;
      }
      case 'swing': this.joue('tacle', { de: .02, v: 1.25, fi: .04 }); break; case 'block': this.joue(m('contre', false), { de: .1, v: 1.15, fi: .04 }); break;
      case 'wave': this.joue(this.ch === 2 ? 'sp0' : 'sp3', { de: .3, v: 1.5 }); break;
      case 'take': if (!p.s) { this.attrape(b.y); break; } if (this.ge && !this.ge.tient && this.depuis < .3) break; if (b.y > 1) this.joue('poitrine', { de: .16, v: 1.1, fi: .05 }); else if (b.y > .52) this.joue(m('cuisse', false), { de: .07, v: 1.1, fi: .05 }); else if (v < 2.3 && e.passe) this.joue(m('amorti', false), { de: .11, v: 1.3 }); break;
    } return 0;
  }
  volee(p, b) { const de = (n, c) => this.joue(n, { de: c - .07, v: 1.1, fi: .05, fo: .25 }), G = this.gauche(b, p); if (p.volK === 2) b.y < 1.25 && Math.random() < .5 ? de('scorpion', .26) : Math.random() < .5 ? this.joue('ciseau', { de: .42, v: 1.3, fi: .06, suite: ['relciseau', { v: 1.9, fi: .12, fo: .2 }] }) : de('retourne', .33); else if (p.volK === 1) b.y < 1.35 ? de('plongeante', .32) : de(Math.random() < .5 ? 'tete' : 'tete2', this.ge ? .2 : .25); else de(G ? 'volee_m' : 'volee', .28); }
  attrape(y) { if (this.ge?.lie) return; y > 1.75 ? this.joue('captehaut', { fi: .05 }) : y < .7 ? this.joue('ramasse', { de: .1, v: 1.3, fi: .07 }) : y < .95 ? this.joue('captegenou', { fi: .05 }) : this.joue('captemx', { de: .08, v: 1.1, fi: .06 }); }
  // --- Changements d'état
  etat(p, s, dt) {
    const b = s.ball, neuf = p.st !== this.st || (p.st !== ST.CHEER && p.st !== ST.SAD && p.st !== ST.HOLD && p.st !== ST.CAST && p.stT > this.stT + .1), av = this.st; this.st = p.st; this.stT = p.stT; if (!neuf) return;
    if (av === ST.CHEER || av === ST.SAD) { if (this.ge) { this.fige(.2); this.ge = null; } } if (this.depuis < .15 && p.st !== ST.STUN && p.st !== ST.DIVE) return;
    switch (p.st) {
      case ST.KICK: if (!this.scene) this.joue('passe', { de: .05, fi: .05 }); break;
      case ST.VOLLEY: if (this.ge?.nom !== 'retourne') this.volee(p, b); break;
      case ST.SLIDE: if (Math.random() < .6) { const g = this.gauche(b, p) ? '_m' : ''; this.joue('glissemx' + g, { de: .1, v: 1.3, fi: .06, suite: ['relglisse' + g, { v: 1.8, fi: .08, fo: .18 }] }); break; } this.joue(this.gauche(b, p) ? 'glisse_m' : 'glisse', { de: .17, v: .86, fi: .05, fo: .12 }); break;
      case ST.TRICK: if (p.tour === 1) this.joue('sombrero', { de: .3, v: 1.25, fi: .04, fo: .15 }); else if (p.tour === 2) this.joue('passe', { v: 1.5, fi: .05, fo: .12 }); else if (p.tour === 3) this.joue('controle', { v: 1.4, fi: .05, fo: .12 }); else if (p.hook) this.joue(wrap(p.face - (this.cap ?? p.face)) > 0 ? 'elast_m' : 'elast', { de: .2, v: p.tour === 4 ? 1.75 : 2.2, fi: .04, fo: .12, coupe: p.tour === 4 ? .4 : .34 }); else this.joue('roulette', { de: .05, v: 2.4, fi: .04, fo: .1 }); break;
      case ST.STUN: { const t = p.stT; if (t < .73) { this.joue(au(['bouscule', 'bouscule3', 'chocface']), { fi: .05 }); break; } const n = au(['chute', 'chute2', 'chute3', 'fauche', 'fauche_m']), c = S.clip(n), A = t + .12, r = cl(c.t / (A - .36), 1, 1.7); this.joue(n, { v: r, fi: .05, suite: [n.startsWith('fauche') ? n.replace('fauche', 'relfauche') : 'releve', { v: cl(S.clip('releve').t / Math.max(.2, A - c.t / r), 1.6, 2.6), fi: .1, fo: .18 }] }); break; }
      case ST.DIVE: { const tt = Math.abs(b.vx) > 2 ? (p.x - b.x) / b.vx : .1, t = tt > 0 && tt < .8 ? tt : .1, d = p.diveD * (Math.cos(p.face) > 0 ? 1 : -1) > 0, y = p.diveY, B = Math.random() < .5, [n, c, base, rel] = y < .95 ? B ? ['plongebloc', .5, true, 'relbloc'] : ['plongebloc2', .55, false, 'relbloc2'] : y < 1.35 && Math.abs(p.vz) < 4 ? ['plongecapte', .17, true, 'relplonge'] : ['plongemx', .65, true, 'relplonge'], m = d === base ? '' : '_m', w = n === 'plongecapte' ? 1 : 1.15; this.joue(n + m, { de: Math.max(0, c - t * w), v: t * w > c ? Math.max(.6, c / t) : w, fi: .06, fo: .2, suite: [rel + m, { v: 1.7, fi: .14, fo: .2 }] }); break; }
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
    let d = v > .5 ? wrap(Math.atan2(p.vz, p.vx) - this.cap) : 0, ar = false; if (!droit && p.st !== ST.HOLD && p.st !== ST.CHEER) d = 0; if (Math.abs(d) > (this.recul ? 1.6 : 1.9)) { d = wrap(d + PI); ar = true; } this.recul = ar; const la = !p.s && !balle && !this.ge && v > .5 && v < 4.5 ? wrap(Math.atan2(p.vz, p.vx) - this.cap) : 0, cote = Math.abs(Math.sin(la)) > .7; this.chas = cl((this.chas || 0) + (cote ? dt : -dt) * 7); if (cote) { d = 0; this.chm = la > 0 ? 'chasse_m' : 'chasse'; } this.dv = lerp(this.dv, cl(d, -1.2, 1.2), 1 - Math.exp(-12 * dt));
    const G = this.ge; if (!G) this.course(p.st === ST.DIVE || p.st === ST.STUN ? 0 : v, balle && !!p.s, ar, dt);
    if (!p.s && !balle && v < .6 && !G) { this.ech(S.clip('garde'), this.repos % S.clip('garde').t, this.y, this.yh); this.garde = Math.min(1, (this.garde || 0) + dt * 4); this.mele(this.x, this.xh, this.y, this.yh, this.garde, this.x, this.xh); } else this.garde = Math.max(0, (this.garde || 0) - dt * 4);
    // Gardien : pas chassés sur sa ligne, et consignes à la défense quand le ballon est loin.
    if (this.chas > 0 && !G) { const c = S.clip(this.chm); this.pchas = ((this.pchas || 0) + Math.min(2.8, v / 1.16) * dt) % 1; this.ech(c, this.pchas * c.t, this.y, this.yh); this.mele(this.x, this.xh, this.y, this.yh, this.chas * this.chas * (3 - 2 * this.chas), this.x, this.xh); }
    if (!p.s) { const loin = !balle && !G && Math.hypot(b.x - p.x, b.z - p.z) > 13, c = S.clip('dirige'); this.ordre = (this.ordre ?? -3 - Math.random() * 6) + dt; if (this.ordre > c.t) this.ordre = -6 - Math.random() * 8; if (!loin && this.ordre > 0) this.ordre = Math.max(this.ordre, c.t - .25); const u = cl(Math.min(this.ordre, c.t - this.ordre) * 4); if (u > 0 && !G) { this.ech(c, this.ordre, this.y, this.yh); this.mele(this.x, null, this.y, null, u, this.x, null, this.bras ??= BRAS.map(n => S.id[n])); } }
    if (G) { G.t += dt * G.v; this.ech(G.c, Math.min(G.t, G.fin), this.x, this.xh); if (G.t >= G.fin && !G.tient) { const n = G.suite; if (n) this.joue(...n); else { this.fige(G.fo); this.ge = null; this.cale(v, balle && !!p.s); } this.depuis = 1; } }
    if (this.neuf && this.ge === G) this.ecart(); this.ft += dt; if (this.neuf) { this.o.set(this.pu); this.oh.set(this.puh); } else if (this.ft < this.fd) this.inertie(); else { this.o.set(this.x); this.oh.set(this.xh); }
    { const a = this.pv, h = this.pvh; this.pv = this.pu; this.pvh = this.puh; this.pu = a; this.puh = h; a.set(this.o); h.set(this.oh); this.pdt = dt || 1 / 60; }
    this.pg = lerp(this.pg, this.ge ? 0 : 1, 1 - Math.exp(-14 * dt)); const dv = this.dv * this.pg; if (Math.abs(dv) > .03) { this.tourne(S.id.pelvis, -dv); for (const n of ['spine_01', 'spine_03', 'spine_05']) this.tourne(S.id[n], dv / 3); }
    // Le regard suit le ballon, sauf au sol, en fête ou dans un geste qui occupe tout le corps.
    { const X = b.x - p.x, Z = b.z - p.z, libre = !this.scene && Math.hypot(X, Z) > 1.2 && (p.st === ST.RUN || (p.st === ST.KICK && !this.ge)) && (!this.ge || !this.ge.lie), a = wrap(Math.atan2(Z, X) - this.cap); this.regard = lerp(this.regard, libre && Math.abs(a) < 2.3 ? cl(a, -1.1, 1.1) * (this.ge ? .4 : 1) : 0, 1 - Math.exp(-7 * dt)); if (Math.abs(this.regard) > .03) { this.tourne(S.id.spine_05, -this.regard * .15); this.tourne(S.id.neck_01, -this.regard * .35); this.tourne(S.id.head, -this.regard * .4); } }
    // Ballon dans les mains : les bras gardent la prise pendant qu'il se relève ou se place.
    this.prise = cl(this.prise + (balle && !p.s && (!G || G.nom.startsWith('rel')) ? dt * 6 : -dt * 9)); if (this.prise > 0) { const c = S.clip('capte'); this.ech(c, c.t, this.y, this.yh); this.mele(this.o, null, this.y, null, this.prise, this.o, null, this.bras ??= BRAS.map(n => S.id[n])); }
    for (let j = 1; j < S.n; j++) this.os[j].quaternion.fromArray(this.o, j * 4); this.os[S.id.pelvis].position.fromArray(this.local(this.oh));
    // Penché dans les virages et vers l'avant à pleine vitesse.
    const k = 1 - Math.exp(-7 * dt); if (dt > 0) { this.elan = lerp(this.elan, cl((v - (this.va ?? v)) / dt, -14, 14), 1 - Math.exp(-9 * dt)); this.va = v; } const pl = droit && !G ? cl(vir * v * .012, -.23, .23) : 0, pa = droit && !G && Math.abs(d) < .8 && !ar ? .13 * cl((v - 3) / 4) + cl(this.elan * .014, -.13, .12) : 0; this.pente = lerp(this.pente, pl, k); this.avant = lerp(this.avant, pa, k);
    this.g.position.set(p.x, this.saut, p.z); this.g.rotation.y = PI / 2 - this.cap + this.demi; this.corps.rotation.set(this.avant, 0, this.pente, 'YXZ');
    const L = this.ch ? p.st === ST.CAST || p.aura > 0 || p.dash ? 1.8 : p.pow >= 1 ? 1 : p.pow * .25 : 0; this.lueur = lerp(this.lueur, L, 1 - Math.exp(-5 * dt)); this.mat.emissiveIntensity = this.pro ? this.lueur * .45 : (this.ch === 1 ? .75 + .2 * Math.sin(this.repos * 5) : .35) + this.lueur * 2.6;
  }
  local(h) { const r = S.os[0], c = [-r.rot[0], -r.rot[1], -r.rot[2], r.rot[3]]; return mul(mul(c, [h[0] - r.pos[0], h[1] - r.pos[1], h[2] - r.pos[2], 0]), r.rot).slice(0, 3); }
  // Place réelle d'un os, ou milieu des deux mains.
  place(nom, v = new T.Vector3()) { return v.setFromMatrixPosition(this.os[S.id[nom]].matrixWorld); }
  mains(v = new T.Vector3()) { this.g.updateMatrixWorld(true); this.place('hand_l', v); const w = this.place('hand_r', this.m2 ??= new T.Vector3()); v.add(w).multiplyScalar(.5); v.x += Math.cos(this.cap) * .09; v.z += Math.sin(this.cap) * .09; return v; }
  dispose() { this.mat.userData.kit?.dispose(); this.sq.dispose(); this.mat.dispose(); }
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
