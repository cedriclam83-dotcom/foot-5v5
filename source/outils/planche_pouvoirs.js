// Planche de contrôle des pouvoirs : chaque bête seule, puis chaque pouvoir pendant la scène et pendant le tir.
import * as T from 'three'; import { charge, Pouvoirs } from '../src/pouvoirs.js'; import { CHARS } from '../src/sim.js'; import { charge as chJ, Joueur, ballonScene } from '../src/joueur.js';
const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(1600, 1000); r.toneMapping = T.ACESFilmicToneMapping; document.body.replaceChildren(r.domElement); document.body.style.margin = 0;
window.__vue = async spec => {
  const [quoi, a, b, az = '.6'] = spec.split(':'), ch = +a, s = new T.Scene(); s.background = new T.Color(0x0a1224); await charge(); await chJ(2, [[ch, 0]]);
  s.add(new T.HemisphereLight(0xdfe9ff, 0x304030, .8)); const l = new T.DirectionalLight(0xffffff, 2.6); l.position.set(3, 6, 5); s.add(l); const H = new T.Mesh(new T.PlaneGeometry(80, 60), new T.MeshStandardMaterial({ color: 0x1f4a1a })); H.rotation.x = -Math.PI / 2; s.add(H);
  const P = new Pouvoirs(s), ba = { p: new T.Vector3(0, .2, 0), v: new T.Vector3() }, p = { i: ch, s: ch, ch, t: 0, x: 0, z: 0, vx: 0, vz: 0, face: 0, st: 10, stT: 0, pow: 1, aura: 0, dash: 0 }, J = new Joueur(ch, 0, 2), m = new T.Mesh(new T.SphereGeometry(.16, 20, 14), new T.MeshStandardMaterial()); s.add(J.g, m);
  const D = CHARS[ch].cast, dt = 1 / 60, K = quoi === 'scene' ? +b : 1; for (let t = 0; t < D * K; t += dt) { const k = t / D; J.pose(p, { ball: { owner: ch, x: 0, y: 0, z: 0, vx: 0, vz: 0 }, cast: 100 + 900 * k }, dt); ballonScene(ch, k, p, J.saut, ba.p); P.maj(dt, { p, ch, K: k }, ba, 0); }
  if (quoi === 'tir') { p.st = 0; ba.v.set(30, 1.5, 0); ba.p.set(0, .9, 0); for (let t = 0; t < +b; t += dt) { J.pose(p, { ball: { owner: -1, x: 99, y: 0, z: 0, vx: 0, vz: 0 } }, dt); ba.p.addScaledVector(ba.v, dt); ba.p.y = Math.max(.2, ba.p.y); P.maj(dt, null, ba, [0, 4, 6, 5, 7][ch]); } }
  m.position.copy(ba.p); const cam = new T.PerspectiveCamera(38, 1.6, .1, 200), c = quoi === 'tir' ? ba.p.x - 2.5 : 0, R = quoi === 'tir' ? 11 : 9.5, A = +az; cam.position.set(c + Math.cos(A) * R, 3.2, Math.sin(A) * R); cam.lookAt(c, 1.3, 0); r.render(s, cam); return 1;
}; window.__pret = 1;
