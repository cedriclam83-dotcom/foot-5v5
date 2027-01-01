// Planche de contrôle des joueurs : chaque geste en huit instants, de profil et de face, sur l'herbe.
import * as T from 'three'; import { charge, Joueur, NOMS } from '../src/joueur.js'; import { squelette } from '../src/ressources.js';
const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(1600, 1000); r.toneMapping = T.ACESFilmicToneMapping; document.body.replaceChildren(r.domElement); document.body.style.margin = 0;
window.__vue = async spec => {
  const [qui, eq, quoi, vue = 'profil'] = spec.split(':'), ch = NOMS.indexOf(qui), L = quoi.split(','), s = new T.Scene(); s.background = new T.Color(0x20303c); await charge(2, [[ch, +eq]]); const S = await squelette();
  s.add(new T.HemisphereLight(0xdfe9ff, 0x50604a, 1.6)); const l = new T.DirectionalLight(0xffffff, 3); l.position.set(3, 6, 5); s.add(l); const H = new T.Mesh(new T.PlaneGeometry(40, 60), new T.MeshStandardMaterial({ color: 0x2f6a2a })); H.rotation.x = -Math.PI / 2; s.add(H);
  const N = quoi === 'debout' ? 4 : 8, nl = L.length, cam = new T.OrthographicCamera(-N * .9, N * .9, N * .9 * 1000 / 1600, -N * .9 * 1000 / 1600, .1, 100);
  L.forEach((g, j) => { for (let i = 0; i < N; i++) { const q = new Joueur(ch, +eq, 2), X = (i - (N - 1) / 2) * 1.75, Z = (j - (nl - 1) / 2) * 3.4, face = quoi === 'debout' ? Math.PI / 2 + i * Math.PI / 2 : vue === 'face' ? Math.PI / 2 : 0, p = { i: ch, s: ch, ch, t: +eq, x: X, z: Z, vx: 0, vz: 0, face, st: 0, stT: 0, pow: 0, aura: 0, dash: 0 }, b = { owner: -1, x: 0, y: 0, z: 99, vx: 0, vy: 0, vz: 0 }; if (quoi !== 'debout') { const c = S.clip(g); q.joue(g, { de: c.t * i / (N - 1), v: 0, fi: 0, tient: true }); } q.pose(p, { ball: b }, .0001); s.add(q.g); } });
  cam.position.set(0, 9, 26); cam.lookAt(0, .7, 0); r.render(s, cam); return 1;
}; window.__pret = 1;
