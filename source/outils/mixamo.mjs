// Mouvements Mixamo : extrait d'un .fbx les seules rotations des 22 os (30 images/s) et la place du bassin, au format des gestes.
// Usage : node outils/mixamo.mjs <fichier.fbx> <sortie.json>   Les .fbx d'origine ne vont jamais dans le dépôt.
globalThis.window = globalThis; globalThis.document = { createElementNS: () => ({ addEventListener() { }, removeEventListener() { }, set src(v) { } }), createElement: () => ({}) };
import { readFileSync, writeFileSync } from 'node:fs'; import * as T from 'three'; import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
const warn = console.warn; console.warn = (...a) => /skinning weights|ImageLoader|texture/i.test(a.join(' ')) || warn(...a);
const OS = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', ...['Left', 'Right'].flatMap(c => ['Shoulder', 'Arm', 'ForeArm', 'Hand'].map(x => c + x)), ...['Left', 'Right'].flatMap(c => ['UpLeg', 'Leg', 'Foot', 'ToeBase'].map(x => c + x))], H = 1.0399;
const [, , F, S] = process.argv, b = readFileSync(F), o = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''), A = o.animations.reduce((a, c) => c.duration > a.duration ? c : a), nu = n => n.replace(/^mixamorig\d*:?/, ''), B = {}, I = {};
o.traverse(x => { if (x.isBone) B[nu(x.name)] ??= x; if (x.isSkinnedMesh) x.skeleton.bones.forEach((k, i) => { I[nu(k.name)] ??= x.skeleton.boneInverses[i].clone().invert(); }); }); const p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(), Q0 = {}, P0 = {};
for (const n of OS) { if (!I[n]) { console.log('os sans repos', n); process.exit(1); } I[n].decompose(p, q, s); Q0[n] = q.clone().invert(); P0[n] = p.clone(); } const k = H / P0.Hips.y, C = v => [v.x * k, v.z * k, v.y * k].map(x => +x.toFixed(4)), bind = Object.fromEntries(OS.map(n => [n, C(P0[n])]));
const M = new T.AnimationMixer(o); M.clipAction(A).play(); const N = Math.round(A.duration * 30) + 1, G = { F: [], R: [] };
for (let i = 0; i < N; i++) { M.setTime(Math.min(A.duration - 1e-5, i / 30)); o.updateMatrixWorld(true); const f = []; for (const n of OS) { B[n].getWorldQuaternion(q); q.multiply(Q0[n]); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); f.push(-q.x, -q.z, -q.y, q.w); } G.F.push(f.map(x => +x.toFixed(5))); B.Hips.getWorldPosition(p); G.R.push(C(p)); }
writeFileSync(S, JSON.stringify({ os: OS, bind, ...G })); console.log(F.split('/').pop(), N, 'bassin', G.R[0], G.R[N - 1]);
