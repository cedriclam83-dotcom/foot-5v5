// Mise en scène : caméra, lumière, joueurs et ballon affichés à partir de l'état du match.
import * as T from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildStadium, ballTexture } from './stadium.js';
import { Rig } from './player3d.js';
import { Fx } from './fx.js';
import { L, W, PH, ST } from './sim.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TC = [0x3f8bff, 0xff4a4a];
export const CAMS = ['Télé', 'Proche', 'Haute'];
export class View {
  constructor(canvas, quality = 2) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.94;
    const s = this.s = new T.Scene(); s.background = new T.Color(0x0e1730); s.fog = new T.Fog(0x16203c, 55, 110);
    const pm = new T.PMREMGenerator(r); this.env = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.22; pm.dispose(); s.add(this.hemi = new T.HemisphereLight(0xcfe2ff, 0x4d6a3c, 0.85)); const sun = this.sun = new T.DirectionalLight(0xfff1da, 2.7); sun.position.set(-16, 30, 15); sun.castShadow = true; const c = sun.shadow.camera; c.left = -24; c.right = 24; c.top = 15.5; c.bottom = -15.5; c.near = 8; c.far = 62; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; sun.shadow.radius = 2.2; s.add(sun); const back = new T.DirectionalLight(0x9cc4ff, 0.9); back.position.set(14, 16, -20); s.add(back);
    this.cam = new T.PerspectiveCamera(36, 1, 0.5, 160); this.st = buildStadium(s);
    // Matières simplifiées du décor, pour la qualité légère : la pelouse couvre presque tout l'écran.
    this.decor = []; const lo = new Map(); s.traverse(o => { const m = o.material; if (!m?.isMeshStandardMaterial) return; if (!lo.has(m)) { const l = new T.MeshLambertMaterial({ color: m.color, map: m.map }); l.onBeforeCompile = m.onBeforeCompile; lo.set(m, l); } this.decor.push([o, m, lo.get(m)]); });
     this.fx = new Fx(s); this.mode = 0; this.time = 0; this.rigs = []; this.cp = new T.Vector3(0, 15, 27); this.cl = new T.Vector3(); this.shake = 0; this.q = new T.Quaternion(); this.ax = new T.Vector3();
    const b = this.ball = new T.Mesh(new T.SphereGeometry(0.17, 24, 18), new T.MeshStandardMaterial({ map: ballTexture(), roughness: 0.45 })); b.castShadow = true; s.add(b);
    const blob = document.createElement('canvas'); blob.width = blob.height = 64; const g = blob.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.55)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); this.blobM = new T.MeshBasicMaterial({ map: new T.CanvasTexture(blob), transparent: true, depthWrite: false }); this.bs = new T.Mesh(new T.PlaneGeometry(0.7, 0.7), this.blobM); this.bs.rotation.x = -Math.PI / 2; s.add(this.bs);
    this.arrow = new T.Mesh(new T.ConeGeometry(0.16, 0.26, 4), new T.MeshBasicMaterial({ color: 0xffd23a, toneMapped: false })); this.arrow.rotation.x = Math.PI; s.add(this.arrow); this.setQuality(quality); addEventListener('resize', () => this.size()); this.size();
  }
  setQuality(q) { // 0 léger, 1 moyen, 2 beau
    this.quality = q; this.res = 1; for (const [o, hi, lo] of this.decor) o.material = q ? hi : lo; this.hemi.intensity = q ? 0.85 : 1.5; const sh = [0, 1024, 3072][q]; this.s.environment = q ? this.env : null; if (this.r.shadowMap.enabled !== !!sh) { this.r.shadowMap.enabled = !!sh; this.s.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); } this.sun.castShadow = !!sh; if (sh && this.sun.shadow.mapSize.x !== sh) { this.sun.shadow.mapSize.set(sh, sh); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
    this.comp?.dispose(); this.comp = null; if (q === 2) { const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); this.comp = new EffectComposer(this.r, rt); this.comp.addPass(new RenderPass(this.s, this.cam)); this.comp.addPass(new UnrealBloomPass(new T.Vector2(256, 256), 0.26, 0.45, 1.05)); this.comp.addPass(new OutputPass()); } this.size(); this.warm();
  }
  // Prépare tout de suite les effets des pouvoirs, sinon l'image se fige à leur première apparition.
  warm() {
    if (!this.rigs.length) return; this.r.setRenderTarget(this.comp ? this.comp.renderTarget1 : null); this.r.compile(this.s, this.cam); this.r.setRenderTarget(null);
  }
  setRes(v) { this.res = v; this.size(); }
  size() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, [1, 1.25, 2][this.quality], Math.sqrt([1.3e6, 2.3e6, 3.7e6][this.quality] / (w * h))) * (this.res || 1)); this.r.setSize(w, h, false); this.comp?.setPixelRatio(this.r.getPixelRatio()); this.comp?.setSize(w, h); this.cam.aspect = w / h; this.cam.fov = clamp(36 * Math.sqrt(1.78 / (w / h)), 32, 62); this.cam.updateProjectionMatrix(); }
  // tags : nom affiché au-dessus des joueurs humains {index: {name, you}}
  setup(size) { for (const r of this.rigs) { this.s.remove(r.g, r.ring, r.blob); r.dispose(); } this.rigs = []; for (let i = 0; i < size * 2; i++) { const t = i < size ? 0 : 1, r = new Rig(i % size, t); r.ring = new T.Mesh(new T.RingGeometry(0.46, 0.55, 36), new T.MeshBasicMaterial({ color: TC[t], transparent: true, depthWrite: false, toneMapped: false })); r.ring.rotation.x = -Math.PI / 2; r.blob = new T.Mesh(new T.PlaneGeometry(1.1, 1.1), this.blobM); r.blob.rotation.x = -Math.PI / 2; this.s.add(r.g, r.ring, r.blob); this.rigs.push(r); } if (!this.ready) { this.ready = true; this.warm(); } }
  event(e, s) {
    const f = this.fx, b = s.ball, p = e.i !== undefined ? s.players[e.i] : null;
    switch (e.k) {
      case 'shot': if (e.type >= 4) { this.shake = 0.55; f.ring(p.x, p.z, 4, 0xffffff, 0.5); f.burst(b.x, 0.3, b.z, 50, 8, { 4: [1, 0.45, 0.1], 5: [1, 0.95, 0.3], 6: [0.3, 1, 0.5], 7: [0.7, 0.4, 1] }[e.type], { s: 0.4 }); } else f.burst(b.x, 0.1, b.z, 8, 3, [0.35, 0.6, 0.25], { s: 0.15 }); break;
      case 'slide': f.burst(p.x, 0.1, p.z, 14, 3.5, [0.3, 0.5, 0.2], { s: 0.18 }); break; case 'tackle': f.burst(b.x, 0.2, b.z, 20, 5, [0.9, 0.9, 0.8], { s: 0.2 }); this.shake = Math.max(this.shake, 0.18); break;
      case 'wave': this.shake = 0.5; if (e.ch === 2) f.quake(p.x, p.z, 4.6); else { for (let i = 0; i < 3; i++) f.ring(p.x, p.z, 4 + i * 1.5, 0xff7a1f, 0.5 + i * 0.2); f.burst(p.x, 0.3, p.z, 130, 12, [1, 0.4, 0.08], { s: 0.55, up: 0.5 }); } break;
      case 'dash': f.ring(p.x, p.z, 2.5, e.ch === 3 ? 0xffe03a : 0xb07cff, 0.4); break; case 'blast': f.burst(p.x, 0.8, p.z, 24, 6, [1, 0.8, 0.5]); break;
      case 'save': f.burst(e.x, e.y, e.z, 26, 5, [1, 1, 0.9], { s: 0.2 }); this.shake = Math.max(this.shake, 0.2); break; case 'post': f.burst(e.x, e.y, e.z, 26, 7, [1, 0.95, 0.7], { s: 0.18 }); this.shake = 0.35; break; case 'wall': if (e.v > 0.35) f.burst(e.x, e.y, e.z, 7, 3, [0.7, 0.8, 1], { s: 0.14 }); break;
      case 'trick': f.ring(p.x, p.z, 1.3, 0xffffff, 0.35); break;
      case 'goal': this.shake = 0.7; { const n = this.st.nets[e.x > 0 ? 1 : 0]; n.k = 1; n.y = e.y; n.z = e.z; } for (const z of [-2.6, 2.6]) f.confetti(Math.sign(e.x) * (L - 0.6), 1, z, e.t); f.confetti(Math.sign(e.x) * (L - 3), 3, 0, e.t); this.goalT = this.time; this.scorer = e.i; break;
      case 'end': for (const x of [-9, 0, 9]) f.confetti(x, 5, 4, e.w === 1 ? 1 : 0); this.endT = this.time; break;
    }
  }
  render(s, you, dt) {
    dt = Math.min(dt, 0.1); this.time += dt; const t = this.time, b = s.ball, f = this.fx, sc = s.cast ? 0.36 : 1, d = dt * sc;
    this.st.t.value = t; const ex = s.phase === PH.GOAL || s.phase === PH.END ? 0.6 : clamp((Math.abs(b.x) - 9) / 40, 0.04, 0.3); this.st.ex.value += (ex - this.st.ex.value) * dt * 3; this.st.led.offset.x = (t * 0.05) % 1;
    for (const n of this.st.nets) if (n.k > 0.01) { n.k *= Math.exp(-2.2 * dt); const a = n.m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), q = Math.hypot(x + n.s * n.z * 1, y + 1.1 - n.y); a.setZ(i, n.s * Math.exp(-q * q * 1.1) * Math.sin(n.k * 9) * 0.5 * n.k); } a.needsUpdate = true; }
    s.players.forEach((p, i) => {
      const r = this.rigs[i]; if (!r) return; r.pose(p, d, t); const me = i === you; r.ring.position.set(p.x, 0.025, p.z); r.ring.material.opacity = me ? 1 : 0.45; r.ring.scale.setScalar(me ? 1.18 : 0.95); r.ring.material.color.set(me ? 0xffd23a : TC[p.t]); r.blob.position.set(p.x, 0.02, p.z);
      if (p.st === ST.CAST && s.cast) f.castFx(p, dt); if (p.dash) for (let k = 0; k < 4; k++) f.add(p.x, 0.3 + Math.random() * 1.4, p.z, 0, 0, 0, 0.4, 0.45, ...(p.ch === 3 ? [1, 0.9, 0.3] : [0.65, 0.35, 1])); if (p.st === ST.SLIDE && Math.random() < 0.6) f.add(p.x, 0.1, p.z, (Math.random() - 0.5) * 2, 1, (Math.random() - 0.5) * 2, 0.4, 0.15, 0.3, 0.5, 0.2);
      if (p.st === ST.STUN && Math.random() < dt * 8) f.add(p.x + Math.cos(t * 9) * 0.3, 0.8, p.z + Math.sin(t * 9) * 0.3, 0, 0.6, 0, 0.5, 0.2, 1, 0.9, 0.3);
    });
    let by = b.y; const ca = s.cast ? s.players[b.owner] : null; if (ca) { const u = (s.cast - 100) / 900; by = 0.17 + Math.sin(Math.min(1, u) * 2.7) * (ca.ch === 1 ? 2 : ca.ch === 2 ? 0.2 : 1.5); } this.ball.position.set(b.x, by, b.z);
    const v = Math.hypot(b.vx, b.vz); if (v > 0.1) { this.ax.set(b.vz / v, 0, -b.vx / v); this.ball.quaternion.premultiply(this.q.setFromAxisAngle(this.ax, v * d / 0.17)); } this.bs.position.set(b.x, 0.022, b.z); this.bs.scale.setScalar(clamp(1.1 - by * 0.12, 0.4, 1.1)); f.ball(b, s.phase === PH.PLAY || this.fx.dragon.g.visible ? b.owner < 0 && s.phase === PH.PLAY ? b.type : 0 : 0, dt, t); f.update(dt, this.r.domElement.height / (2 * Math.tan(this.cam.fov * Math.PI / 360)));
    const me = s.players[you]; this.arrow.visible = !!me && s.phase < 2 && !s.replay; if (me) { this.arrow.position.set(me.x, 2.35 + Math.sin(t * 5) * 0.06, me.z); this.arrow.rotation.y = t * 2; }
    // Caméra
    const P = this.tp || (this.tp = new T.Vector3()), K = this.tl || (this.tl = new T.Vector3()); let k = 3.2;
    const M = [[0.8, 14.5, 24.5, 0.34], [0.92, 9.5, 17.5, 0.62], [0.55, 24, 25, 0.25]][this.mode], fx = me && s.phase < 2 ? b.x * 0.72 + me.x * 0.28 : b.x, fz = me && s.phase < 2 ? b.z * 0.75 + me.z * 0.25 : b.z;
    P.set(clamp(fx * M[0], -15, 15), M[1], M[2] + fz * M[3] * 0.55); K.set(clamp(fx, -17.5, 17.5), 0.4, fz * M[3] - 0.6);
    if (s.replay) { const g = s.replay; P.set(g * (L - 8.5) + (b.x - g * L) * 0.25, 2.6, b.z * 0.5 + (s.side || 1) * 8.5); K.set(b.x * 0.9 + g * 1.5, 0.9, b.z * 0.8); k = s.cut ? 99 : 5; }
    else if (ca) { const a = t * 0.5; P.set(ca.x + Math.cos(ca.face + 2.5) * 5.2 + Math.cos(a) * 0.5, 2.1, ca.z + Math.abs(Math.sin(ca.face + 2.5) * 3) + 3.2); K.set(ca.x, 1.3, ca.z); k = 6; }
    else if (s.phase === PH.GOAL && this.scorer !== undefined && t - this.goalT > 0.9) { const q = s.players[this.scorer]; if (q) { P.set(q.x - Math.sign(q.x) * 4.5, 2.4, Math.min(q.z + 5.5, 15)); K.set(q.x, 1.2, q.z); k = 2.6; } }
    else if (s.phase === PH.END) { const w = s.players.filter(p => p.st === ST.CHEER && p.s)[0] || s.players[1], a = 1.2 + Math.sin(t * 0.25) * 0.5; P.set(w.x + Math.cos(a) * 5.5, 1.9, w.z + Math.sin(a) * 5.5); K.set(w.x + 1.2, 1.3, w.z); k = 2; }
    if (s.menu) { const a = Math.sin(t * 0.13) * 0.55 + 1.35; P.set(s.menu.x + Math.cos(a) * 4.3, 1.55, s.menu.z + Math.sin(a) * 4.3); K.set(s.menu.x - 0.35, 1.12, s.menu.z); k = s.menu.cut ? 99 : 4; }
    const e = 1 - Math.exp(-k * dt); this.cp.lerp(P, e); this.cl.lerp(K, e * 1.0); this.shake *= Math.exp(-5 * dt); const h = this.shake * 0.35; this.cam.position.set(this.cp.x + Math.sin(t * 71) * h, this.cp.y + Math.sin(t * 83) * h, this.cp.z); this.cam.lookAt(this.cl); this.comp ? this.comp.render(dt) : this.r.render(this.s, this.cam);
  }
  project(x, y, z) { const v = this.pv || (this.pv = new T.Vector3()); v.set(x, y, z).project(this.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z < 1]; }
}
