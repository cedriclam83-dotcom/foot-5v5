// Effets : particules, confettis, ondes, dragon de feu, éclairs, rochers, comète.
import * as T from 'three';
import { L, W } from './sim.js';
const R = (a = 1) => (Math.random() * 2 - 1) * a, N = 1800;
export class Fx {
  constructor(scene) {
    this.scene = scene; this.n = 0; this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 4); this.siz = new Float32Array(N); this.p = Array.from({ length: N }, () => ({ l: 0 }));
    const g = this.pg = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('c', new T.BufferAttribute(this.col, 4)); g.setAttribute('s', new T.BufferAttribute(this.siz, 1));
    this.pm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 600 } }, vertexShader: 'attribute vec4 c;attribute float s;varying vec4 v;uniform float k;void main(){v=c;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(160.,s*k/-m.z);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec4 v;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),1.6);gl_FragColor=vec4(v.rgb,v.a*a);}' });
    const pts = new T.Points(g, this.pm); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
    // Confettis
    this.cf = Array.from({ length: 420 }, () => ({ l: 0 })); this.cm = new T.InstancedMesh(new T.PlaneGeometry(0.13, 0.08), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), 420); this.cm.frustumCulled = false; this.cm.count = 0; scene.add(this.cm); this.o = new T.Object3D(); this.c = new T.Color();
    this.rings = []; this.rg = new T.RingGeometry(0.82, 1, 48); this.rg.rotateX(-Math.PI / 2);
    // Traînée du ballon
    this.tn = 26; this.tp = []; const tg = this.tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(new Float32Array(this.tn * 6), 3)); tg.setAttribute('a', new T.BufferAttribute(new Float32Array(this.tn * 2), 1)); const ix = []; for (let i = 0; i < this.tn - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ix);
    this.tm = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(0xbfe4ff) } }, vertexShader: 'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying float v;void main(){gl_FragColor=vec4(c,v);}' }); const tr = new T.Mesh(tg, this.tm); tr.frustumCulled = false; scene.add(tr);
    this.light = new T.PointLight(0xff7a20, 0, 16, 1.6); scene.add(this.light);
    this.dragon = new Dragon(scene); this.rocks = []; this.rm = this.rockMat(); this.rgeo = [0, 1, 2].map(k => { const q = new T.ConeGeometry(0.42, 1, 6, 4), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i); a.setXYZ(i, a.getX(i) * (1 + Math.sin(i * 7.1 + k) * 0.28), y, a.getZ(i) * (1 + Math.cos(i * 5.3 + k * 2) * 0.28)); } q.translate(0, 0.5, 0); q.computeVertexNormals(); return q; });
    for (const m of [new T.Mesh(this.rg, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false })), new T.Mesh(this.rgeo[0], this.rm)]) { m.visible = false; scene.add(m); } // gardés cachés : leurs programmes restent prêts
    this.pts = pts; this.bolts = []; this.boltM = new T.LineBasicMaterial({ color: 0xfff27a, toneMapped: false }); const bl = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 1, 0)]), this.boltM); bl.visible = false; scene.add(bl);
  }
  rockMat() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#3dff8a'; g.lineWidth = 3; for (let i = 0; i < 12; i++) { g.beginPath(); let x = Math.random() * 128, y = 128; g.moveTo(x, y); while (y > 10) { x += R(18); y -= 10 + Math.random() * 14; g.lineTo(x, y); } g.stroke(); }
    return new T.MeshStandardMaterial({ color: 0x2c2f33, roughness: 0.95, emissive: 0xffffff, emissiveMap: new T.CanvasTexture(c), emissiveIntensity: 1.6, flatShading: true });
  }
  add(x, y, z, vx, vy, vz, l, s, r, g, b, o = {}) { const p = this.p[this.n = (this.n + 1) % N]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.l = p.L = l; p.s = s; p.r = r; p.g = g; p.b = b; p.gr = o.gr || 0; p.dr = o.dr || 0; p.grow = o.grow || 0; }
  burst(x, y, z, n, sp, [r, g, b], o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, e = Math.random() * (o.up ?? 1), v = sp * (0.3 + Math.random() * 0.7); this.add(x, y, z, Math.cos(a) * v * (1 - e * 0.5), e * v, Math.sin(a) * v * (1 - e * 0.5), (o.l || 0.6) * (0.5 + Math.random() * 0.5), o.s || 0.25, r, g, b, { gr: o.gr ?? 6, dr: o.dr || 1 }); } }
  ring(x, z, r, col, t = 0.7, y = 0.06) { const m = new T.Mesh(this.rg, new T.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false })); m.position.set(x, y, z); this.scene.add(m); this.rings.push({ m, r, t, T: t }); }
  confetti(x, y, z, team) { const C = team ? [0xd22c33, 0xffffff, 0xffd23a, 0xff8a8a] : [0x2f6df0, 0xffffff, 0xffd23a, 0x6fc4ff]; let k = 0; for (const c of this.cf) { if (c.l > 0 || k++ > 190) continue; const a = Math.random() * 6.28, v = 2 + Math.random() * 6; Object.assign(c, { l: 4 + Math.random() * 2, x, y: y + 0.5, z: z + R(1.5), vx: Math.cos(a) * v, vy: 5 + Math.random() * 7, vz: Math.sin(a) * v, a: R(6), b: R(6), w: R(9), c: C[Math.random() * 4 | 0] }); } }
  rockAt(x, z, h, d) { const m = new T.Mesh(this.rgeo[Math.random() * 3 | 0], this.rm); m.position.set(x, 0, z); m.rotation.set(R(0.25), Math.random() * 6, R(0.25)); m.scale.set(1, 0.01, 1); m.castShadow = true; this.scene.add(m); this.rocks.push({ m, h, t: -d, w: 0.8 + Math.random() * 0.7 }); }
  quake(x, z, r) { for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28 + R(0.2), q = r * (0.45 + Math.random() * 0.55); this.rockAt(x + Math.cos(a) * q, z + Math.sin(a) * q, 0.7 + Math.random() * 1.5, q * 0.05); } this.ring(x, z, r * 1.6, 0x58f0a0, 0.9); this.ring(x, z, r, 0xffffff, 0.6); this.burst(x, 0.2, z, 60, 9, [0.25, 0.5, 0.3], { s: 0.5 }); }
  bolt(x0, y0, z0, x1, y1, z1, l = 0.16) { const p = [], n = 9; for (let i = 0; i <= n; i++) { const u = i / n, j = i && i < n ? 0.35 : 0; p.push(new T.Vector3(x0 + (x1 - x0) * u + R(j), y0 + (y1 - y0) * u + R(j), z0 + (z1 - z0) * u + R(j))); } const m = new T.Line(new T.BufferGeometry().setFromPoints(p), this.boltM); this.scene.add(m); this.bolts.push({ m, l }); }
  // Accompagne le ballon selon le tir en cours
  ball(b, type, dt, time) {
    const v = Math.hypot(b.vx, b.vy, b.vz), C = { 3: 0xbfe4ff, 4: 0xff7a1f, 5: 0xfff06a, 6: 0x58f0a0, 7: 0xb07cff }[type];
    if (C !== undefined && v > 9) { this.tp.unshift([b.x, b.y, b.z]); this.tm.uniforms.c.value.set(C); } else this.tp.pop(); if (this.tp.length > this.tn) this.tp.length = this.tn;
    const P = this.tg.attributes.position.array, A = this.tg.attributes.a.array, w0 = type >= 4 ? 0.3 : 0.15; for (let i = 0; i < this.tn; i++) { const q = this.tp[Math.min(i, this.tp.length - 1)] || [0, -5, 0], w = w0 * (1 - i / this.tn); P.set([q[0], q[1] - w, q[2], q[0], q[1] + w, q[2]], i * 6); A[i * 2] = A[i * 2 + 1] = i < this.tp.length ? 0.5 * (1 - i / this.tn) : 0; } this.tg.attributes.position.needsUpdate = this.tg.attributes.a.needsUpdate = true;
    const hot = type >= 4 && v > 9; this.light.intensity += ((hot ? 90 : 0) - this.light.intensity) * Math.min(1, dt * 10); if (hot) { this.light.position.set(b.x, b.y + 0.8, b.z); this.light.color.set(C); }
    this.dragon.update(b, type === 4 && v > 9, dt, time, this);
    if (!hot) return; const n = Math.ceil(dt * 200);
    for (let i = 0; i < n; i++) {
      const u = Math.random(), x = b.x - b.vx * dt * u, y = b.y - b.vy * dt * u, z = b.z - b.vz * dt * u;
      if (type === 4) this.add(x + R(0.3), y + R(0.3), z + R(0.3), R(1.5), 1 + Math.random() * 2, R(1.5), 0.5, 0.5, 1, 0.3 + Math.random() * 0.3, 0.05);
      else if (type === 5) this.add(x, y, z, R(4), R(4), R(4), 0.35, 0.22, 1, 0.95, 0.4, { dr: 3 });
      else if (type === 6) this.add(x, y, z, R(2), R(1), R(2), 0.5, 0.35, 0.2, 0.9, 0.45, { gr: 6 });
      else { const a = time * 26 + u * 2, r = 0.55; this.add(x, y + Math.cos(a) * r, z + Math.sin(a) * r, 0, 0, 0, 0.75, 0.32, 0.62, 0.35, 1); this.add(x + R(0.2), y + R(0.2), z, R(0.5), R(0.5), R(0.5), 0.9, 0.18, 1, 0.85, 1); }
    }
    if (type === 5 && Math.random() < dt * 30) this.bolt(b.x, b.y, b.z, b.x - b.vx * 0.08, b.y + R(1), b.z + R(1.2));
    if (type === 6 && Math.abs(b.x) < L && Math.abs(b.z) < W) { this.acc = (this.acc || 0) + v * dt; if (this.acc > 0.7) { this.acc = 0; for (const s of [-1, 1]) this.rockAt(b.x, b.z + s * (0.7 + Math.random() * 0.6), 0.8 + Math.random() * 1.4, 0); } }
  }
  castFx(p, dt) { // préparation du pouvoir
    const C = { 1: [1, 0.4, 0.08], 2: [0.25, 1, 0.5], 3: [1, 0.95, 0.3], 4: [0.65, 0.35, 1] }[p.ch]; for (let i = 0; i < Math.ceil(dt * 130); i++) { const a = Math.random() * 6.28, r = 0.6 + Math.random() * 1.1; this.add(p.x + Math.cos(a) * r, 0.1, p.z + Math.sin(a) * r, -Math.sin(a) * 3, 2 + Math.random() * 3, Math.cos(a) * 3, 0.7, 0.3, ...C); }
    if (p.ch === 3 && Math.random() < dt * 14) this.bolt(p.x + R(2), 7, p.z + R(2), p.x, 0.2, p.z, 0.2); if (Math.random() < dt * 5) this.ring(p.x, p.z, 2.6, new T.Color(...C), 0.5);
  }
  update(dt, h) {
    let live = 0; this.pm.uniforms.k.value = h; for (let i = 0; i < N; i++) { const p = this.p[i]; if (p.l <= 0) { this.siz[i] = 0; continue; } live++; p.l -= dt; p.vy -= p.gr * dt; const d = 1 - Math.min(1, p.dr * dt); p.vx *= d; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.03) { p.y = 0.03; p.vy *= -0.3; } const u = Math.max(0, p.l / p.L); this.pos.set([p.x, p.y, p.z], i * 3); this.col.set([p.r, p.g, p.b, u], i * 4); this.siz[i] = p.s * (0.5 + u * 0.5); }
    this.pts.visible = live > 0; if (live) for (const a of ['position', 'c', 's']) this.pg.attributes[a].needsUpdate = true;
    let k = 0; for (const c of this.cf) { if (c.l <= 0) continue; c.l -= dt; c.vy += (-1.7 - c.vy) * dt * 1.8; c.vx *= 1 - dt * 1.2; c.vz *= 1 - dt * 1.2; c.x += c.vx * dt; c.y = Math.max(0.03, c.y + c.vy * dt); c.z += c.vz * dt; if (c.y > 0.04) { c.a += c.w * dt; c.b += c.w * 0.7 * dt; } this.o.position.set(c.x, c.y, c.z); this.o.rotation.set(c.a, c.b, 0); this.o.scale.setScalar(Math.min(1, c.l)); this.o.updateMatrix(); this.cm.setMatrixAt(k, this.o.matrix); this.cm.setColorAt(k++, this.c.set(c.c)); }
    this.cm.count = k; if (k) { this.cm.instanceMatrix.needsUpdate = true; this.cm.instanceColor.needsUpdate = true; }
    this.rings = this.rings.filter(r => { r.t -= dt; const u = 1 - r.t / r.T; r.m.scale.setScalar(0.2 + r.r * (1 - (1 - u) ** 2)); r.m.material.opacity = Math.max(0, 1 - u) * 0.9; if (r.t > 0) return true; this.scene.remove(r.m); r.m.material.dispose(); });
    this.bolts = this.bolts.filter(b => { b.l -= dt; if (b.l > 0) return true; this.scene.remove(b.m); b.m.geometry.dispose(); });
    this.rocks = this.rocks.filter(r => { r.t += dt; const s = r.t < 0 ? 0.01 : r.t < 0.16 ? r.t / 0.16 : r.t < 1.5 ? 1 : 1 - (r.t - 1.5) / 0.6; r.m.scale.set(r.w, Math.max(0.01, r.h * s), r.w); if (r.t < 2.1) return true; this.scene.remove(r.m); });
  }
}
class Dragon {
  constructor(scene) {
    const S = this.S = 60, Q = this.Q = 10; this.path = []; this.on = 0; this.g = new T.Group(); this.g.visible = false; scene.add(this.g);
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#100300'; x.fillRect(0, 0, 256, 128); for (let j = 0; j < 10; j++) for (let i = 0; i < 20; i++) { x.fillStyle = `rgb(${90 + Math.random() * 90},${18 + Math.random() * 25},0)`; x.beginPath(); x.arc(i * 13 + (j % 2) * 6.5, j * 13 + 6, 5, 0, 7); x.fill(); } x.strokeStyle = '#ffb020'; x.lineWidth = 2.5; for (let i = 0; i < 16; i++) { let a = Math.random() * 256, b = Math.random() * 128; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 6; k++) x.lineTo(a += R(22), b += R(18)); x.stroke(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; const m = this.m = new T.MeshStandardMaterial({ color: 0x7a3315, map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.5, roughness: 0.5, transparent: true });
    const g = this.geo = new T.BufferGeometry(), uv = new Float32Array(S * (Q + 1) * 2), ix = []; for (let i = 0; i < S; i++) for (let j = 0; j <= Q; j++) { uv.set([i / 5, j / Q], (i * (Q + 1) + j) * 2); if (i < S - 1 && j < Q) { const a = i * (Q + 1) + j; ix.push(a, a + Q + 1, a + 1, a + 1, a + Q + 1, a + Q + 2); } }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(S * (Q + 1) * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(S * (Q + 1) * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix); m.side = T.DoubleSide; const body = new T.Mesh(g, m); body.castShadow = true; body.frustumCulled = false; this.g.add(body);
    const dark = new T.MeshStandardMaterial({ color: 0x6b2a12, emissive: 0xff5a10, emissiveIntensity: 0.5, roughness: 0.6, transparent: true, flatShading: true }); this.dark = dark; this.sp = new T.InstancedMesh(new T.ConeGeometry(0.1, 0.48, 5), dark, S); this.sp.frustumCulled = false; this.g.add(this.sp);
    const h = this.head = new T.Group(); this.g.add(h); const A = (ge, mt, p, r = [0, 0, 0], s = [1, 1, 1]) => { const o = new T.Mesh(ge, mt); o.position.set(...p); o.rotation.set(...r); o.scale.set(...s); o.castShadow = true; h.add(o); return o; }, co = new T.ConeGeometry(1, 1, 7), sp = new T.SphereGeometry(1, 14, 10);
    A(sp, m, [0, 0, 0], [0, 0, 0], [0.62, 0.45, 0.5]); A(co, m, [0.75, 0.1, 0], [0, 0, -1.67], [0.27, 1.25, 0.38]); this.jaw = A(co, m, [0.6, -0.27, 0], [0, 0, -1.95], [0.16, 1.05, 0.3]); const eye = new T.MeshBasicMaterial({ color: 0xfff3a0, toneMapped: false });
    for (const s of [-1, 1]) { A(sp, eye, [0.34, 0.24, s * 0.32], [0, 0, 0], [0.1, 0.06, 0.07]); A(co, dark, [-0.55, 0.52, s * 0.3], [s * 0.35, 0, 1.0], [0.09, 1.25, 0.09]); A(co, dark, [-0.5, 0.1, s * 0.55], [s * 1.1, 0, 0.9], [0.09, 0.8, 0.09]); A(co, dark, [-0.35, -0.3, s * 0.4], [s * 1.7, 0, 1.0], [0.08, 0.6, 0.08]); A(co, dark, [0.05, 0.42, s * 0.3], [s * 0.2, 0, 0.6], [0.1, 0.45, 0.1]); for (let i = 0; i < 3; i++) A(co, eye, [0.6 + i * 0.22, -0.06, s * (0.24 - i * 0.05)], [Math.PI, 0, 0], [0.035, 0.16, 0.035]); }
    this.o = new T.Object3D(); this.v = new T.Vector3(); this.pos = new T.Vector3(); this.vel = new T.Vector3();
  }
  update(b, on, dt, time, fx) {
    if (on && !this.on) { this.path = []; this.g.visible = true; this.life = 2.1; this.vel.set(b.vx, b.vy, b.vz); const d = this.vel.clone().normalize(); for (let i = 0; i < 90; i++) this.path.push(new T.Vector3(b.x - d.x * (1 + i * 0.02), Math.max(-2.5, b.y - i * 0.16), b.z - d.z)); }
    this.on = on; if (!this.g.visible) return;
    if (on) { const d = this.v.set(b.vx, b.vy, b.vz); this.vel.copy(d); d.normalize(); this.pos.set(b.x - d.x * 1.5, Math.max(0.75, b.y + 0.15), b.z - d.z * 1.5); this.life = 2.1; }
    else { this.life -= dt; const s = this.vel.length() || 1, a = (2.1 - this.life); this.vel.x += (-this.vel.x * 1.6 + Math.cos(a * 5) * 9 * -Math.sign(b.x)) * dt * 2; this.vel.y += (11 - this.vel.y) * dt * 4; this.vel.z += (Math.sin(a * 5) * 12 - this.vel.z) * dt * 2; if (s > 17) this.vel.multiplyScalar(17 / s); this.pos.addScaledVector(this.vel, dt); if (Math.random() < 0.8) fx.add(this.pos.x, this.pos.y, this.pos.z, R(2), R(2), R(2), 0.6, 0.6, 1, 0.4, 0.05); if (this.life <= 0) { this.g.visible = false; return; } }
    const last = this.path[0]; if (last) { const d = this.pos.distanceTo(last), n = Math.min(80, Math.floor(d / 0.16)); for (let i = 1; i <= n; i++) this.path.unshift(last.clone().lerp(this.pos, i / n)); } if (this.path.length > 240) this.path.length = 240;
    const op = Math.min(1, this.life / 0.7); this.m.opacity = this.dark.opacity = op; const S = this.S, Q = this.Q, P = this.geo.attributes.position.array, NN = this.geo.attributes.normal.array, pt = i => { const k = Math.min(this.path.length - 1, i * 2), p = this.path[k], w = Math.min(1, i / 9) * 0.55; return [p.x, p.y + Math.sin(i * 0.3 - time * 9) * w * 0.7, p.z + Math.cos(i * 0.24 - time * 7) * w]; };
    let a = pt(0); for (let i = 0; i < S; i++) {
      const c = pt(i + 1); let dx = a[0] - c[0], dy = a[1] - c[1], dz = a[2] - c[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; let sx = -dz, sz = dx, sl = Math.hypot(sx, sz); if (sl < 0.05) { sx = 1; sz = 0; sl = 1; } sx /= sl; sz /= sl; const ux = -sz * dy, uy = sz * dx - sx * dz, uz = sx * dy, r = 0.44 * Math.sin(Math.min(1, (i + 5) / 14) * 1.57) * (1 - (i / S) ** 1.7) + 0.02;
      const sg = uy < 0 ? -1 : 1; for (let j = 0; j <= Q; j++) { const t = j / Q * 6.2832, cx = Math.cos(t), sy = Math.sin(t) * sg, q = (i * (Q + 1) + j) * 3, nx = sx * cx + ux * sy, ny = uy * sy, nz = sz * cx + uz * sy; P[q] = a[0] + nx * r; P[q + 1] = a[1] + ny * r; P[q + 2] = a[2] + nz * r; NN[q] = nx; NN[q + 1] = ny; NN[q + 2] = nz; }
      this.o.position.set(a[0] + ux * sg * r, a[1] + uy * sg * r, a[2] + uz * sg * r); this.o.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP, this.v.set(ux * sg - dx * 0.5, uy * sg - dy * 0.5, uz * sg - dz * 0.5).normalize()); this.o.scale.setScalar(i % 2 ? 0.001 : Math.max(0.01, r * 2.1)); this.o.updateMatrix(); this.sp.setMatrixAt(i, this.o.matrix); a = c;
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true; this.sp.instanceMatrix.needsUpdate = true;
    this.head.position.copy(this.pos); const d = this.v.copy(this.vel).normalize(); this.head.rotation.set(0, Math.atan2(-d.z, d.x), Math.asin(Math.max(-1, Math.min(1, d.y))), 'YXZ'); this.jaw.rotation.z = -1.95 - Math.abs(Math.sin(time * 9)) * 0.22;
  }
}
