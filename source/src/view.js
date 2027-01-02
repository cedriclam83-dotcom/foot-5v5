// Mise en scène : caméras du jeu PC, lumière, joueurs, ballon et pouvoirs affichés à partir de l'état du match.
import * as T from 'three';
import { compose } from './rendu.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as Stade from './stadium.js'; import * as Joueurs from './joueur.js'; import * as Forces from './pouvoirs.js'; import * as Pro from './pro.js';
import { Fx } from './fx.js';
import { L, W, PH, ST } from './sim.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, TC = [0x2f7bff, 0xff962e], RB = 0.165;
// Les six vues du jeu PC. Le champ d'origine est horizontal, pour un écran 16/9.
export const CAMS = ['Diffusion TV', 'Coop', 'Grand angle', 'Vue d\'ensemble', 'Derrière le joueur', 'Proche']; const CHAMP = [72, 70, 78, 82, 66, 62], haut = h => 2 * Math.atan(Math.tan(h * Math.PI / 360) * 9 / 16) * 180 / Math.PI;
export class View {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
    const s = this.s = new T.Scene(); s.background = new T.Color(0x060a18); s.fog = new T.Fog(0x0a1126, 60, 210);
    const pm = new T.PMREMGenerator(r); this.env = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.3; this.pm = pm;
    s.add(this.ciel = new T.HemisphereLight(0xe4eaf4, 0x46443a, 0.55));
    // Quatre mâts d'éclairage, comme dans un vrai stade : deux portent une ombre, deux adoucissent.
    const mat = (x, y, z, c, f, d) => { const l = new T.DirectionalLight(c, f); l.position.set(x, y, z); if (d) { const k = l.shadow.camera; k.left = -25; k.right = 25; k.top = 16; k.bottom = -16; k.near = 8; k.far = 70; l.shadow.bias = -0.0005; l.shadow.normalBias = 0.025; l.shadow.radius = d; } s.add(l); return l; };
    this.sun = mat(-17, 31, 20, 0xfff3e0, 2.6, 2.4); this.sun2 = mat(22, 30, 16, 0xf3f6ff, 1.7, 3.2); this.dos = [mat(19, 23, -27, 0xdbe8ff, 1.5), mat(-21, 23, -25, 0xe6eeff, 1.2)];
    this.cam = new T.PerspectiveCamera(36, 1, 0.3, 320); this.fx = new Fx(s); this.mode = 0; this.time = 0; this.rigs = []; this.cp = new T.Vector3(0, 9.3, 16.4); this.cl = new T.Vector3(); this.champ = haut(62); this.shake = 0; this.q = new T.Quaternion(); this.ax = new T.Vector3(); this.st = this.pv = null;
    const b = this.ball = new T.Mesh(new T.SphereGeometry(RB, 28, 20), new T.MeshStandardMaterial({ map: Stade.ballTexture(), roughness: 0.55, color: 0xd6d6d6 })); b.castShadow = true; b.visible = false; s.add(b); this.bp = new T.Vector3(0, RB, 0); this.but = new T.Vector3(); this.dec = new T.Vector3(); this.vb = new T.Vector3(); this.tenu = 0; this.cle = '';
    const blob = document.createElement('canvas'); blob.width = blob.height = 64; const g = blob.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.6)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); this.blobM = new T.MeshBasicMaterial({ map: new T.CanvasTexture(blob), transparent: true, depthWrite: false }); this.bs = new T.Mesh(new T.PlaneGeometry(0.7, 0.7), this.blobM); this.bs.rotation.x = -Math.PI / 2; s.add(this.bs);
    this.setQuality(2); addEventListener('resize', () => this.size()); this.size();
  }
  // ---------- Chargement des ressources d'origine ----------
  liste(size) { const l = []; for (let s = 0; s < size; s++) for (const t of [0, 1]) l.push([s, t]); return l; }
  async decor() { await Stade.charge(); if (!this.st) { this.st = Stade.buildStadium(this.s); this.st.qualite(this.quality); this.reflets(); } }
  // Reflets pris dans le stade lui-même : les projecteurs et les écrans se voient sur la peau et les chaussures.
  reflets() { const c = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType }), k = new T.CubeCamera(.5, 200, c), v = this.rigs.map(r => r.g.visible), t = this.r.toneMapping; k.position.set(0, 2, 0); this.s.environment = null; for (const r of this.rigs) r.g.visible = false; this.r.toneMapping = T.NoToneMapping; k.update(this.r, this.s); this.r.toneMapping = t; this.rigs.forEach((r, i) => { r.g.visible = v[i]; }); this.env.dispose(); this.env = this.pm.fromCubemap(c.texture).texture; c.dispose(); this.s.environmentIntensity = .6; this.s.environment = this.quality ? this.env : null; }
  async prepareVitrine(ch) { const q = this.quality; await Promise.all([this.decor(), Joueurs.charge(q, [[ch, 0]])]); return Joueurs.pret(q, [[ch, 0]]); }
  async prepare(size) {
    const q = this.quality; await Promise.all([this.decor(), Forces.charge2(), Pro.charge(), Joueurs.charge(q, this.liste(size))]); if (!!q !== !!this.quality) return this.prepare(size);
    if (!this.pv) { this.pv = new Forces.Pouvoirs(this.s); this.pv.poussiere = (x, z) => this.fx.add(x + Math.random() - 0.5, 0.15, z + Math.random() - 0.5, 0, 0.8, 0, 0.6, 0.5, 0.18, 0.3, 0.16); this.chauffe(); }
  }
  pret(size) { return !!this.st && !!this.pv && Pro.pret() && Joueurs.pret(this.quality, this.liste(size)); }
  // Prépare les matières et les images des pouvoirs : le premier tir spécial ne doit pas figer l'image.
  chauffe() { const r = this.r, c = r.getRenderTarget(); this.pv.g.traverse(o => { const m = o.material; if (m) for (const k of ['map', 'emissiveMap']) if (m[k]) r.initTexture(m[k]); }); if (this.comp) r.setRenderTarget(this.comp.renderTarget1); r.compile(this.s, this.cam); r.setRenderTarget(c); }
  setQuality(q) { // 0 léger, 1 moyen, 2 beau, 3 réaliste
    this.quality = q; this.res = 1; const sh = [0, 1024, 2048, 3072][q]; this.s.environment = q ? this.env : null; this.ciel.intensity = q ? 0.55 : 1.5; if (this.r.shadowMap.enabled !== !!sh) { this.r.shadowMap.enabled = !!sh; this.s.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); }
    for (const [l, t] of [[this.sun, sh], [this.sun2, q === 3 ? 2048 : 0]]) { l.castShadow = !!t; if (t && l.shadow.mapSize.x !== t) { l.shadow.mapSize.set(t, t); l.shadow.map?.dispose(); l.shadow.map = null; } }
    // Image légère : un seul projecteur plus fort. Chaque lumière en moins allège tous les pixels.
    this.sun2.visible = this.dos[0].visible = q > 0; this.dos[1].visible = q > 1; this.sun.intensity = q ? 2.6 : 4.4; this.comp?.dispose(); this.comp = q > 1 ? compose(this.r, this.s, this.cam, q) : null; this.size(); this.st?.qualite(q); return this.habille();
  }
  // Après un changement d'image : les tenues correspondantes sont chargées, puis posées sans couper le match.
  async habille() { const q = this.quality, R = this.rigs; if (!R.length) return; await Joueurs.charge(q, R.map(r => [r.ch, r.tenue])); if (q === this.quality && R === this.rigs) for (const r of R) r.habille(q); }
  setRes(v) { this.res = v; this.size(); }
  size() { const w = innerWidth, h = innerHeight; const q = this.quality ?? 2, budget = [1500000, 2200000, 3000000, 3000000][q]; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, [1, 1.25, 2, 2][q], Math.sqrt(budget / Math.max(1,w*h))) * (this.res || 1)); this.r.setSize(w, h, false); this.comp?.setPixelRatio(this.r.getPixelRatio()); this.comp?.setSize(w, h); this.cam.aspect = w / h; this.cadre(); }
  cadre() { this.cam.fov = clamp(this.champ * Math.sqrt(1.78 / this.cam.aspect), 26, 72); this.cam.updateProjectionMatrix(); }
  vide() { for (const r of this.rigs) { this.s.remove(r.g, r.ring, r.blob); r.dispose(); r.ring.geometry.dispose(); r.ring.material.dispose(); } this.rigs = []; this.pv?.vide(); this.dec.set(0, 0, 0); this.cle = ''; this.tenu = 0; this.scorer = undefined; this.goalT = this.endT = undefined; }
  ajoute(ch, t, pro) { const r = new Joueurs.Joueur(ch, t, this.quality, pro); r.ring = new T.Mesh(new T.RingGeometry(0.47, 0.525, 48), new T.MeshBasicMaterial({ color: TC[t], transparent: true, depthWrite: false, toneMapped: false })); r.ring.rotation.x = -Math.PI / 2; r.blob = new T.Mesh(new T.PlaneGeometry(1.2, 1.2), this.blobM); r.blob.rotation.x = -Math.PI / 2; this.s.add(r.g, r.ring, r.blob); this.rigs.push(r); return r; }
  // Change l'apparence d'un joueur en plein match (pote qui arrive ou qui repart).
  change(i, pro) { const a = this.rigs[i]; if (!a) return; const r = new Joueurs.Joueur(a.ch, a.team, this.quality, pro); r.ring = a.ring; r.blob = a.blob; this.s.remove(a.g); a.dispose(); this.s.add(r.g); this.rigs[i] = r; }
  setup(size, pros) { this.vide(); this.ball.visible = true; for (let i = 0; i < size * 2; i++) this.ajoute(i % size, i < size ? 0 : 1, pros?.[i]); }
  // Accueil : le joueur favori seul, face à la caméra, dans le stade.
  vitrine(ch, geste, pro) { if (pro && !pro.l.o ? !Pro.pret() : !Joueurs.pret(this.quality, [[ch, 0]])) return false; const cle = pro ? JSON.stringify([ch, pro.l, { ...pro.k, logo: 0 }]) : 'j' + ch; if (this.rigs.length !== 1 || this.rigs[0].cle !== cle) { const a = this.rigs.length === 1 && this.rigs[0].pro && pro ? this.rigs[0] : null, rep = a && [a.repos, a.cap]; this.vide(); const r = this.ajoute(ch, 0, pro); r.cle = cle; if (rep) { [r.repos, r.cap] = rep; r.g.position.set(0, 0, -.4); } r.ring.visible = false; this.ball.visible = true; if (geste) r.joue(['', 'but2', 'joie2', 'but3', 'but1'][ch], { fi: 0.01, fo: 0.35 }); this.menuT = this.menuT ?? this.time; } return true; }
  event(e, s) {
    const f = this.fx, b = s.ball, p = e.i !== undefined ? s.players[e.i] : null, r = this.rigs[e.i], X = this.pv; if (r && p) { if (e.k === 'take') e.passe = b.last >= 0 && b.last !== e.i && s.players[b.last]?.t === p.t; const av = r.evenement(e, p, s); if (av) this.tenu = av; }
    switch (e.k) {
      case 'shot': if (e.type >= 4) { this.shake = 0.55; f.ring(p.x, p.z, 4, 0xffffff, 0.5); f.burst(b.x, 0.3, b.z, 50, 8, { 4: [1, 0.45, 0.1], 5: [1, 0.95, 0.3], 6: [0.3, 1, 0.5], 7: [0.7, 0.4, 1] }[e.type], { s: 0.4 }); } else f.burst(b.x, 0.1, b.z, 8, 3, [0.25, 0.42, 0.16], { s: 0.14 }); break;
      case 'slide': f.burst(p.x, 0.1, p.z, 14, 3.5, [0.22, 0.38, 0.14], { s: 0.17 }); break; case 'tackle': f.burst(b.x, 0.2, b.z, 20, 5, [0.9, 0.9, 0.8], { s: 0.2 }); this.shake = Math.max(this.shake, 0.18); break;
      case 'wave': this.shake = 0.5; X?.onde(p); if (p.ch === 2) { f.ring(p.x, p.z, 7.3, 0x58f0a0, 0.9); f.ring(p.x, p.z, 4.6, 0xffffff, 0.6); f.burst(p.x, 0.2, p.z, 60, 9, [0.25, 0.5, 0.3], { s: 0.45 }); } else { for (let i = 0; i < 3; i++) f.ring(p.x, p.z, 4 + i * 1.5, 0xff7a1f, 0.5 + i * 0.2); f.burst(p.x, 0.3, p.z, 110, 12, [1, 0.4, 0.08], { s: 0.5, up: 0.5 }); } break;
      case 'dash': f.ring(p.x, p.z, 2.5, p.ch === 3 ? 0xffe03a : 0xb07cff, 0.4); break; case 'blast': f.burst(p.x, 0.8, p.z, 24, 6, [1, 0.8, 0.5]); break;
      case 'save': f.burst(e.x, e.y, e.z, 26, 5, [1, 1, 0.9], { s: 0.2 }); this.shake = Math.max(this.shake, 0.2); break; case 'post': f.burst(e.x, e.y, e.z, 26, 7, [1, 0.95, 0.7], { s: 0.18 }); this.shake = 0.35; break; case 'wall': if (e.v > 0.35) f.burst(e.x, e.y, e.z, 7, 3, [0.7, 0.8, 1], { s: 0.14 }); break;
      case 'trick': f.ring(p.x, p.z, 1.3, 0xffffff, 0.35); break;
      case 'goal': { this.shake = 0.7; const n = this.st.nets[e.x > 0 ? 1 : 0], d = Math.sign(e.x); n.k = 1; n.y = e.y; n.z = e.z; f.etoile(d * (L - 0.4), 1.4, e.z, e.t); for (const z of [-1, 1]) f.canon(d * (L - 0.8), z * (W - 1), e.t); for (let i = 0; i < 4; i++) f.fusee(-13 + i * 8.6, -21, e.t, 0.35 + i * 0.28); this.goalT = this.time; this.goalB = { x: e.x, y: e.y, z: e.z, d }; this.scorer = e.i; break; }
      case 'end': this.endT = this.time; this.pluieT = 0; this.gagne = e.w === 1 ? 1 : 0; for (let i = 0; i < 5; i++) f.fusee(-16 + i * 8, -21, this.gagne, 0.3 + i * 0.4); break;
    }
  }
  // Ballon affiché : trajectoire des scènes de pouvoir, mains du gardien, touches du pied ; sinon la place exacte du jeu. Les passages de l'un à l'autre sont fondus.
  ballon(s, dt) {
    const b = s.ball, p = b.owner >= 0 ? s.players[b.owner] : null, r = p && this.rigs[b.owner], V = this.but; let cle = 'l' + b.owner;
    if (p && r && s.cast) { Joueurs.ballonScene(p.ch, clamp((s.cast - 100) / 900, 0, 1), p, r.saut, V); cle = 'scene'; } else if (p && r && !p.s && s.phase === PH.PLAY) { r.mains(V); cle = 'mains' + p.i; }
    else { V.set(b.x, Math.max(RB, b.y), b.z); const v = p ? Math.hypot(p.vx, p.vz) : 0; if (v > 1 && p.st === ST.RUN) { const e = (Math.abs(Math.sin(r.phase * 2 * Math.PI)) * 0.34 - 0.13) * clamp(v / 6, 0, 1); V.x += Math.cos(p.face) * e; V.z += Math.sin(p.face) * e; } }
    const D = this.dec, B = this.bp; if (cle !== this.cle || this.tenu > 0) { if (this.tenu > 0) { this.tenu -= dt; const q = this.cle.startsWith('scene') ? null : this.rigs[b.last]?.g.position; if (q && this.qx !== undefined) { B.x += q.x - this.qx; B.z += q.z - this.qz; } } D.copy(B).sub(V); if (D.length() > (this.tenu > 0 ? 9 : 4.5) || !this.cle) D.set(0, 0, 0); this.cle = cle; } else D.multiplyScalar(Math.exp(-dt / (cle[0] === 'l' && b.owner < 0 ? 0.05 : 0.08)));
    const q = this.rigs[b.last]?.g.position; this.qx = q?.x; this.qz = q?.z; const x = B.x, z = B.z; B.copy(V).add(D); B.y = Math.max(RB, B.y); this.ball.position.copy(B); const dx = B.x - x, dz = B.z - z, l = Math.hypot(dx, dz); if (l > 0.0005 && l < 2 && !cle.startsWith('mains')) this.ball.quaternion.premultiply(this.q.setFromAxisAngle(this.ax.set(dz / l, 0, -dx / l), l / RB));
    this.bs.position.set(B.x, 0.022, B.z); this.bs.visible = this.ball.visible; this.bs.scale.setScalar(clamp(1.1 - B.y * 0.12, 0.4, 1.1) * (this.quality ? 0.8 : 1)); return p && s.cast ? p : null;
  }
  render(s, you, dt) {
    dt = Math.min(dt, 0.1); this.time += dt; if (!this.st) { this.r.setRenderTarget(null); this.r.clear(); return; } const t = this.time, b = s.ball, f = this.fx, d = dt * (s.cast ? 0.36 : 1), fete = s.phase === PH.GOAL || s.phase === PH.END;
    this.st.t.value = t; const ex = fete ? 1 : clamp((Math.abs(b.x) - 9) / 30, 0.05, 0.4); this.st.ex.value += (ex - this.st.ex.value) * dt * 3; this.st.led.offset.x = (t * 0.035) % 1;
    for (const n of this.st.nets) if (n.k > 0.01) { n.k *= Math.exp(-2.2 * dt); const a = n.m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), q = Math.hypot(x + n.s * n.z * 1, y + 1.1 - n.y); a.setZ(i, n.s * Math.exp(-q * q * 1.1) * Math.sin(n.k * 9) * 0.5 * n.k); } a.needsUpdate = true; }
    let rue = null; s.players.forEach((p, i) => {
      const r = this.rigs[i]; if (!r) return; r.pose(p, s, d, i === you); const me = i === you; r.ring.position.set(p.x, 0.025, p.z); r.g.visible = Math.abs(p.z) < 25; r.ring.visible = r.g.visible && !s.menu && s.phase !== PH.END && !s.cast; r.ring.material.opacity = me ? .9 : 0.4; r.ring.scale.setScalar(me ? 1.18 : 0.95); r.ring.material.color.set(me ? 0xffd23a : r.pro ? r.pro.k.rond ?? r.pro.k.c1 : r.rond ?? TC[p.t]); r.blob.position.set(p.x, 0.02, p.z); r.blob.visible = r.g.visible && (!this.quality || r.saut < 0.05 && !s.menu); r.blob.scale.setScalar(this.quality ? 0.7 : 1);
      if (p.st === ST.CAST && s.cast) f.castFx(p, d); if (p.dash) { rue = p; for (let k = 0; k < 2; k++) f.add(p.x, 0.3 + Math.random() * 1.4, p.z, 0, 0, 0, 0.4, 0.4, ...(p.ch === 3 ? [1, 0.9, 0.3] : [0.65, 0.35, 1])); } if (p.st === ST.SLIDE && Math.random() < 0.6) f.add(p.x, 0.1, p.z, (Math.random() - 0.5) * 2, 1, (Math.random() - 0.5) * 2, 0.4, 0.15, 0.22, 0.4, 0.15);
      if (p.st === ST.STUN && Math.random() < dt * 8) f.add(p.x + Math.cos(t * 9) * 0.3, 0.8, p.z + Math.sin(t * 9) * 0.3, 0, 0.6, 0, 0.5, 0.2, 1, 0.9, 0.3);
    });
    const ca = this.ballon(s, d), B = this.bp, type = b.owner < 0 && s.phase === PH.PLAY ? b.type : 0; f.ball({ x: B.x, y: B.y, z: B.z, vx: b.vx, vy: b.vy, vz: b.vz }, type, dt, t, this.cam.position); f.update(d, this.r.domElement.height / (2 * Math.tan(this.cam.fov * Math.PI / 360)));
    if (this.pv && !this.pv.majRonde(d)) { this.vb.set(b.vx, b.vy, b.vz); this.pv.maj(d, ca ? { p: ca, ch: ca.ch, K: clamp((s.cast - 100) / 900, 0, 1) } : null, { p: B, v: this.vb }, type, rue); }
    if (s.phase === PH.END && this.endT !== undefined && t - this.endT < 9) { if ((this.pluieT -= dt) <= 0) { this.pluieT = 0.35; f.pluie(this.gagne, 26); if (Math.random() < 0.35) f.fusee((Math.random() - 0.5) * 34, -21, this.gagne); } }
    const me = s.players[you]; this.ecarte(s, ca);
    this.camera(s, me, ca, dt, t); this.comp ? this.comp.render(dt) : this.r.render(this.s, this.cam);
  }
  // Scène de pouvoir : personne ne doit cacher le lanceur. Ceux qui sont entre la caméra et lui ne sont pas dessinés, puis reviennent.
  ecarte(s, ca) { if (!ca) return; const C = this.cam.position, dx = ca.x - C.x, dz = ca.z - C.z, l2 = dx * dx + dz * dz || 1; for (const p of s.players) { if (p.i === ca.i) continue; const u = ((p.x - C.x) * dx + (p.z - C.z) * dz) / l2, e = Math.hypot(p.x - C.x - dx * u, p.z - C.z - dz * u); if (u > -0.1 && u < 0.97 && e < 0.9 + u * 0.4 || Math.hypot(p.x - ca.x, p.z - ca.z) < 0.9) { const r = this.rigs[p.i]; r.g.visible = r.blob.visible = false; } } }
  camera(s, me, ca, dt, t) {
    const P = this.tp || (this.tp = new T.Vector3()), K = this.tl || (this.tl = new T.Vector3()), B = this.bp, b = s.ball, large = clamp((this.cam.aspect - 0.9) / 0.6, 0, 1); let k = 3.6, champ = CHAMP[this.mode] || 62;
    const Bx = clamp(B.x, -L + 3.5, L - 3.5), Bz = clamp(B.z, -W, W), J = me || s.players[b.owner] || s.players[b.last] || { x: B.x, z: B.z, t: 0 }, Jx = clamp(J.x, -L + 3.5, L - 3.5);
    K.set(Bx + clamp(b.vx * 0.22, -2.2, 2.2) * (b.owner < 0 || s.cast ? 1 : 0.6), 0.35, Bz * 0.32 + 0.65); P.set(K.x * 0.9, 13.2, 20.7 + Bz * 0.08);
    switch (this.mode) {
      case 1: K.set((Bx + Jx) / 2, 0.4, (Bz + J.z) * 0.20 + 0.5); P.set(K.x * 0.92, 15.0, 23.5); break; case 2: P.set(K.x, 6, Bz * 0.6 + 10.8); break; case 3: K.set(Bx * 0.06, 0, 0.5); P.set(Bx * 0.06, 22.5, 28.5); break;
      case 4: { const S = J.t ? -1 : 1, x = clamp(J.x * S, -L + 1, L - 4) * S; K.set(x + 7 * S, 0.9, lerp(J.z, Bz, 0.35)); P.set(x - 7.6 * S, 4.3, J.z * 0.9); break; } case 5: P.set(K.x, 4.5, Bz * 0.66 + 9); break;
    }
    if (P.z > 17) P.y = Math.max(P.y, 3.8 + (P.z - 17.5) * 0.86);
    for (const p of s.players) { const q = Math.hypot(P.x - p.x, P.y - 1, P.z - p.z); if (q < 3.8) P.y += 3.8 - q; }
    if (ca) { const S = Math.cos(ca.face) < 0 ? -1 : 1, h = this.rigs[ca.i].saut; P.set(ca.x + 2.1 * S, 1.35 + h * 0.35, Math.min(ca.z + 4.9, 17)); K.set(ca.x + 0.45 * S, 1.15 + h * 0.75, ca.z); k = 5; champ = 72; }
    else if (s.phase === PH.GOAL && this.goalT !== undefined) { const q = s.players[this.scorer]; if (t - this.goalT < 1.15 || !q) { const G = this.goalB; P.set(G.x - 1.9 * G.d, 2.7 + B.y * 0.35, Math.min(G.z + 6.4, 15.8)); K.set(G.x + 0.9 * G.d, B.y * 0.8 + 0.45, G.z); k = 4.2; } else { const S = Math.sign(q.x) || 1; P.set(q.x - S * 2.6, 1.9, Math.min(q.z + 5.2, 16)); K.set(q.x - S * 0.9 * large, 1.15, q.z); k = 3; } }
    else if (s.phase === PH.END) { const w = s.players.find(p => p.st === ST.CHEER && p.s) || s.players[1]; P.set(w.x - 2.1 * large, 1.65, Math.min(w.z + 5.6, 17)); K.set(w.x - 2.1 * large, 0.95, w.z); k = 2; }
    if (s.menu) { const u = t - (this.menuT ?? t), e = Math.exp(-u * 2.2), o = Math.sin(t * 0.35), dx = 1.02 * large; P.set(0.2 - dx * 0.55 + o * 0.26, 1.18 + e * 2.6, 3.45 + e * 5.2 + (1 - large) * 1.2); K.set(-0.14 - dx + o * 0.08, 0.95, -0.4); k = u < 1.6 ? 99 : 7; champ = 62; const q = this.rigs[0]?.corps.scale.y || 1; if (this.plan === 'tete') { P.set(.12 - dx * .3, 1.66 * q, .85); K.set(-dx * .3, 1.6 * q, -.4); } else if (this.plan === 'pieds') { P.set(.5 - dx * .42, .7, 1.3); K.set(-dx * .42, .2, -.35); } else if (this.plan === 'dos') { P.set(-dx * .5, 1.45, 1.75); K.set(-dx * .5, 1.18 * q, -.4); } }
    const e = 1 - Math.exp(-k * dt); this.cp.lerp(P, e); this.cl.lerp(K, e); const c = lerp(this.champ, haut(champ), 1 - Math.exp(-4 * dt)); if (Math.abs(c - this.champ) > 0.002) { this.champ = c; this.cadre(); }
    this.shake *= Math.exp(-5 * dt); const h = this.shake * 0.3; this.cam.position.set(this.cp.x + Math.sin(t * 71) * h, this.cp.y + Math.sin(t * 83) * h, this.cp.z); this.cam.lookAt(this.cl);
  }
  // Vue de dos : pousser le stick vers le haut avance vers le but adverse, comme sur PC.
  oriente(i, team) { if (this.mode !== 4) return i; const S = team ? -1 : 1; return { ...i, mx: -i.mz * S, mz: i.mx * S }; }
  project(x, y, z) { const v = this.pr || (this.pr = new T.Vector3()); v.set(x, y, z).project(this.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z < 1]; }
}
