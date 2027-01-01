// Le stade : pelouse, grillage, panneaux, tribunes et public.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { L, W, GW, GH, GD } from './sim.js';
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (c, rep) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
// Colle ensemble les pièces fixes de même matière : beaucoup moins d'appels pour la carte graphique.
function fuse(scene) {
  scene.updateMatrixWorld(true); const by = new Map(); scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.userData.seul) { const k = o.material.uuid + o.castShadow + o.receiveShadow; by.set(k, [...(by.get(k) || []), o]); } });
  for (const l of by.values()) if (l.length > 1) { const m = new T.Mesh(mergeGeometries(l.map(o => o.geometry.clone().applyMatrix4(o.matrixWorld))), l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = l[0].receiveShadow; for (const o of l) { o.removeFromParent(); o.geometry.dispose(); } scene.add(m); }
  scene.traverse(o => { if (o !== scene && !o.isLight) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
}
const uvs = (g, x, y = 1) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * x, a.getY(i) * y); return g; };
export function buildStadium(scene) {
  const up = { t: { value: 0 }, ex: { value: 0.15 } };
  // Pelouse
  const PX = 48, M = 1.5, c = cv((L + M) * 2 * PX, (W + M) * 2 * PX, (g, w, h) => {
    for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#2f8429' : '#3c9832'; g.fillRect(M * PX + (i - 0) * (w - 2 * M * PX) / 14 - (i === 0 ? M * PX : 0), 0, w / 14 + M * PX, h); }
    const d = g.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) { const n = (Math.random() - 0.5) * 34 + Math.sin(i * 0.00013) * 4; a[i] += n * 0.8; a[i + 1] += n; a[i + 2] += n * 0.5; } g.putImageData(d, 0, 0);
    g.strokeStyle = 'rgba(255,255,255,.93)'; g.lineWidth = 0.11 * PX; const X = x => (x + L + M) * PX, Z = z => (z + W + M) * PX;
    g.strokeRect(X(-L + 0.1), Z(-W + 0.1), (L - 0.1) * 2 * PX, (W - 0.1) * 2 * PX); g.beginPath(); g.moveTo(X(0), Z(-W)); g.lineTo(X(0), Z(W)); g.stroke(); g.beginPath(); g.arc(X(0), Z(0), 3.2 * PX, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(0), Z(0), 0.16 * PX, 0, 7); g.fill();
    for (const s of [-1, 1]) { g.beginPath(); g.arc(X(s * L), Z(0), 6.6 * PX, 0, 7); g.save(); g.beginPath(); g.rect(X(-L), Z(-W), 2 * L * PX, 2 * W * PX); g.clip(); g.beginPath(); g.arc(X(s * L), Z(0), 6.6 * PX, 0, 7); g.stroke(); g.restore(); g.beginPath(); g.arc(X(s * (L - 7.5)), Z(0), 0.14 * PX, 0, 7); g.fill(); }
  });
  // Brins d'herbe : petit motif répété par-dessus la pelouse, net même de près.
  const blades = tex(cv(512, 512, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512); g.lineWidth = 1.6; for (let i = 0; i < 9000; i++) { const x = Math.random() * 512, y = Math.random() * 512, l = 5 + Math.random() * 11, k = (Math.random() - 0.5) * 7, v = 70 + Math.random() * 130 | 0; g.strokeStyle = `rgb(${v},${v},${v * 0.85 | 0})`; for (const ox of [0, x < 12 ? 512 : x > 500 ? -512 : 0]) for (const oy of [0, y < 18 ? 512 : 0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + k, y + oy - l); g.stroke(); } } }), true); blades.colorSpace = T.NoColorSpace;
  const gm = new T.MeshStandardMaterial({ map: tex(c), roughness: 0.92, envMapIntensity: 0.35 }); gm.onBeforeCompile = s => { s.uniforms.uB = { value: blades }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uB;').replace('#include <map_fragment>', '#include <map_fragment>\nvec2 bu=vMapUv*vec2(45.,29.);float bl=texture2D(uB,bu/1.7).r*.65+texture2D(uB,bu.yx/2.9+.37).r*.35;diffuseColor.rgb*=.3+1.16*bl;'); };
  const grass = new T.Mesh(new T.PlaneGeometry((L + M) * 2, (W + M) * 2), gm); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
  const floor = new T.Mesh(new T.PlaneGeometry(160, 130), new T.MeshStandardMaterial({ color: 0x3c4250, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.03; floor.receiveShadow = true; scene.add(floor);
  // Muret et panneaux
  const board = tex(cv(1024, 128, (g, w, h) => { g.fillStyle = '#aab0b8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1747b5'; g.fillRect(0, 16, w, 74); g.fillStyle = '#f08a24'; g.fillRect(0, 90, w, 9); g.fillStyle = '#fff'; g.font = '800 italic 58px "Barlow Condensed", sans-serif'; g.textBaseline = 'middle'; for (let i = 0; i < 4; i++) g.fillText('CITY 5', 60 + i * 256, 56); g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 4; i++) g.fillRect(i * 256, 0, 4, h); }), true);
  const led = tex(cv(2048, 160, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#0b3fd0'); q.addColorStop(0.45, '#22a7f2'); q.addColorStop(0.55, '#22a7f2'); q.addColorStop(1, '#0b3fd0'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 italic 120px "Barlow Condensed", sans-serif'; g.textBaseline = 'middle'; for (let i = 0; i < 2; i++) { const tw = g.measureText('5 CONTRE 5').width; g.fillText('5 CONTRE 5', 60 + i * 1024, 86); for (let k = 0; k < 3; k++) { const x = 60 + tw + 70 + i * 1024 + k * 62; g.beginPath(); g.moveTo(x, 44); g.lineTo(x + 50, 80); g.lineTo(x, 116); g.fill(); } } }), true);
  const ledM = new T.MeshBasicMaterial({ map: led, toneMapped: false, color: 0xcfd6e6 }); up.led = led;
  const link = tex(cv(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#c9d2dc'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); }), true);
  const steel = new T.MeshStandardMaterial({ color: 0x8a95a5, metalness: 0.5, roughness: 0.45 });
  const boardM = new T.MeshStandardMaterial({ map: board, roughness: 0.6 }), linkM = new T.MeshBasicMaterial({ map: link, transparent: true, opacity: 0.55, depthWrite: false }), postG = new T.CylinderGeometry(0.05, 0.05, 4, 6);
  const wall = (len, x, z, ry, near) => {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const m = new T.Mesh(new T.BoxGeometry(len, 1.05, 0.14), steel); m.position.y = 0.52; g.add(m); const bd = new T.Mesh(uvs(new T.PlaneGeometry(len, 1.05), len / 9), boardM); bd.position.set(0, 0.52, 0.073); bd.receiveShadow = true; g.add(bd);
    if (near) return;
    const n = new T.Mesh(uvs(new T.PlaneGeometry(len, 2.9), len / 0.5, 2.9 / 0.5), linkM); n.position.y = 2.5; g.add(n);
    const k = Math.round(len / 4); for (let i = 0; i <= k; i++) { const p = new T.Mesh(postG, steel); p.position.set(-len / 2 + i * len / k, 2, -0.03); g.add(p); }
    const rail = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, len, 8), steel); rail.rotation.z = Math.PI / 2; rail.position.y = 3.97; g.add(rail);
    const lg = new T.PlaneGeometry(len + 4, 1.15), uv = lg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len / 15); const s = new T.Mesh(lg, ledM); s.position.set(0, 1.75, -1.5); g.add(s);
  };
  const o = 0.12; wall(2 * L + 0.3, 0, -W - o, 0); wall(2 * L + 0.3, 0, W + o, Math.PI, true);
  const seg = W - GW; for (const s of [-1, 1]) { for (const q of [-1, 1]) wall(seg, s * (L + o), q * (GW + seg / 2), -s * Math.PI / 2); }
  // Buts
  const white = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }), net = tex(cv(64, 64, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(0, 0, 64, 64); }), true);
  up.nets = []; const netM = new T.MeshBasicMaterial({ map: net, transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false });
  for (const s of [-1, 1]) {
    const g = new T.Group(); g.position.x = s * L; scene.add(g); const P = (len, x, y, z, rx, rz, r = 0.06) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, len, 10), white); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; g.add(m); };
    for (const q of [-1, 1]) { P(GH, 0, GH / 2, q * GW, 0, 0); P(GH, s * GD, GH / 2, q * GW, 0, 0, 0.035); P(GD, s * GD / 2, GH, q * GW, 0, Math.PI / 2, 0.035); } P(GW * 2 + 0.12, 0, GH, 0, Math.PI / 2, 0); P(GW * 2, s * GD, GH, 0, Math.PI / 2, 0, 0.035);
    const np = (w, h, a, b) => new T.Mesh(uvs(new T.PlaneGeometry(w, h, a, b), w / 0.17, h / 0.17), netM);
    const back = np(GW * 2, GH, 16, 8); back.userData.seul = true; back.position.set(s * GD, GH / 2, 0); back.rotation.y = Math.PI / 2; g.add(back); up.nets.push({ m: back, s, k: 0, y: 0, z: 0 });
    const top = np(GD, GW * 2); top.position.set(s * GD / 2, GH, 0); top.rotation.x = Math.PI / 2; g.add(top);
    for (const q of [-1, 1]) { const m = np(GD, GH); m.position.set(s * GD / 2, GH / 2, q * GW); g.add(m); }
    const wallB = new T.Mesh(new T.BoxGeometry(0.1, 1.05, GW * 2), steel); wallB.position.set(s * (GD + 0.25), 0.52, 0); g.add(wallB);
  }
  // Tribunes : fond et deux côtés (le côté caméra reste ouvert)
  const conc = new T.MeshStandardMaterial({ color: 0x59606f, roughness: 1 }), rows = 13, seats = [], backM = new T.MeshStandardMaterial({ color: 0x1a2233, roughness: 1 });
  const stand = (len, x, z, ry) => {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.updateMatrixWorld(); scene.add(g);
    const bx = []; for (let r = 0; r < rows; r++) { const h = 1.5 + r * 0.62, m = new T.BoxGeometry(len, h, 0.95); m.translate(0, h / 2, -r * 0.95); bx.push(m); const n = Math.floor(len / 0.66); for (let i = 0; i < n; i++) if (i % 15 !== 0) seats.push(new T.Vector3(-len / 2 + 0.5 + i * 0.66, h, -r * 0.95).applyMatrix4(g.matrixWorld), ry); }
    g.add(new T.Mesh(mergeGeometries(bx), conc));
    const b = new T.Mesh(new T.PlaneGeometry(len, 1.3), ledM); b.position.set(0, 1.5 + rows * 0.62 + 1.2, -rows * 0.95); g.add(b); const back = new T.Mesh(new T.BoxGeometry(len, 13, 0.4), backM); back.position.set(0, 5.5, -rows * 0.95 - 0.4); g.add(back);
  };
  stand(2 * L + 8, 0, -W - 3.4, 0); stand(2 * W + 10, -L - 4.6, 2, Math.PI / 2); stand(2 * W + 10, L + 4.6, 2, -Math.PI / 2);
  // Public : un spectateur léger en une pièce, une série par tribune (celles hors champ ne sont pas dessinées).
  const seatG = new T.BoxGeometry(0.46, 0.5, 0.1); seatG.translate(0, 0.28, -0.24); const seatM = new T.MeshLambertMaterial({ color: 0x1c3fb0 }), d = new T.Object3D(), q = new T.Color(), pick = l => q.set(l[Math.random() * l.length | 0]);
  const mark = (g, v) => { g.deleteAttribute('uv'); g.setAttribute('cl', new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; };
  const fan = mergeGeometries([mark(new T.LatheGeometry([[0.13, 0.12], [0.18, 0.34], [0.16, 0.62], [0.03, 0.76]].map(p => new T.Vector2(...p)), 6), 1), mark(new T.SphereGeometry(0.115, 6, 4).translate(0, 0.86, 0), 0), mark(new T.BoxGeometry(0.52, 0.09, 0.09).translate(0, 0.62, 0.05), 1)]);
  const fanM = new T.MeshLambertMaterial(); fanM.onBeforeCompile = s => { s.uniforms.uT = up.t; s.uniforms.uE = up.ex; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uE;attribute float cl;attribute vec3 sk;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb=mix(sk,vColor.rgb,cl);').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*437.5);transformed.y+=abs(sin(uT*(5.+ph*3.)+ph*6.3))*uE*(.35+ph*.65);transformed.x+=sin(uT*1.3+ph*40.)*.03;'); };
  const SH = [0x1f55c9, 0x1f55c9, 0xd22c33, 0xd22c33, 0xf2f2f2, 0xf0c02c, 0x1b2030, 0x57b6f2], SK = [0xe0ab86, 0xc98d65, 0x7a4a30, 0x4a2c1d, 0xf0c5a0];
  for (const ry of new Set(seats.filter((_, i) => i % 2))) {
    const S = []; for (let i = 0; i < seats.length; i += 2) if (seats[i + 1] === ry) S.push(seats[i]); const sm = new T.InstancedMesh(seatG, seatM, S.length), who = []; d.scale.setScalar(1);
    S.forEach((p, i) => { d.position.copy(p); d.rotation.set(0, ry, 0); d.updateMatrix(); sm.setMatrixAt(i, d.matrix); if (Math.random() < 0.82) who.push(p); });
    const g = fan.clone(), sk = new Float32Array(who.length * 3), fm = new T.InstancedMesh(g, fanM, who.length); who.forEach((p, k) => { d.position.copy(p); d.position.y += 0.05; d.rotation.set(0, ry + (Math.random() - 0.5) * 0.5, 0); d.scale.setScalar(0.92 + Math.random() * 0.2); d.updateMatrix(); fm.setMatrixAt(k, d.matrix); fm.setColorAt(k, pick(SH)); pick(SK).toArray(sk, k * 3); }); g.setAttribute('sk', new T.InstancedBufferAttribute(sk, 3)); scene.add(sm, fm);
  }
  // Pylônes d'éclairage
  const gl = tex(cv(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(225,238,255,.6)'); r.addColorStop(1, 'rgba(160,200,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); })); up.glow = gl;
  for (const [x, z] of [[-30, -28], [-10, -30], [10, -30], [30, -28]]) { const p = new T.Mesh(new T.CylinderGeometry(0.2, 0.3, 20, 8), steel); p.position.set(x, 10, z); scene.add(p); for (let i = 0; i < 3; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: gl, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); s.position.set(x + (i - 1) * 1.7, 20, z + 0.5); s.scale.setScalar(5); scene.add(s); } }
  fuse(scene); return up;
}
export function ballTexture() {
  const f = (1 + 5 ** 0.5) / 2, V = []; for (const a of [-1, 1]) for (const b of [-f, f]) V.push([0, a, b], [a, b, 0], [b, 0, a]); const n = Math.hypot(1, f);
  return tex(cv(512, 256, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = y / h * Math.PI, p = x / w * 2 * Math.PI, X = Math.sin(t) * Math.cos(p), Y = Math.cos(t), Z = Math.sin(t) * Math.sin(p); let a = -1, b = -1; for (const v of V) { const k = (X * v[0] + Y * v[1] + Z * v[2]) / n; if (k > a) { b = a; a = k; } else if (k > b) b = k; } const q = a > 0.94 ? 22 : a - b < 0.012 ? 120 : 246, i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = q; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }));
}
