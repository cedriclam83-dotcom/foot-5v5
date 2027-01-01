// Effets légers : particules, confettis, ondes, traînée du ballon, fusées. Dragon, bêtes, roche, foudre et vent sont dans pouvoirs.js.
import * as T from 'three';
const R = (a = 1) => (Math.random() * 2 - 1) * a, N = 2400;
export class Fx {
  constructor(scene) {
    this.scene = scene; this.n = 0; this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 4); this.siz = new Float32Array(N); this.p = Array.from({ length: N }, () => ({ l: 0 }));
    const g = this.pg = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('c', new T.BufferAttribute(this.col, 4)); g.setAttribute('s', new T.BufferAttribute(this.siz, 1));
    this.pm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 600 } }, vertexShader: 'attribute vec4 c;attribute float s;varying vec4 v;uniform float k;void main(){v=c;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(160.,s*k/-m.z);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec4 v;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),1.6);gl_FragColor=vec4(v.rgb,v.a*a);}' });
    const pts = new T.Points(g, this.pm); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
    // Confettis
    this.cf = Array.from({ length: 640 }, () => ({ l: 0 })); this.cm = new T.InstancedMesh(new T.PlaneGeometry(0.13, 0.08), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), 640); this.cm.frustumCulled = false; this.cm.count = 0; scene.add(this.cm); this.o = new T.Object3D(); this.c = new T.Color();
    this.rings = []; this.rg = new T.RingGeometry(0.93, 1, 64); this.rg.rotateX(-Math.PI / 2);
    // Traînée du ballon
    this.tn = 26; this.tp = []; const tg = this.tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(new Float32Array(this.tn * 6), 3)); tg.setAttribute('a', new T.BufferAttribute(new Float32Array(this.tn * 2), 1)); const ix = []; for (let i = 0; i < this.tn - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ix);
    this.tm = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(0xbfe4ff) } }, vertexShader: 'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying float v;void main(){gl_FragColor=vec4(c,v);}' }); const tr = new T.Mesh(tg, this.tm); tr.frustumCulled = false; scene.add(tr);
    this.fusees = [];
  }
  add(x, y, z, vx, vy, vz, l, s, r, g, b, o = {}) { const p = this.p[this.n = (this.n + 1) % N]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.l = p.L = l; p.s = s; p.r = r; p.g = g; p.b = b; p.gr = o.gr || 0; p.dr = o.dr || 0; p.grow = o.grow || 0; }
  burst(x, y, z, n, sp, [r, g, b], o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, e = Math.random() * (o.up ?? 1), v = sp * (0.3 + Math.random() * 0.7); this.add(x, y, z, Math.cos(a) * v * (1 - e * 0.5), e * v, Math.sin(a) * v * (1 - e * 0.5), (o.l || 0.6) * (0.5 + Math.random() * 0.5), o.s || 0.25, r, g, b, { gr: o.gr ?? 6, dr: o.dr || 1 }); } }
  ring(x, z, r, col, t = 0.7, y = 0.06) { const m = new T.Mesh(this.rg, new T.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false })); m.position.set(x, y, z); this.scene.add(m); this.rings.push({ m, r, t, T: t }); }
  teintes(t) { return t ? [0xd22c33, 0xffffff, 0xffd23a, 0xff8a8a] : [0x2f6df0, 0xffffff, 0xffd23a, 0x6fc4ff]; }
  confetti(x, y, z, team) { const C = this.teintes(team); let k = 0; for (const c of this.cf) { if (c.l > 0 || k++ > 190) continue; const a = Math.random() * 6.28, v = 2 + Math.random() * 6; Object.assign(c, { l: 4 + Math.random() * 2, x, y: y + 0.5, z: z + R(1.5), vx: Math.cos(a) * v, vy: 5 + Math.random() * 7, vz: Math.sin(a) * v, a: R(6), b: R(6), w: R(9), c: C[Math.random() * 4 | 0] }); } }
  // But : étoile de douze branches, or et couleur de l'équipe, puis deux canons à confettis et quatre fusées au-dessus de la tribune.
  etoile(x, y, z, t) { const C = t ? [1, 0.16, 0.12] : [0.15, 0.42, 1]; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, c = i % 2 ? C : [1, 0.72, 0.16]; for (let k = 0; k < 9; k++) { const v = 3 + k * 1.15; this.add(x, y, z, Math.cos(a) * v, Math.sin(a) * v, 0, 0.55 + k * 0.03, 0.42 - k * 0.025, ...c, { dr: 2.2 }); } } this.burst(x, y, z, 40, 6, [1, 0.8, 0.35], { s: 0.3 }); }
  canon(x, z, t) { const C = this.teintes(t); let k = 0; for (const c of this.cf) { if (c.l > 0) continue; if (k++ >= 150) break; const v = 7 + Math.random() * 8; Object.assign(c, { l: 4 + Math.random() * 2.5, x, y: 0.6, z, vx: -Math.sign(x) * v * (0.25 + Math.random() * 0.55), vy: v * 0.95, vz: -Math.sign(z) * v * Math.random() * 0.6, a: R(6), b: R(6), w: R(9), c: C[Math.random() * 4 | 0] }); } }
  pluie(t, n) { const C = this.teintes(t); let k = 0; for (const c of this.cf) { if (c.l > 0) continue; if (k++ >= n) break; Object.assign(c, { l: 6 + Math.random() * 3, x: R(16), y: 9 + Math.random() * 4, z: R(9), vx: R(1), vy: -1, vz: R(1), a: R(6), b: R(6), w: R(9), c: C[Math.random() * 4 | 0] }); } }
  fusee(x, z, t, d = 0) { this.fusees.push({ x, y: 14, z, t: -d, h: 0.75 + Math.random() * 0.3, c: [[0.2, 0.5, 1], [1, 0.2, 0.16]][t] || [1, 0.8, 0.3] }); }
  // Accompagne le ballon selon le tir en cours
  ball(b, type, dt, time, cam) {
    const v = Math.hypot(b.vx, b.vy, b.vz), C = { 3: 0xbfe4ff, 4: 0xff7a1f, 5: 0xfff06a, 6: 0x58f0a0, 7: 0xb07cff }[type];
    if (C !== undefined && v > 9) { this.tp.unshift([b.x, b.y, b.z]); this.tm.uniforms.c.value.set(C); } else this.tp.pop(); if (this.tp.length > this.tn) this.tp.length = this.tn;
    const P = this.tg.attributes.position.array, A = this.tg.attributes.a.array, w0 = type >= 4 ? 0.13 : 0.075, n = this.tp.length; for (let i = 0; i < this.tn; i++) { const q = this.tp[Math.min(i, n - 1)] || [0, -5, 0], a = this.tp[Math.max(0, Math.min(i, n - 1) - 1)] || q, e = this.tp[Math.min(i + 1, n - 1)] || q, u = 1 - i / this.tn, w = w0 * u; let X = (a[1] - e[1]) * (cam.z - q[2]) - (a[2] - e[2]) * (cam.y - q[1]), Y = (a[2] - e[2]) * (cam.x - q[0]) - (a[0] - e[0]) * (cam.z - q[2]), Z = (a[0] - e[0]) * (cam.y - q[1]) - (a[1] - e[1]) * (cam.x - q[0]); const l = Math.hypot(X, Y, Z) || 1; X *= w / l; Y *= w / l; Z *= w / l; P.set([q[0] - X, q[1] - Y, q[2] - Z, q[0] + X, q[1] + Y, q[2] + Z], i * 6); A[i * 2] = A[i * 2 + 1] = i < n ? (type >= 4 ? 0.55 : 0.32) * u * u : 0; } this.tg.attributes.position.needsUpdate = this.tg.attributes.a.needsUpdate = true;
    if (!(type >= 4 && v > 9)) return; const nb = Math.ceil(dt * 90);
    for (let i = 0; i < nb; i++) {
      const u = Math.random(), x = b.x - b.vx * dt * u, y = b.y - b.vy * dt * u, z = b.z - b.vz * dt * u;
      if (type === 4) this.add(x + R(0.3), y + R(0.3), z + R(0.3), R(1.5), 1 + Math.random() * 2, R(1.5), 0.5, 0.3, 1, 0.3 + Math.random() * 0.3, 0.05);
      else if (type === 5) this.add(x, y, z, R(4), R(4), R(4), 0.35, 0.13, 1, 0.9, 0.3, { dr: 3 });
      else if (type === 6) this.add(x, y, z, R(2), R(1), R(2), 0.5, 0.2, 0.2, 0.8, 0.4, { gr: 6 });
      else { const a = time * 26 + u * 2, r = 0.55; this.add(x, y + Math.cos(a) * r, z + Math.sin(a) * r, 0, 0, 0, 0.75, 0.2, 0.55, 0.3, 1); this.add(x + R(0.2), y + R(0.2), z, R(0.5), R(0.5), R(0.5), 0.9, 0.11, 0.9, 0.7, 1); }
    }
  }
  castFx(p, dt) { // préparation du pouvoir
    const C = { 1: [1, 0.4, 0.08], 2: [0.25, 1, 0.5], 3: [1, 0.95, 0.3], 4: [0.65, 0.35, 1] }[p.ch]; for (let i = 0; i < Math.ceil(dt * 34); i++) { const a = Math.random() * 6.28, r = 0.6 + Math.random() * 1.1; this.add(p.x + Math.cos(a) * r, 0.1, p.z + Math.sin(a) * r, -Math.sin(a) * 3, 2 + Math.random() * 3, Math.cos(a) * 3, 0.7, 0.13, ...C); }
    if (Math.random() < dt * 5) this.ring(p.x, p.z, 2.6, new T.Color(...C), 0.5);
  }
  update(dt, h) {
    this.pm.uniforms.k.value = h; for (let i = 0; i < N; i++) { const p = this.p[i]; if (p.l <= 0) { this.siz[i] = 0; continue; } p.l -= dt; p.vy -= p.gr * dt; const d = 1 - Math.min(1, p.dr * dt); p.vx *= d; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.03) { p.y = 0.03; p.vy *= -0.3; } const u = Math.max(0, p.l / p.L); this.pos.set([p.x, p.y, p.z], i * 3); this.col.set([p.r, p.g, p.b, u], i * 4); this.siz[i] = p.s * (0.5 + u * 0.5); }
    for (const a of ['position', 'c', 's']) this.pg.attributes[a].needsUpdate = true;
    let k = 0; for (const c of this.cf) { if (c.l <= 0) continue; c.l -= dt; c.vy += (-1.7 - c.vy) * dt * 1.8; c.vx *= 1 - dt * 1.2; c.vz *= 1 - dt * 1.2; c.x += c.vx * dt; c.y = Math.max(0.03, c.y + c.vy * dt); c.z += c.vz * dt; if (c.y > 0.04) { c.a += c.w * dt; c.b += c.w * 0.7 * dt; } this.o.position.set(c.x, c.y, c.z); this.o.rotation.set(c.a, c.b, 0); this.o.scale.setScalar(Math.min(1, c.l)); this.o.updateMatrix(); this.cm.setMatrixAt(k, this.o.matrix); this.cm.setColorAt(k++, this.c.set(c.c)); }
    this.cm.count = k; if (k) { this.cm.instanceMatrix.needsUpdate = true; this.cm.instanceColor.needsUpdate = true; }
    this.rings = this.rings.filter(r => { r.t -= dt; const u = 1 - r.t / r.T; r.m.scale.setScalar(0.2 + r.r * (1 - (1 - u) ** 2)); r.m.material.opacity = Math.max(0, 1 - u) ** 1.5 * 0.6; if (r.t > 0) return true; this.scene.remove(r.m); r.m.material.dispose(); });
    this.fusees = this.fusees.filter(q => { q.t += dt; if (q.t < 0) return true; if (q.t < q.h) { q.y += 15 * dt; this.add(q.x + R(0.1), q.y, q.z, 0, -2, 0, 0.45, 0.28, 1, 0.75, 0.4); return true; } for (let i = 0; i < 70; i++) { const a = Math.random() * 6.283, e = Math.acos(R()), v = 6 + Math.random() * 3; this.add(q.x, q.y, q.z, Math.cos(a) * Math.sin(e) * v, Math.cos(e) * v, Math.sin(a) * Math.sin(e) * v, 1 + Math.random() * 0.6, 0.42, ...(i % 4 ? q.c : [1, 0.85, 0.45]), { gr: 3, dr: 1.5 }); } this.eclats?.(q); return false; });
  }
}
