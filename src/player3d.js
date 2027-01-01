// Joueurs en 3D : modèle articulé simple et poses calculées (course, tir, tacle, plongeon, volée…).
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CHARS, ST } from './sim.js';
const geo = {
  torso: new T.CapsuleGeometry(0.17, 0.3, 5, 14), hips: new T.CapsuleGeometry(0.155, 0.1, 4, 12), head: new T.SphereGeometry(0.125, 18, 14),
  uarm: new T.CapsuleGeometry(0.052, 0.2, 4, 8), farm: new T.CapsuleGeometry(0.043, 0.2, 4, 8), hand: new T.SphereGeometry(0.055, 8, 6),
  thigh: new T.CapsuleGeometry(0.085, 0.27, 4, 10), short: new T.CylinderGeometry(0.1, 0.135, 0.28, 12, 1, true), shin: new T.CapsuleGeometry(0.062, 0.3, 4, 10), foot: new T.CapsuleGeometry(0.052, 0.15, 4, 8),
  band: new T.TorusGeometry(0.122, 0.02, 6, 20), belt: new T.TorusGeometry(0.168, 0.028, 6, 20), tail: new T.BoxGeometry(0.02, 0.22, 0.05), skirt: new T.CylinderGeometry(0.17, 0.215, 0.2, 14, 1, true),
  eye: new T.SphereGeometry(0.017, 6, 6), hair: new T.SphereGeometry(0.134, 16, 10, 0, 6.3, 0, 1.75), spike: new T.ConeGeometry(0.035, 0.16, 5), num: new T.PlaneGeometry(0.24, 0.24), lapel: new T.BoxGeometry(0.02, 0.36, 0.05), collar: new T.TorusGeometry(0.09, 0.025, 6, 14), bun: new T.SphereGeometry(0.065, 10, 8),
};
const BIG = new Set(['torso', 'hips', 'head', 'uarm', 'farm', 'thigh', 'shin', 'foot', 'skirt'].map(k => geo[k]));
const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const TEAM = [{ shirt: 0x1f55c9, dark: 0x12306f, sock: 0x17408f }, { shirt: 0xd22c33, dark: 0x7c141c, sock: 0xa31d26 }];
const SKIN = [0xd9a27c, 0x5b3522, 0x8d8f93, 0xe0ab86, 0xa8704c], HAIR = [0x3a2417, 0x120c0a, 0x2b3a33, 0xf4d65a, 0x5d2e9e];
const numTex = {};
function number(n) {
  if (numTex[n]) return numTex[n]; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.font = '800 112px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(n, 64, 70);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return numTex[n] = t;
}
// Fond tout le joueur en une seule pièce : chaque sommet garde sa couleur et suit son articulation. Un seul appel par joueur pour la carte graphique.
function merge(root, glow) {
  root.updateMatrixWorld(true); const bones = [], parts = [], olds = []; root.traverse(o => { if (o.isGroup) bones.push(o); });
  bones.forEach((g, bi) => { for (const m of g.children) if (m.isMesh && !m.material.map) { m.updateMatrix(); const q = m.geometry.clone().applyMatrix4(m.matrix), n = q.attributes.position.count, c = m.material.color, e = m.material === glow ? 1 : 0, r = m.material.roughness; q.deleteAttribute('uv');
    const F = (k, l, A, v) => { const a = new A(n * l); for (let i = 0; i < n; i++) a.set(v, i * l); q.setAttribute(k, new T.BufferAttribute(a, l)); }; F('color', 3, Float32Array, [c.r, c.g, c.b]); F('gr', 2, Float32Array, [e, r]); F('skinIndex', 4, Uint16Array, [bi, 0, 0, 0]); F('skinWeight', 4, Float32Array, [1, 0, 0, 0]); parts.push(q); olds.push(m); } });
  const uG = { value: 0.3 }, mat = new T.MeshStandardMaterial({ vertexColors: true }); mat.onBeforeCompile = s => { s.uniforms.uG = uG; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 gr;varying vec2 vGr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGr=gr;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGr;uniform float uG;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=vGr.y;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vGr.x*uG;'); };
  const o = new T.SkinnedMesh(mergeGeometries(parts), mat); for (const p of parts) p.dispose(); for (const m of olds) { m.removeFromParent(); m.material.dispose(); } o.castShadow = true; o.frustumCulled = false; root.add(o); o.bind(new T.Skeleton(bones, bones.map(() => new T.Matrix4())), new T.Matrix4()); return [o, uG];
}
export class Rig {
  constructor(ch, team) {
    const C = CHARS[ch], acc = new T.Color(C.col), gk = ch === 0, tm = TEAM[team];
    const skin = std(SKIN[ch], { roughness: 0.6 }), shirt = std(gk ? (team ? 0xe08a1c : 0xe9bf2a) : tm.shirt), sh2 = std(gk ? 0x35373d : tm.dark), shorts = std(gk ? 0x26282e : 0xf1efe8), sock = std(gk ? 0x26282e : tm.sock), shoe = std(acc, { roughness: 0.4 }),
      hair = std(HAIR[ch]), band = std(acc, { emissive: acc, emissiveIntensity: 0.35 }), black = std(0x0c0c10, { roughness: 0.3 });
    this.ch = ch;
    const g = this.g = new T.Group(), body = this.body = new T.Group(), M = (par, ge, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(ge, m); o.position.set(x, y, z); o.castShadow = BIG.has(ge); par.add(o); return o; }, J = (par, x, y, z) => { const o = new T.Group(); o.position.set(x, y, z); par.add(o); return o; };
    g.add(body); const big = ch === 2 ? 1.12 : ch === 3 ? 0.95 : 1; g.scale.setScalar(1.06); this.big = big;
    const hips = this.hips = J(body, 0, 0.92, 0); M(hips, geo.hips, shorts).scale.set(0.9, 0.8, 1.1);
    const tor = this.tor = J(hips, 0, 0.08, 0); const t = M(tor, geo.torso, shirt, 0, 0.29, 0); t.scale.set(0.82, 1.02, 1.12 * big);
    if (!gk) { // veste croisée et ceinture, comme dans le jeu d'origine
      for (const s of [1, -1]) { const l = M(tor, geo.lapel, band, 0.137, 0.33, s * 0.045); l.rotation.x = s * 0.42; l.rotation.z = 0.05; }
      const b = M(tor, geo.belt, band, 0, 0.09, 0); b.rotation.x = Math.PI / 2; b.scale.set(0.9, 1.12 * big, 1); const k = M(tor, geo.skirt, sh2, 0, -0.02, 0); k.scale.set(0.88, 1, 1.1 * big);
      for (const s of [1, -1]) { const q = M(tor, geo.tail, band, 0.17, -0.04, s * 0.04); q.rotation.x = s * 0.25; }
    } else { const q = M(tor, geo.collar, sh2, 0, 0.52, 0); q.rotation.x = Math.PI / 2; }
    const n = M(tor, geo.num, new T.MeshStandardMaterial({ map: number([1, 9, 4, 7, 10][ch]), transparent: true, roughness: 0.8 }), -0.15, 0.34, 0); n.rotation.y = -Math.PI / 2; n.castShadow = false;
    const head = this.head = J(tor, 0.01, 0.6, 0); M(head, geo.head, skin, 0, 0.11, 0).scale.set(1, 1.15, 0.92); M(head, geo.eye, black, 0.113, 0.125, 0.042); M(head, geo.eye, black, 0.113, 0.125, -0.042);
    const hr = M(head, geo.hair, hair, -0.012, 0.13, 0); hr.rotation.z = 0.32; hr.scale.set(1, 1.1, 0.98);
    if (!gk) { const b = M(head, geo.band, band, 0, 0.165, 0); b.rotation.x = Math.PI / 2; b.rotation.y = 0.1; for (const s of [1, -1]) { const q = M(head, geo.tail, band, -0.16, 0.1, s * 0.03); q.rotation.z = -0.5; q.rotation.x = s * 0.2; } }
    if (ch === 1 || ch === 3) for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.02 + 0.011 * i, q = M(head, geo.spike, hair, -0.03 + Math.cos(a) * r, 0.27 - i * 0.006, Math.sin(a) * r); q.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7 + 0.25); }
    if (ch === 4) { M(head, geo.bun, hair, -0.13, 0.23, 0); const q = M(head, geo.uarm, hair, -0.17, 0.08, 0); q.rotation.z = -0.25; }
    const arm = s => { const a = J(tor, 0, 0.5, s * 0.215 * big); M(a, geo.uarm, gk || ch !== 2 ? shirt : skin, 0, -0.12, 0).scale.setScalar(ch === 2 ? 1.25 : 1.05); const e = J(a, 0, -0.27, 0); M(e, geo.farm, skin, 0, -0.11, 0); M(e, geo.hand, gk ? shorts : skin, 0, -0.26, 0).scale.setScalar(gk ? 1.5 : 1); return [a, e]; };
    const leg = s => { const a = J(hips, 0, -0.04, s * 0.1); M(a, geo.thigh, skin, 0, -0.2, 0); M(a, geo.short, shorts, 0, -0.13, 0); const k = J(a, 0, -0.43, 0); M(k, geo.shin, sock, 0, -0.17, 0); const f = M(k, geo.foot, shoe, 0.055, -0.4, 0); f.rotation.z = Math.PI / 2; return [a, k]; };
    [this.aL, this.eL] = arm(-1); [this.aR, this.eR] = arm(1); [this.lL, this.kL] = leg(-1); [this.lR, this.kR] = leg(1);
    [this.skin, this.glow] = merge(g, band); this.phase = Math.random() * 6; this.cur = {}; this.roll = 0; this.v = 0;
  }
  dispose() { this.skin.skeleton.dispose(); const k = new Set(Object.values(geo)); this.g.traverse(o => { if (o.isMesh) { if (!k.has(o.geometry)) o.geometry.dispose(); o.material.dispose(); } }); }
  // Pose : aL/aR épaule, eL/eR coude, lL/lR hanche, kL/kR genou, t buste, y hauteur, sp écart des bras, pi/ro/ya bascule du corps
  pose(p, dt, time) {
    const v = Math.hypot(p.vx, p.vz); this.v += (v - this.v) * Math.min(1, dt * 12); this.phase += this.v * dt * 1.72 + dt * 0.3; const s = Math.sin(this.phase), c = Math.cos(this.phase), r = Math.min(1, this.v / 6.5), idle = 1 - Math.min(1, this.v / 1.2);
    const o = { aL: s * 1.05 * r, aR: -s * 1.05 * r, eL: 0.35 + r * 1.15, eR: 0.35 + r * 1.15, lL: -s * 0.95 * r + 0.12, lR: s * 0.95 * r + 0.12, kL: -(0.18 + r * (0.55 + 0.85 * c)), kR: -(0.18 + r * (0.55 - 0.85 * c)), t: -0.06 - r * 0.24, y: Math.abs(c) * 0.05 * r - 0.03 + Math.sin(time * 2.2 + this.phase) * 0.008 * idle, sp: 0.14 + idle * 0.06, pi: 0, ro: 0, ya: 0, tw: s * 0.2 * r, h: 0, hd: 0 };
    let k = 20; const u = p.stT;
    if (p.ch === 0 && p.st === ST.RUN) { o.aL = o.aR = 0.5 + 0.2 * s * r; o.eL = o.eR = 0.8; o.sp = 0.75; o.lL += 0.35; o.lR += 0.35; o.kL -= 0.45; o.kR -= 0.45; o.y -= 0.07; o.t -= 0.15; }
    if (p.charge >= 0) { const q = Math.min(1, 0.4 + p.charge); o.lR = -1.15 * q; o.kR = -1.5 * q; o.aL = 0.8 * q; o.aR = -0.7; o.sp = 0.7; o.t = 0.06; }
    switch (p.st) {
      case ST.KICK: { const w = u > 0.2; o.lR = w ? 1.35 : 0.9; o.kR = w ? -0.08 : -0.5; o.lL = -0.25; o.kL = -0.25; o.aL = 1.1; o.aR = -0.95; o.sp = 0.65; o.t = 0.16; o.tw = 0.45; k = 34; break; }
      case ST.SLIDE: o.pi = 1.12; o.h = -0.6; o.lR = 0.5; o.kR = -0.04; o.lL = 0.95; o.kL = -1.5; o.aL = -0.7; o.aR = -0.9; o.sp = 0.8; o.t = -0.35; k = 26; break;
      case ST.STUN: { const f = Math.min(1, u * 3); o.pi = 1.45 * f; o.h = -0.72 * f; o.lL = 0.5; o.lR = 0.2; o.kL = -0.7; o.kR = -0.3; o.aL = 2.2; o.aR = 1.6; o.sp = 0.9; break; }
      case ST.DIVE: { const d = p.diveD * (Math.cos(p.face) > 0 ? 1 : -1), a = Math.min(1, (0.95 - u) * 5.5), hi = Math.min(1, p.diveY / 1.6); o.ro = d * (1.35 - hi * 0.25) * a; o.h = (u > 0.5 ? hi * 0.75 - 0.35 : -0.68) * a; o.aL = o.aR = 2.95; o.eL = o.eR = 0.1; o.sp = 0.1; o.lL = 0.3; o.lR = -0.2; o.kL = -0.8; o.kR = -0.25; o.t = 0; k = 24; break; }
      case ST.TRICK: o.ya = p.hook ? 0 : (1 - u / 0.36) * 6.283; o.ro = p.hook ? 0.35 : 0; o.sp = 0.8; o.kL = -0.9; o.kR = -0.7; o.y -= 0.08; break;
      case ST.VOLLEY: {
        const q = 1 - u / 0.6, j = Math.sin(Math.min(1, q * 1.15) * 3.14);
        if (p.volK === 2) { o.pi = 1.9 * Math.min(1, q * 3); o.h = j * 1.05 - (q > 0.75 ? (q - 0.75) * 2.6 : 0); o.lR = q < 0.5 ? 1.7 : 0.6; o.kR = -0.1; o.lL = 0.2; o.kL = -1.3; o.aL = o.aR = -0.9; o.sp = 0.9; }
        else if (p.volK === 1) { o.h = j * 0.55; o.t = q < 0.4 ? 0.4 : -0.55; o.hd = q < 0.4 ? 0.3 : -0.5; o.aL = o.aR = -0.9; o.sp = 0.7; o.kL = o.kR = -0.9; }
        else { o.h = j * 0.35; o.ro = 0.75 * j; o.lR = 1.5; o.kR = -0.1; o.lL = -0.1; o.kL = -0.6; o.sp = 1.1; } k = 30; break;
      }
      case ST.HOLD: o.aL = o.aR = 0.95; o.eL = o.eR = 1.0; o.sp = -0.12; break;
      case ST.CAST: o.sp = 1.15 + Math.sin(time * 30) * 0.03; o.aL = o.aR = 0.2; o.eL = o.eR = 0.9; o.t = 0.18; o.hd = 0.2; o.kL = o.kR = -0.75; o.lL = o.lR = 0.5; o.h = 0.1 + Math.sin(time * 6) * 0.05; break;
      case ST.CHEER: { const w = time * 7 + p.i, q = (p.i + p.ch) % 3; if (this.v > 2) { o.aL = o.aR = 0.2; o.sp = 1.5; o.eL = o.eR = 0.05; } else if (q === 0) { o.aL = o.aR = 2.7 + Math.sin(w) * 0.25; o.sp = 0.35; o.h = Math.abs(Math.sin(w * 0.8)) * 0.3; } else if (q === 1) { o.aR = 2.9; o.eR = 0.3 + Math.sin(w * 1.6) * 0.4; o.aL = 0.3; o.h = Math.abs(Math.sin(w * 0.6)) * 0.22; } else { o.sp = 1.3; o.aL = o.aR = 1.2 + Math.sin(w) * 0.5; o.t = 0.2; o.tw = Math.sin(w * 0.5) * 0.5; } break; }
      case ST.SAD: o.t = -0.45; o.hd = -0.55; o.aL = o.aR = p.i % 2 ? 0.1 : 2.5; o.eL = o.eR = p.i % 2 ? 0.2 : 2.3; break;
    }
    const a = 1 - Math.exp(-k * dt), q = this.cur; for (const n in o) q[n] = q[n] === undefined || n === 'ya' ? o[n] : q[n] + (o[n] - q[n]) * a;
    this.g.position.set(p.x, 0, p.z); this.g.rotation.y = -p.face - q.ya;
    this.body.position.y = q.h + q.y; this.body.rotation.set(q.ro, 0, 0); this.hips.rotation.z = q.pi; this.tor.rotation.set(0, q.tw, q.t); this.head.rotation.z = -q.t * 0.7 + q.hd;
    this.aL.rotation.set(q.sp, 0, q.aL); this.aR.rotation.set(-q.sp, 0, q.aR); this.eL.rotation.z = q.eL; this.eR.rotation.z = q.eR;
    this.lL.rotation.set(0.05, 0, q.lL); this.lR.rotation.set(-0.05, 0, q.lR); this.kL.rotation.z = q.kL; this.kR.rotation.z = q.kR;
    const e = p.aura > 0 || p.st === ST.CAST ? 2.4 : p.pow >= 1 ? 1 + Math.sin(time * 6) * 0.5 : 0.25; this.glow.value += (e - this.glow.value) * a;
  }
}
