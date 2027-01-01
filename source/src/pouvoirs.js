// Pouvoirs du jeu PC : dragon de Magma, séisme de Granit, foudre de Volt, tornade cosmique de Nova, avec leurs vrais modèles.
// Formules reprises de FootMatch.cpp (Dragon, Pic, Anneau, MajElements, Element) et des matières de foot_decor.py, en mètres.
// Les bêtes de Granit, Volt et Nova ont été modélisées pour le jeu PC mais n'y étaient pas encore posées : leur mise en scène est propre à cette version.
import * as T from 'three'; import { modele, texture, marque } from './ressources.js';
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, R = (a, b) => a + Math.random() * (b - a), PI = Math.PI, UP = V3(0, 1, 0), lerp = (a, b, u) => a + (b - a) * u;
let K = null;
export const pret = () => !!K;
let enCours = null; export const charge2 = a => K ? Promise.resolve() : enCours ??= charge(a).finally(() => { enCours = null; });
export async function charge(avance) {
  const B = ['requin', 'aigle', 'aile1', 'aile2', 'rcorps', 'rtete', 'rpatte'], D = ['corps', 'tete', 'patte', 'queue'], k = { t: { value: 0 } }; let n = 0; const P = [], L = (nom, p) => P.push(p.then(v => { k[nom] = v; avance?.(++n / P.length); }));
  L('dragon', modele('modeles/dragon.geo')); L('betes', modele('modeles/betes.geo')); L('elem', modele('modeles/elements.geo'));
  for (const d of D) for (const e of ['', '_e']) L('dragon_' + d + e, texture(`textures/dragon_${d}${e}.webp`)); for (const b of B) for (const e of ['', '_e']) L('bete_' + b + e, texture(`textures/bete_${b}${e}.webp`)); L('roche', texture('textures/elem_roche.webp', { repete: true })); L('roche_e', texture('textures/elem_roche_e.webp', { repete: true })); L('vent', texture('textures/elem_vent.webp', { repete: true })); L('galaxie', texture('textures/elem_galaxie.webp'));
  await Promise.all(P);
  // Matière éclairée de l'intérieur : lueur qui bat et liseré de la bête sur les bords.
  const vive = (map, e, base, bat, vit, halo, rug, opt = {}) => { const m = new T.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: e, roughness: rug, metalness: 0, transparent: !!halo, alphaTest: .02, side: halo ? T.DoubleSide : T.FrontSide, ...opt }); m.onBeforeCompile = s => { s.uniforms.uT = k.t; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <emissivemap_fragment>', `totalEmissiveRadiance*=texture2D(emissiveMap,vEmissiveMapUv).rgb*(${base.toFixed(2)}+${bat.toFixed(2)}*sin(uT*${vit.toFixed(1)}));`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${halo ? `totalEmissiveRadiance+=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),5.)*vec3(${halo.join()});` : ''}`); }; m.customProgramCacheKey = () => [base, bat, vit, halo].join(); return m; };
  k.mD = {}; for (const d of D) k.mD[d] = vive(k['dragon_' + d], k['dragon_' + d + '_e'], 1.7, .5, 7, ['.75', '.14', '.015'], .42);
  const H = { requin: ['.33', '.24', '.022'], aigle: ['.165', '.066', '.42'], aile1: ['.165', '.066', '.42'], aile2: ['.165', '.066', '.42'] }; k.mB = {}; for (const b of B) k.mB[b] = vive(k['bete_' + b], k['bete_' + b + '_e'], b[0] === 'r' && b !== 'requin' ? 1.35 : 2.3, b[0] === 'r' && b !== 'requin' ? .4 : .7, 7, H[b] || ['.018', '.176', '.055'], .45);
  k.mR = vive(k.roche, k.roche_e, 3.2, 1.1, 8, null, .88);
  const lum = (frag, u = {}) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uT: k.t, f: { value: 1 }, ...u }, vertexShader: 'varying vec2 u;void main(){u=uv;vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}', fragmentShader: 'uniform float uT,f;uniform sampler2D m;varying vec2 u;void main(){' + frag + '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  // Le navigateur n'a pas d'exposition automatique : l'intensité additive d'origine est ramenée à la même lecture à l'écran.
  k.mF = lum('gl_FragColor=vec4(vec3(1.5,.92,.2)*f,1.);'); k.mV = lum('vec4 c=texture2D(m,u+vec2(-.45*uT,0.));gl_FragColor=vec4(c.rgb*c.rgb*c.a*2.2*f*smoothstep(0.,.1,1.-u.y)*smoothstep(0.,.06,u.y),1.);', { m: { value: k.vent } }); k.mG = lum('vec4 c=texture2D(m,u);gl_FragColor=vec4(c.rgb*c.rgb*c.a*2.4*f,1.);', { m: { value: k.galaxie } });
  K = k;
}
const TX = { D: d => [`textures/dragon_${d}.webp`, `textures/dragon_${d}_e.webp`, 'modeles/dragon.geo'], B: b => [`textures/bete_${b}.webp`, `textures/bete_${b}_e.webp`, 'modeles/betes.geo'], E: (...x) => [...x.map(y => `textures/elem_${y}.webp`), 'modeles/elements.geo'] };
const maille = (g, m, no, ombre = true) => { const o = new T.Mesh(g, m); o.castShadow = ombre; o.visible = false; o.frustumCulled = false; return marque(o, ...no); };
// Oriente un objet : x vers l'avant, y vers le haut.
const M4 = new T.Matrix4(), A = V3(), B2 = V3(), C = V3(), Q = new T.Quaternion();
const vers = (o, axe, tangage = 0) => { A.copy(axe).normalize(); if (Math.abs(A.y) > .995) A.x += .1; C.crossVectors(A, UP).normalize(); B2.crossVectors(C, A); M4.makeBasis(A, B2, C); o.quaternion.setFromRotationMatrix(M4); if (tangage) o.quaternion.multiply(Q.setFromAxisAngle(C.set(0, 0, 1), tangage)); };

const N = 38, PAS = .27;
class Dragon {
  constructor(g) {
    this.g = new T.Group(); this.g.visible = false; g.add(this.g); const c = K.dragon.corps, n = c.attributes.position.count, bb = c.boundingBox; this.n = n; this.src = c.attributes.position.array; this.sn = c.attributes.normal.array; this.a = Float32Array.from({ length: n }, (_, i) => (this.src[i * 3] - bb.min.x) / (bb.max.x - bb.min.x));
    const G = this.geo = new T.BufferGeometry(), uv = new Float32Array(n * 18 * 2), ix = new Uint32Array(c.index.count * 18); for (let k = 0; k < 18; k++) { uv.set(c.attributes.uv.array, k * n * 2); for (let i = 0; i < c.index.count; i++) ix[k * c.index.count + i] = c.index.array[i] + k * n; } G.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 18 * 3), 3)); G.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 18 * 3), 3)); G.setAttribute('uv', new T.BufferAttribute(uv, 2)); G.setIndex(new T.BufferAttribute(ix, 1));
    this.corps = maille(G, K.mD.corps, TX.D('corps')); this.tete = maille(K.dragon.tete, K.mD.tete, TX.D('tete')); this.queue = maille(K.dragon.queue, K.mD.queue, TX.D('queue')); this.pattes = [0, 1, 2, 3].map(() => maille(K.dragon.patte, K.mD.patte, TX.D('patte'))); for (const o of [this.corps, this.tete, this.queue, ...this.pattes]) { o.visible = true; this.g.add(o); }
    this.P = Array.from({ length: N }, () => V3()); this.Q = Array.from({ length: N }, () => V3()); this.tg = Array.from({ length: N }, () => V3()); this.cap = V3(1, 0, 0); this.h = 0; this.neuf = true;
  }
  cache() { this.g.visible = false; this.neuf = true; }
  pose(tete, force, dt) {
    if (force <= .02) return this.cache(); this.g.visible = true; this.h += dt; const C0 = this.P, P = this.Q, Tg = this.tg, t = this.h;
    if (this.neuf) { this.neuf = false; C0.forEach((c, i) => c.copy(tete).addScaledVector(this.cap, -PAS * i)); } A.copy(tete).sub(C0[0]); if (A.length() > .005) this.cap.lerp(A.normalize(), Math.min(1, dt * 22)).normalize(); C0[0].copy(tete); for (let i = 1; i < N; i++) { A.copy(C0[i]).sub(C0[i - 1]); const l = A.length() || 1; C0[i].copy(C0[i - 1]).addScaledVector(A, Math.min(l, PAS) / l); }
    for (let i = 0; i < N; i++) { A.copy(C0[Math.max(0, i - 1)]).sub(C0[Math.min(N - 1, i + 1)]).normalize(); C.crossVectors(UP, A).normalize(); const am = Math.min(1, i / 9) * .22, ph = i * .36 - t * 24; P[i].copy(C0[i]).addScaledVector(C, Math.sin(ph) * am); P[i].y = Math.max(.24, P[i].y + Math.cos(ph * .8) * am * .6); }
    const large = i => { const x = i / (N - 1); return force * (x < .3 ? .8 + x : 1.1 - ((x - .3) / .7) ** 1.25); }; for (let i = 0; i < N; i++) Tg[i].copy(P[Math.max(0, i - 1)]).sub(P[Math.min(N - 1, i + 1)]).multiplyScalar(i > 0 && i < N - 1 ? .5 : 1);
    // Anneaux du corps tendus le long du dos (même interpolation que les maillages « spline » d'Unreal).
    const n = this.n, po = this.geo.attributes.position.array, no = this.geo.attributes.normal.array, s = this.src, sn = this.sn; for (let k = 0; k < 18; k++) {
      const a = P[k * 2 + 2], b = P[k * 2], ta = Tg[k * 2 + 2], tb = Tg[k * 2], la = large(k * 2 + 2), lb = large(k * 2);
      for (let i = 0; i < n; i++) {
        const u = this.a[i], u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = (u3 - 2 * u2 + u) * 2, h2 = -2 * u3 + 3 * u2, h3 = (u3 - u2) * 2, d0 = 6 * u2 - 6 * u, d1 = (3 * u2 - 4 * u + 1) * 2, d3 = (3 * u2 - 2 * u) * 2, x = a.x * h0 + ta.x * h1 + b.x * h2 + tb.x * h3, y = a.y * h0 + ta.y * h1 + b.y * h2 + tb.y * h3, z = a.z * h0 + ta.z * h1 + b.z * h2 + tb.z * h3; let dx = a.x * d0 + ta.x * d1 - b.x * d0 + tb.x * d3, dy = a.y * d0 + ta.y * d1 - b.y * d0 + tb.y * d3, dz = a.z * d0 + ta.z * d1 - b.z * d0 + tb.z * d3; const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl;
        let sx = -dz, sz = dx; const sl = Math.hypot(sx, sz) || 1; sx /= sl; sz /= sl; const ux = -sz * dy, uy = sz * dx - sx * dz, uz = sx * dy, l = la + (lb - la) * (u2 * (3 - 2 * u)), j = (k * n + i) * 3, Y = s[i * 3 + 1] * l, Z = s[i * 3 + 2] * l, nx = sn[i * 3], ny = sn[i * 3 + 1], nz = sn[i * 3 + 2];
        po[j] = x + ux * Y + sx * Z; po[j + 1] = y + uy * Y; po[j + 2] = z + uz * Y + sz * Z; no[j] = dx * nx + ux * ny + sx * nz; no[j + 1] = dy * nx + uy * ny; no[j + 2] = dz * nx + uz * ny + sz * nz;
      }
    } this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
    const RAD = PI / 180; this.tete.position.copy(P[0]); vers(this.tete, this.cap, 5 * RAD * Math.sin(t * 18)); this.tete.scale.setScalar(force); this.queue.position.copy(P[36]); vers(this.queue, Tg[36], 10 * RAD * Math.sin(t * 15)); this.queue.scale.setScalar(.85 * force);
    this.pattes.forEach((o, k) => { const i = k < 2 ? 8 : 20, c = k % 2 ? 1 : -1, l = large(i); A.copy(Tg[i]).normalize(); C.crossVectors(A, UP).normalize(); o.position.copy(P[i]).addScaledVector(C, c * .17 * l); o.position.y += .02; vers(o, Tg[i], 14 * RAD * Math.sin(t * 16 + k * 1.6)); o.scale.set(l * .85, l * .85, l * .85 * c); });
  }
}
export class Pouvoirs {
  constructor(scene) {
    const g = this.g = new T.Group(); this.g.name = 'pouvoirs'; scene.add(g); this.dragon = new Dragon(g); this.h = 0; this.o = new T.Object3D();
    const E = K.elem, cree = (n, m, no, om) => { const o = maille(E[n], m, no, om); g.add(o); return o; }, ro = TX.E('roche', 'roche_e');
    this.pics = Array.from({ length: 44 }, (_, i) => ({ o: cree('pic' + i % 3, K.mR, ro), t: -1 })); this.blocs = Array.from({ length: 5 }, (_, i) => cree('bloc' + i % 2, K.mR, ro)); this.eclairs = Array.from({ length: 6 }, (_, i) => cree('eclair' + i % 3, K.mF, ['modeles/elements.geo'], false)); this.vents = [0, 1].map(() => cree('vent', K.mV, TX.E('vent'), false)); this.orbe = cree('orbe', K.mF, ['modeles/elements.geo'], false); this.galaxie = cree('galaxie', K.mG, TX.E('galaxie'), false);
    for (const o of [...this.eclairs, ...this.vents, this.orbe, this.galaxie]) o.renderOrder = 4; this.tEclair = 0; this.tElem = 0; this.dern = V3(0, 0, 999); this.lumiere = new T.PointLight(0xffffff, 0, 14, 1.5); g.add(this.lumiere); this.fl = 0; this.cl = new T.Color();
    // Bêtes : requin d'un bloc ; aigle et ses quatre ailes ; rhinocéros, tête et quatre pattes.
    const B = K.betes, mb = (n, p) => { const o = maille(B[n], K.mB[n], TX.B(n)); o.visible = true; p.add(o); return o; }, gr = () => { const q = new T.Group(); q.visible = false; g.add(q); return q; };
    const rq = gr(); mb('requin', rq); const ai = gr(); mb('aigle', ai); ai.ailes = [1, -1].map(c => { const p = new T.Group(); p.position.set(.1, .16, .2 * c); p.scale.z = c; ai.add(p); const a = mb('aile1', p), q = new T.Group(); q.position.set(0, 0, 1.02); p.add(q); mb('aile2', q); return [p, q, a]; }); const rh = gr(); rh.c = new T.Group(); rh.add(rh.c); mb('rcorps', rh.c); rh.t = new T.Group(); rh.t.position.set(1.12, .22, 0); rh.c.add(rh.t); mb('rtete', rh.t); rh.p = [[.78, .36], [.78, -.36], [-.82, .34], [-.82, -.34]].map(([x, z]) => { const p = new T.Group(); p.position.set(x, -.12, z); rh.add(p); const o = mb('rpatte', p); if (z < 0) o.scale.z = -1; return p; });
    this.betes = { 2: rh, 3: rq, 4: ai }; this.bv = { 2: 0, 3: 0, 4: 0 }; this.bp = { 2: V3(), 3: V3(), 4: V3() }; this.bd = { 2: V3(1, 0, 0), 3: V3(1, 0, 0), 4: V3(1, 0, 0) }; this.vol = null; this.fuite = null; this.compte = { dragon: 0, 2: 0, 3: 0, 4: 0, pics: 0 };
  }
  pic(x, z, taille, vie, dx, dz) { let I = 0, vieux = -1; for (let i = 0; i < 44; i++) { const t = this.pics[i].t; if (t < 0) { I = i; break; } if (t > vieux) { vieux = t; I = i; } } const p = this.pics[I], o = p.o, l = Math.hypot(dx, dz); Object.assign(p, { t: 0, vie, taille, x, z }); o.quaternion.identity(); if (l > .01) o.quaternion.setFromAxisAngle(A.set(dz / l, 0, -dx / l), R(10, 24) * PI / 180); o.quaternion.multiply(Q.setFromAxisAngle(UP, R(0, 6.28))); o.scale.set(taille * R(.9, 1.15), taille * R(.85, 1.2), taille); o.position.set(x, -2.3, z); o.visible = true; this.compte.pics++; }
  anneau(x, z, ray, n, taille, vie) { const d = R(0, 6.28); for (let i = 0; i < n; i++) { const a = d + 2 * PI * (i + R(-.25, .25)) / n, c = Math.cos(a), s = Math.sin(a), r = ray * R(.88, 1.12); this.pic(x + c * r, z + s * r, taille * R(.7, 1.15), vie * R(.8, 1.2), c, s); } }
  eclat(c, p, f) { this.cl.set(c); this.lumiere.color.copy(this.cl); this.lumiere.position.copy(p); this.lumiere.position.y += 1.1; this.fl = f; }
  // Un élément autour du joueur (phase 0) ou du ballon en vol (phase 1).
  element(ch, phase, ou, dir, force, dt, balle) {
    if (force <= .02) return; if (this.el && this.el !== ch) this.eteint(); this.el = ch; this.tElem = .1; const h = this.h;
    if (ch === 2) {
      const n = phase ? 3 : 5, ray = phase ? .46 : 1.25; this.blocs.forEach((o, i) => { o.visible = i < n; if (i >= n) return; const a = h * (phase ? 11 : 3.2) + 2 * PI * i / n, y = phase ? .24 * Math.sin(a * 1.3 + i) : .3 + .34 * i + .16 * Math.sin(h * 4 + i), k = phase ? 1 : force; o.position.set(ou.x + Math.cos(a) * ray * k, (phase ? ou.y : 0) + y, ou.z + Math.sin(a) * ray * k); o.rotation.set((h * 160 + i * 70) * PI / 180, (h * 120 + i * 40) * PI / 180, 0); o.scale.setScalar((phase ? .34 : .62 + .1 * (i % 3)) * Math.min(1, force + .1)); });
      if (phase && Math.hypot(this.dern.x - ou.x, this.dern.z - ou.z) > .78) { const l = Math.hypot(dir.x, dir.z) || 1, x = dir.x / l, z = dir.z / l, k = Math.random() < .5 ? 1 : -1, a = k * R(.34, .62), b = -k * R(.28, .7); this.dern.copy(ou); this.pic(ou.x - x * .7 - z * a, ou.z - z * .7 + x * a, R(.42, .8), R(.75, 1.05), x - z * k * .6, z + x * k * .6); this.pic(ou.x - x * 1.05 - z * b, ou.z - z * 1.05 + x * b, R(.3, .55), R(.6, .9), x + z * k * .6, z - x * k * .6); }
    } else if (ch === 4) {
      this.vents.forEach((o, i) => { o.visible = true; const tr = h * (i ? -300 : 430) * PI / 180; if (!phase) { o.position.set(ou.x, .03, ou.z); o.rotation.set(0, tr, 0); const s = (i ? .74 : 1) * force; o.scale.set(s, (i ? .85 : 1) * force, s); } else { A.copy(dir).normalize(); o.position.copy(ou).addScaledVector(A, .26); o.quaternion.setFromUnitVectors(UP, A.negate()).multiply(Q.setFromAxisAngle(UP, tr * 1.6)); o.scale.set(.3 * force, (i ? .45 : .62) * force, .3 * force); } });
      this.galaxie.visible = !phase; this.galaxie.position.set(ou.x, .035, ou.z); this.galaxie.rotation.y = -h * PI / 2; this.galaxie.scale.setScalar(1.15 * force);
    } else if (ch === 3) {
      const pt = phase ? ou : balle; this.orbe.visible = true; this.orbe.position.copy(pt); this.orbe.rotation.set(R(0, 6.28), R(0, 6.28), 0); this.orbe.scale.setScalar(R(.62, .85) * (phase ? 1.1 : .5 + .5 * force));
      if ((this.tEclair -= dt) <= 0) { this.tEclair = phase ? R(.025, .05) : R(.035, .075); const nb = phase ? 1 : 2; for (const o of this.eclairs) { o.visible = Math.random() * 6 < nb; if (!o.visible) continue; const a = R(0, 6.28), r = phase ? 0 : R(1.1, 2.9); o.position.set(ou.x + Math.cos(a) * r, phase ? ou.y : 0, ou.z + Math.sin(a) * r); o.rotation.set(0, R(0, 6.28), 0); o.scale.set(R(.8, 1.1), 1.05, R(.8, 1.1)); this.eclat(0xffd95a, o.position, 60); } }
    }
  }
  eteint() { this.el = 0; for (const o of [...this.blocs, ...this.eclairs, ...this.vents, this.orbe, this.galaxie]) o.visible = false; }
  // Place la bête : « but » est l'endroit voulu, « cap » sa direction ; elle grandit en arrivant et s'efface en partant.
  bete(ch, but, cap, dt, vif = 9) { const o = this.betes[ch]; if (!o) return; if (this.bv[ch] <= .01) { this.bp[ch].copy(but); this.bd[ch].copy(cap).normalize(); this.compte[ch]++; } this.bv[ch] = Math.min(1.2, this.bv[ch] + dt * 6); this.bp[ch].lerp(but, 1 - Math.exp(-vif * dt)); this.bd[ch].lerp(A.copy(cap).normalize(), 1 - Math.exp(-8 * dt)).normalize(); this.vu = ch; }
  // Appelé à chaque image. cast : {p, K, ch} pendant la scène ; b : ballon affiché ; type : tir spécial en cours.
  // rue : joueur lancé dans une ruée sans ballon (Volt, Nova), accompagné par sa bête.
  maj(dt, cast, b, type, rue) {
    this.h += dt; K.t.value = this.h; this.vu = 0; const D = this.dragon, E = (k => k * k * (3 - 2 * k)); this.fl *= Math.exp(-9 * dt);
    if (cast) {
      const { p, ch } = cast, k = cast.K, sol = V3(p.x, 0, p.z), av = V3(Math.cos(p.face), 0, Math.sin(p.face)); if (!this.scene) { this.scene = { n: -1, t: 0 }; this.fuite = null; if (ch === 1) { D.neuf = true; D.cap.set(-av.z, 0, av.x); } } const sc = this.scene; sc.t += dt; const t = sc.t;
      if (ch === 1) { const a = t * 13, r = lerp(1.9, 1.35, k), th = V3(p.x + Math.cos(a) * r, .25 + 2.7 * E(k), p.z + Math.sin(a) * r); if (k > .88) th.lerp(b.p, cl((k - .88) / .12)); if (D.neuf) this.compte.dragon++; D.pose(th, Math.min(1, k * 5), dt); this.eclat(0xff6a1a, th, 70); this.fd = .9; }
      else { this.element(ch, 0, sol, av, Math.min(1, k * 4), dt, b.p); this.eclat([0, 0, 0x58f0a0, 0xffe03a, 0xa070ff][ch], b.p, (34 + 30 * k) * (ch === 2 ? .55 : 1)); }
      if (ch === 2) { const e = k > .86 ? 2 : k > .34 ? 1 : 0; if (e !== sc.n) { sc.n = e; [() => this.anneau(p.x, p.z, 1.5, 6, .5, 1.6), () => this.anneau(p.x, p.z, 2.25, 8, .75, 1.5), () => this.anneau(p.x, p.z, 3.3, 12, 1.05, 1.5)][e](); } const q = V3(p.x, 0, p.z).addScaledVector(av, -3.4 + 1.1 * k); q.x += -av.z * 1.1; q.z += av.x * 1.1; this.bete(2, q, av, dt); }
      else if (ch === 3) { const a = t * 5.2, q = V3(p.x + Math.cos(a) * 2.7, 1.5 + Math.sin(a * 2) * .75, p.z + Math.sin(a) * 2.7); this.bete(3, q, V3(-Math.sin(a), Math.cos(a * 2) * .55, Math.cos(a)), dt, 20); }
      else if (ch === 4) { const a = t * 2.3 + 2, q = V3(p.x + Math.cos(a) * 2.3, 2.9 + .5 * k, p.z + Math.sin(a) * 2.3 - .6); this.bete(4, q, V3(-Math.sin(a), .1, Math.cos(a)), dt, 14); }
      this.vol = { ch };
    } else {
      this.scene = null; const vt = b.v.length();
      if (type >= 4 && vt > 7) {
        const ch = type === 4 ? 1 : type === 6 ? 2 : type === 5 ? 3 : 4, dir = A.copy(b.v).normalize().clone(); this.vol = { ch, d: dir }; this.fuite = null;
        if (ch === 1) { const th = b.p.clone().addScaledVector(dir, -1.6); th.y = Math.max(.45, th.y); if (D.neuf) { this.compte.dragon++; D.cap.copy(dir); } D.pose(th, 1, dt); this.fd = .9; this.eclat(0xff6a1a, b.p, 80); }
        else { this.element(ch, 1, b.p, dir, 1, dt, b.p); this.eclat([0, 0, 0x58f0a0, 0xffe03a, 0xa070ff][ch], b.p, 70); const plat = V3(dir.x, 0, dir.z).normalize(); if (ch === 2) { const q = b.p.clone().addScaledVector(plat, -2.7); q.y = 0; this.bete(2, q, plat, dt, 26); } else if (ch === 3) { const q = b.p.clone().addScaledVector(dir, -2.6); q.y = Math.max(.75, q.y + .25); this.bete(3, q, dir, dt, 30); } else { const q = b.p.clone().addScaledVector(dir, -1.5); q.y = Math.max(1.5, q.y + 1); this.bete(4, q, V3(dir.x, dir.y * .4, dir.z), dt, 26); } }
      } else if (rue) { const d = V3(Math.cos(rue.face), 0, Math.sin(rue.face)), o = V3(rue.x, 1, rue.z); this.vol = { ch: rue.ch, d }; this.fuite = null; this.element(rue.ch, 1, o, d, 1, dt, o); this.eclat(rue.ch === 3 ? 0xffe03a : 0xa070ff, o, 60); const q = o.clone().addScaledVector(d, -2.2); q.y = rue.ch === 3 ? 1.1 : 2.2; this.bete(rue.ch, q, d, dt, 24);
      } else if (this.vol) { // fin du tir : la créature continue sa route puis disparaît
        const d = this.vol.d || D.cap; this.fuite = { ch: this.vol.ch, t: .9, d: d.clone(), v: 9 }; this.vol = null;
      }
      if (this.fuite) {
        const f = this.fuite; f.t -= dt; if (f.ch === 1) { if (f.t <= 0) { D.cache(); this.fuite = null; } else { A.copy(D.cap).multiplyScalar(.55).addScaledVector(UP, .85).normalize(); D.pose(D.P[0].clone().addScaledVector(A, 9 * dt), cl(f.t / .6), dt); } }
        else if (f.t <= 0) this.fuite = null; else { const h = f.ch === 2 ? V3(f.d.x, 0, f.d.z) : f.ch === 3 ? V3(f.d.x, f.t > .5 ? .5 : -1.6, f.d.z) : V3(f.d.x, 1.1, f.d.z); h.normalize(); if (this.bv[f.ch] > 0) { this.bp[f.ch].addScaledVector(h, 8 * dt); this.bd[f.ch].lerp(h, 1 - Math.exp(-6 * dt)).normalize(); if (f.t > .45) this.vu = f.ch; } }
      } else if (D.g.visible && !this.vol) D.cache();
    }
    for (const ch of [2, 3, 4]) { const o = this.betes[ch], k = this.bv[ch] = this.vu === ch ? this.bv[ch] : Math.max(0, this.bv[ch] - dt * 3.2); o.visible = k > .02; if (!o.visible) continue; const t = this.h, s = Math.min(1, k); o.position.copy(this.bp[ch]); vers(o, this.bd[ch]);
      if (ch === 3) { o.scale.setScalar(.72 * s); o.rotateY(Math.sin(t * 13) * .16); o.rotateX(Math.sin(t * 5) * .18); }
      else if (ch === 4) { o.scale.setScalar(.95 * s); const f = Math.sin(t * 10.5), g = Math.sin(t * 10.5 - .9); o.position.y += -f * .14; for (const [p, q] of o.ailes) { p.rotation.x = -.12 - f * .62; q.rotation.x = .1 - g * .5; } }
      else { o.scale.setScalar(.98 * s); const g = t * 15; o.position.y = .95 * s + Math.abs(Math.sin(g)) * .16; o.c.rotation.z = Math.sin(g + .6) * .09; o.t.rotation.z = -.12 + Math.sin(g) * .13; o.p.forEach((p, i) => { p.rotation.z = Math.sin(g + [0, .7, PI, PI + .7][i]) * .85; }); if (Math.random() < dt * 20) this.poussiere?.(o.position.x, o.position.z); } }
    if ((this.tElem -= dt) <= 0 && this.el) this.eteint();
    for (const p of this.pics) { if (p.t < 0) continue; p.t += dt; if (p.t >= p.vie) { p.t = -1; p.o.visible = false; continue; } const m = cl(p.t / .11), ha = Math.sin(m * PI * .58) / Math.sin(PI * .58), ba = cl((p.t - p.vie + .3) / .3); p.o.position.y = lerp(-1.95, 0, ha * (1 - ba * ba)) * p.taille - .04; }
    this.lumiere.intensity = this.fl * .3;
  }
  // Onde de choc sans ballon : roche de Granit, ou passage court du dragon de Magma autour de lui.
  onde(p) { if (p.ch === 2) { this.anneau(p.x, p.z, 2.3, 10, .9, 1.1); this.anneau(p.x, p.z, 3.6, 12, 1.05, 1.4); this.eclat(0x58f0a0, V3(p.x, .8, p.z), 120); } else { const D = this.dragon; D.neuf = true; D.cap.set(1, 0, 0); this.ronde = { x: p.x, z: p.z, t: 0 }; this.compte.dragon++; } }
  majRonde(dt) { const r = this.ronde; if (!r) return false; r.t += dt; const u = r.t / 1.1; if (u >= 1) { this.ronde = null; this.vol = null; this.fuite = { ch: 1, t: .6, d: this.dragon.cap.clone() }; return false; } const a = r.t * 9, q = 2 + u * 1.3; this.dragon.pose(A.set(r.x + Math.cos(a) * q, .6 + u * 1.9, r.z + Math.sin(a) * q).clone(), Math.min(1, u * 6), dt); this.eclat(0xff6a1a, this.dragon.P[0], 90); return true; }
  vide() { this.eteint(); this.dragon.cache(); this.vol = this.fuite = this.scene = this.ronde = null; for (const p of this.pics) { p.t = -1; p.o.visible = false; } for (const c of [2, 3, 4]) this.bv[c] = 0; this.fl = 0; }
}
