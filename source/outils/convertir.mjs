// Convertit les ressources d'origine du jeu PC (dossier de référence FootUE) vers des formats légers pour le navigateur.
// Usage : node outils/convertir.mjs <dossier de référence> [geo] [images] [sons] [gestes]      (sans choix : tout)
//         node outils/convertir.mjs <dossier de référence> public       (après persos et gestes)
//         node outils/convertir.mjs <projet FootUE complet> persos      (les corps en tenue ne sont pas dans le ZIP de référence)
// Lecture seule sur la référence. Le manifeste assets/manifeste.json relie chaque fichier produit à sa source.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs'; import { gzipSync } from 'node:zlib'; import { createHash } from 'node:crypto'; import { join, dirname } from 'node:path';
const [REF, ...choix] = process.argv.slice(2), OUT = 'assets', veut = n => n === 'persos' || n === 'public' ? choix.includes(n) : !choix.length || choix.includes(n); if (!REF) { console.error('Dossier de référence manquant'); process.exit(1); }
const sha = b => createHash('sha256').update(b).digest('hex'), MF = OUT + '/manifeste.json', man = existsSync(MF) ? JSON.parse(readFileSync(MF, 'utf8')) : {};
const ecrit = (nom, buf, source, note) => { const f = join(OUT, nom); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, buf); man[nom] = { octets: buf.length, sha256: sha(buf), sources: [].concat(source).map(s => ({ chemin: s, sha256: sha(readFileSync(existsSync(join(REF, s)) ? join(REF, s) : s)) })), note }; console.log(nom.padEnd(30), (buf.length / 1024).toFixed(0).padStart(6) + ' Ko', note || ''); };

// ---------- Géométries ----------
// Repère : Unreal (X avant, Y droite, Z haut, centimètres, main gauche) -> Three.js (x = X, y = Z, z = Y, mètres, main droite).
// L'échange Y/Z change la main sans miroir : rien n'est retourné à l'écran, les textes restent lisibles.
const plans = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), s = a.BYTES_PER_ELEMENT, n = a.length, o = Buffer.alloc(b.length); for (let k = 0; k < s; k++) for (let i = 0; i < n; i++) o[k * n + i] = b[i * s + k]; return o; };
const delta = a => { const o = new a.constructor(a.length); let p = 0; for (let i = 0; i < a.length; i++) { o[i] = a[i] - p; p = a[i]; } return o; };
function geo(source, nom, origines) {
  const J = JSON.parse(readFileSync(origines ? source : join(REF, source), 'utf8')), parts = {}, corps = []; let off = 0, tris = 0; const met = b => { corps.push(b); off += b.length; };
  for (const [k, g] of Object.entries(J)) {
    const n = g.v.length / 3, ax = [0, 2, 1], P = ax.map(a => Float64Array.from({ length: n }, (_, i) => g.v[i * 3 + a] / 100)), N = ax.map(a => Float64Array.from({ length: n }, (_, i) => g.n[i * 3 + a])), U = [0, 1].map(a => Float64Array.from({ length: n }, (_, i) => g.uv[i * 2 + a])), T = Uint32Array.from(g.t);
    // Sens des triangles : on compare la face géométrique aux normales fournies, et on retourne si besoin.
    let ok = 0, ko = 0; for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i], T[i + 1], T[i + 2]], e = P.map(p => p[b] - p[a]), f = P.map(p => p[c] - p[a]), w = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], d = w.reduce((s, x, q) => s + x * (N[q][a] + N[q][b] + N[q][c]), 0); d > 0 ? ok++ : ko++; }
    const retourne = ko > ok; if (retourne) for (let i = 0; i < T.length; i += 3) { const q = T[i + 1]; T[i + 1] = T[i + 2]; T[i + 2] = q; }
    const q = A => A.map(p => { let lo = Infinity, hi = -Infinity; for (const x of p) { if (x < lo) lo = x; if (x > hi) hi = x; } return [lo, hi - lo || 1]; }), bp = q(P), bu = q(U), e = { n, t: T.length, min: bp.map(x => x[0]), ext: bp.map(x => x[1]), umin: bu.map(x => x[0]), uext: bu.map(x => x[1]), o: off, large: n > 65535 };
    P.forEach((p, a) => met(plans(delta(Uint16Array.from(p, x => Math.round((x - bp[a][0]) / bp[a][1] * 65535)))))); N.forEach(p => met(plans(delta(Int8Array.from(p, x => Math.round(Math.max(-1, Math.min(1, x)) * 127)))))); U.forEach((p, a) => met(plans(delta(Uint16Array.from(p, x => Math.round((x - bu[a][0]) / bu[a][1] * 65535))))));
    met(plans(delta(e.large ? T : Uint16Array.from(T)))); parts[k] = e; tris += T.length / 3;
    console.log('  ' + k.padEnd(9), n + ' sommets', T.length / 3 + ' triangles', retourne ? 'faces retournées' : 'sens conservé', `(${(Math.max(ok, ko) / (ok + ko) * 100).toFixed(1)} % d'accord avec les normales)`, 'taille m', e.ext.map(x => x.toFixed(2)).join(' x '));
  }
  const h = Buffer.from(JSON.stringify(parts)), t = Buffer.alloc(4); t.writeUInt32LE(h.length); ecrit(nom, gzipSync(Buffer.concat([t, h, ...corps]), { level: 9 }), origines || source, `${Object.keys(J).length} pièces, ${tris} triangles, cm vers m`);
}
if (veut('geo')) { geo('Import/dragon/dragon.json', 'modeles/dragon.geo'); geo('Import/betes/betes.json', 'modeles/betes.geo'); geo('Import/elem/elem.json', 'modeles/elements.geo'); geo('Import/stade/stade.json', 'modeles/stade.geo'); }

// ---------- Gestes ----------
// Rotations mondes par rapport à la pose de repos, 22 os, 30 images/s : Int16 par composante. Le miroir "_m" se recalcule à l'arrivée.
if (veut('gestes')) {
  const F = ['gestes', 'gestes2', 'gestes3'].map(f => `Content/Python/${f}.json`), J = F.map(f => JSON.parse(readFileSync(join(REF, f), 'utf8'))), G = Object.assign({}, ...J.map(j => j.g)), os = J[0].os, meta = {}, buf = [];
  const mir = os.map(n => os.indexOf(n.startsWith('Left') ? n.replace('Left', 'Right') : n.replace('Right', 'Left'))); let o = 0, pire = 0, nm = 0;
  for (const n of Object.keys(G).filter(n => !n.endsWith('_m'))) {
    const g = G[n], k = g.F.length, a = new Int16Array(k * (22 * 4 + 3)); g.F.forEach((f, i) => { f.forEach((x, j) => { a[i * 91 + j] = Math.round(x * 32767); }); g.R[i].forEach((x, j) => { a[i * 91 + 88 + j] = Math.round(x * 10000); }); });
    // Le miroir calculé doit redonner exactement le miroir fourni.
    const m = G[n + '_m']; if (m) { nm++; m.F.forEach((f, i) => { for (let b = 0; b < 22; b++) { const s = mir[b] * 4, q = [g.F[i][s], -g.F[i][s + 1], -g.F[i][s + 2], g.F[i][s + 3]], d = Math.abs(q.reduce((z, x, j) => z + x * f[b * 4 + j], 0)); pire = Math.max(pire, 1 - d); } }); }
    meta[n] = [k, o, m ? 1 : 0]; const t = new Int16Array(a.length); for (let c = 0; c < 91; c++) { let p = 0; for (let i = 0; i < k; i++) { t[c * k + i] = a[i * 91 + c] - p; p = a[i * 91 + c]; } } buf.push(plans(t)); o += a.length * 2;
  }
  console.log('  miroirs vérifiés', nm, 'écart max', pire.toFixed(5)); const h = Buffer.from(JSON.stringify({ os, bind: J[0].bind, g: meta })), t = Buffer.alloc(4); t.writeUInt32LE(h.length); ecrit('gestes.geo', gzipSync(Buffer.concat([t, h, ...buf]), { level: 9 }), F, `${Object.keys(meta).length} gestes, 30 images/s, miroirs recalculés`);
}

// ---------- Personnages en tenue ----------
// Corps de Import/<nom>.json (sommets, poids nommés) sur le squelette du jeu PC, dont la pose de repos est lue dans SK_Mannequin.uasset.
// Repère du modèle : X gauche, Y avant, Z haut, cm -> x gauche, y haut, z avant, mètres. Deux niveaux de détail.
if (veut('persos')) {
  const { MeshoptSimplifier: S, MeshoptEncoder: E } = await import('meshoptimizer'); await S.ready; await E.ready;
  const SQ = 'Content/Characters/Mannequins/Meshes/SK_Mannequin.uasset', b = readFileSync(join(REF, SQ)), D = o => b.readDoubleLE(o), un = o => { const q = D(o) ** 2 + D(o + 8) ** 2 + D(o + 16) ** 2 + D(o + 24) ** 2; return Math.abs(q - 1) < 1e-4 && [56, 64, 72].every(k => Math.abs(D(o + k) - 1) < 1e-3); };
  let T0 = 0, n = 0; for (let o = b.indexOf('pelvis'); o < b.length - 1700; o++) if (un(o) && un(o + 80) && un(o + 160) && un(o + 1600)) { T0 = o; n = b.readInt32LE(o - 4); break; }
  let o = b.lastIndexOf(Buffer.from('05000000726f6f7400', 'hex'), T0) - 12; const os = []; for (let i = 0; i < n; i++) { const l = b.readInt32LE(o + 12); os.push([b.toString('latin1', o + 16, o + 15 + l), b.readInt32LE(o + 8)]); o += 16 + l; } if (o !== T0 - 4) throw new Error('squelette illisible');
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], rot = (q, v) => mul(mul(q, [...v, 0]), [-q[0], -q[1], -q[2], q[3]]).slice(0, 3);
  const W = os.reduce((W, [, p], i) => { const q = [0, 1, 2, 3].map(k => D(T0 + i * 80 + k * 8)), t = [4, 5, 6].map(k => D(T0 + i * 80 + k * 8)), P = W[p]; W.push(P ? [rot(P[1], t).map((x, k) => x + P[0][k]), mul(P[1], q)] : [t, q]); return W; }, []);
  const garde = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'spine_04', 'spine_05', 'neck_01', 'neck_02', 'head', ...['l', 'r'].flatMap(c => ['clavicle_', 'upperarm_', 'lowerarm_', 'hand_', 'thigh_', 'calf_', 'foot_', 'ball_'].map(x => x + c))], id = k => os.findIndex(x => x[0] === k), r6 = x => +x.toFixed(6);
  const sq = garde.map(k => { const [p, q] = W[id(k)], a = os[id(k)][1]; return { n: k, p: a < 0 ? -1 : garde.indexOf(os[a][0]), pos: [p[0], p[2], p[1]].map(x => r6(x / 100)), rot: [-q[0], -q[2], -q[1], q[3]].map(r6) }; }); if (sq.some((x, i) => i && x.p < 0)) throw new Error('chaîne d\'os rompue');
  ecrit('modeles/squelette.json', Buffer.from(JSON.stringify(sq)), SQ, sq.length + ' os, pose de repos mondiale, mètres');
  for (const nom of ['gardien', 'magma', 'granit', 'volt', 'nova']) {
    const f = 'Import/' + nom + '.json', J = JSON.parse(readFileSync(join(REF, f), 'utf8')), g = J.s.peau, n = g.p.length / 3; if (Object.keys(J.s).length !== 1) throw new Error('pièces inattendues');
    const P = Float32Array.from({ length: n * 3 }, (_, i) => g.p[(i / 3 | 0) * 3 + [0, 2, 1][i % 3]] / 100), N = Float32Array.from({ length: n * 3 }, (_, i) => g.n[(i / 3 | 0) * 3 + [0, 2, 1][i % 3]]), U = Float32Array.from({ length: n * 2 }, (_, i) => i % 2 ? 1 - g.u[i] : g.u[i]), T = Uint32Array.from(g.t);
    let ok = 0, ko = 0; for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i] * 3, T[i + 1] * 3, T[i + 2] * 3], e = [0, 1, 2].map(k => P[b + k] - P[a + k]), h = [0, 1, 2].map(k => P[c + k] - P[a + k]), w = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]]; w.reduce((s, x, k) => s + x * (N[a + k] + N[b + k] + N[c + k]), 0) > 0 ? ok++ : ko++; } if (ko > ok) for (let i = 0; i < T.length; i += 3) [T[i + 1], T[i + 2]] = [T[i + 2], T[i + 1]];
    const at = new Float32Array(n * 5); for (let i = 0; i < n; i++) { at.set(N.subarray(i * 3, i * 3 + 3), i * 5); at.set(U.subarray(i * 2, i * 2 + 2), i * 5 + 3); }
    // Îlots de texture : un triangle à cheval sur deux îlots ferait une déchirure visible ; l'allègement doit n'en créer aucun.
    const par = Int32Array.from({ length: n }, (_, i) => i), ile = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; }; for (let i = 0; i < T.length; i += 3) { const a = ile(T[i]); par[ile(T[i + 1])] = a; par[ile(T[i + 2])] = a; }
    const parts = {}, corps = []; let off = 0; const met = b => { corps.push(b); off += b.length; }, lo = [0, 1, 2].map(k => { let m = 1e9; for (let i = k; i < P.length; i += 3) m = Math.min(m, P[i]); return m; }), ext = [0, 1, 2].map(k => { let m = -1e9; for (let i = k; i < P.length; i += 3) m = Math.max(m, P[i]); return m - lo[k]; });
    for (const [k, but, err, opt] of [['haut', 20000, .004, []], ['bas', 7000, .03, ['Prune']]]) {
      const [t, e] = S.simplifyWithAttributes(T, P, 3, at, 5, [.35, .35, .35, .6, .6], null, but * 3, err, opt), ix = Uint32Array.from(t); for (let i = 0; i < t.length; i += 3) if (ile(t[i]) !== ile(t[i + 1]) || ile(t[i]) !== ile(t[i + 2])) throw new Error(nom + ' : texture déchirée par l\'allègement'); const [rm, nb] = E.reorderMesh(ix, true, true), ord = new Uint32Array(nb); rm.forEach((v, i) => { if (v !== 0xffffffff) ord[v] = i; });
      const c = (A, d, a) => Array.from(ord, i => A[i * d + a]), q = { n: nb, t: ix.length, min: lo, ext, umin: [0, 0], uext: [1, 1], o: off, large: nb > 65535, os: 1 };
      for (let a = 0; a < 3; a++) met(plans(delta(Uint16Array.from(c(P, 3, a), x => Math.round((x - lo[a]) / ext[a] * 65535))))); for (let a = 0; a < 3; a++) met(plans(delta(Int8Array.from(c(N, 3, a), x => Math.round(Math.max(-1, Math.min(1, x)) * 127))))); for (let a = 0; a < 2; a++) met(plans(delta(Uint16Array.from(c(U, 2, a), x => Math.round(Math.max(0, Math.min(1, x)) * 65535)))));
      met(plans(delta(q.large ? ix : Uint16Array.from(ix)))); met(plans(delta(Uint16Array.from(ord, i => g.w[i])))); parts[k] = q; console.log('  ' + nom, k, T.length / 3, '->', ix.length / 3, 'triangles', nb, 'sommets, écart', e.toFixed(4), 'sens', (Math.max(ok, ko) / (ok + ko) * 100).toFixed(1) + ' %');
    }
    parts.haut.poids = J.poids.map(s => s.split(' ').flatMap(x => { const [a, q] = x.split(':'); return [garde.indexOf(a), Math.round(q * 255)]; })); if (parts.haut.poids.flat().includes(-1)) throw new Error('os inconnu');
    const h = Buffer.from(JSON.stringify(parts)), t = Buffer.alloc(4); t.writeUInt32LE(h.length); ecrit('modeles/perso_' + nom + '.geo', gzipSync(Buffer.concat([t, h, ...corps]), { level: 9 }), f, 'corps en tenue, 2 niveaux de détail, ' + J.poids.length + ' combinaisons de poids');
  }
  const { sert, lance } = await import('../test/nav.mjs'), s = await sert(REF), br = await lance(), p = await br.newPage(); await p.route('**/vide.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' })); await p.goto(s.url + 'vide.html');
  const L = ['gardien', 'magma', 'granit', 'volt', 'nova'].flatMap(x => [['peau_' + x, 2048, .8], ['peau_' + x + '_1', 2048, .8], ['peau_' + x, 768, .8, '_p'], ['peau_' + x + '_1', 768, .8, '_p'], ['normale_' + x, 1024, .82], ['matiere_' + x, 512, .8], ['pouvoir_' + x, 1024, .8]]);
  for (const [x, max, qu, suf = ''] of L) { const f = 'Import/' + x + '.jpg', r = await p.evaluate(async ([u, q, max]) => { const i = await createImageBitmap(await (await fetch(u)).blob(), { colorSpaceConversion: 'none' }), k = Math.min(1, max / i.width), c = new OffscreenCanvas(Math.round(i.width * k), Math.round(i.height * k)), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; let a = i, w = i.width; while (w / 2 > c.width) { w /= 2; const d = new OffscreenCanvas(w, w * i.height / i.width), e = d.getContext('2d'); e.imageSmoothingQuality = 'high'; e.drawImage(a, 0, 0, d.width, d.height); a = d; } g.drawImage(a, 0, 0, c.width, c.height); const t = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: q })).arrayBuffer()); let s = ''; for (let j = 0; j < t.length; j += 32768) s += String.fromCharCode(...t.subarray(j, j + 32768)); return [btoa(s), c.width, c.height, i.width]; }, ['/' + f, qu, max]); ecrit('persos/' + x + suf + '.webp', Buffer.from(r[0], 'base64'), f, r[1] + ' x ' + r[2] + ' (source ' + r[3] + ')'); }
  await br.close(); s.ferme();
}

// ---------- Course ----------
// La course du jeu PC vient du mannequin d'Epic (licence réservée à Unreal) : elle n'est pas copiée. On garde celle du jeu web
// (Google Research Football, Apache 2.0 ; repos et marche du corps d'origine), récrite au même format que les gestes.
if (veut('gestes')) {
  const T = await import('three'), { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), { CORPS } = await import('../src/classic-assets/corps.js'), { MOUV } = await import('../src/classic-assets/mouvements.js'); globalThis.self ??= globalThis;
  const J = JSON.parse(readFileSync(join(REF, 'Content/Python/gestes.json'), 'utf8')), os = J.os, H = J.bind.Hips[2], Q = T.Quaternion, V = (x, y, z) => new T.Vector3(x, y, z), cl = (v, a, b) => Math.min(b, Math.max(a, v)), mul = (...q) => q.reduce((a, b) => a.multiply(b), new Q()), I = new Q(), meta = {}, buf = []; let of = 0;
  const range = (nom, F) => { const k = F.length, t = new Int16Array(k * 91), prev = []; F.forEach(([q, h], i) => { const v = []; os.forEach((b, j) => { const g = q[b], r = [-g.x, -g.z, -g.y, g.w], s = prev[j] && r.reduce((z, x, c) => z + x * prev[j][c], 0) < 0 ? -1 : 1; prev[j] = r.map(x => x * s); v.push(...prev[j].map(x => Math.round(x * 32767))); }); v.push(0, 0, Math.round((H + h) * 10000)); F[i] = v; }); for (let c = 0; c < 91; c++) { let p = 0; for (let i = 0; i < k; i++) { t[c * k + i] = F[i][c] - p; p = F[i][c]; } } meta[nom] = [k, of, 0]; buf.push(plans(t)); of += t.length * 2; };
  const qa = (x, y, z, w) => new Q(x, z, -y, w).normalize(), samp = (K, f, w) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] <= f) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)], t = b[0] > a[0] ? cl((f - a[0]) / (b[0] - a[0]), 0, 1) : 0; return w ? qa(a[1], a[2], a[3], a[4]).slerp(qa(b[1], b[2], b[3], b[4]), t) : a[3] + (b[3] - a[3]) * t; };
  const dL = new Q().setFromAxisAngle(V(0, 0, 1), -Math.PI / 2), dR = new Q().setFromAxisAngle(V(0, 0, 1), Math.PI / 2);
  for (const nom of ['drib', 'jog', 'sprint']) { const m = MOUV[nom], n = m.n * 2, cnt = Math.round(n * .3), pose = f => { f = ((f % n) + n) % n; const mir = f >= m.n; if (mir) f -= m.n; const q = Array.from({ length: 14 }, (_, i) => i ? samp(m.k[i], f, 1) : 0), y = samp(m.k[0], f), mq = a => new Q(a.x, -a.y, -a.z, a.w); if (!mir) return [y, q]; const K = q.map((a, i) => i ? mq(a) : 0); return [y, [0, K[1], K[2], K[3], K[6], K[7], K[4], K[5], K[11], K[12], K[13], K[8], K[9], K[10]]]; }, F = [];
    for (let i = 0; i <= cnt; i++) { const f = i / cnt * n, A = pose(f), B = pose(f - 2), C = pose(f + 2), y = (A[0] * 2 + B[0] + C[0]) / 4, q = A[1].map((a, k) => k ? a.clone().slerp(B[1][k].clone().slerp(C[1][k], .5), .4) : 0), [, bo, mi, ne, ls, le, rs, re, lt, lk, la, rt, rk, ra] = q, G = {};
      G.Hips = bo; G.Spine = mul(bo, I.clone().slerp(mi, .34)); G.Spine1 = mul(bo, I.clone().slerp(mi, .67)); G.Spine2 = mul(bo, mi); G.Neck = mul(G.Spine2, I.clone().slerp(ne, .4)); G.Head = mul(G.Spine2, ne); G.LeftShoulder = G.RightShoulder = G.Spine2; const L = mul(G.Spine2, ls), R = mul(G.Spine2, rs); G.LeftArm = mul(L, dL); G.LeftForeArm = G.LeftHand = mul(L, le, dL); G.RightArm = mul(R, dR); G.RightForeArm = G.RightHand = mul(R, re, dR);
      G.LeftUpLeg = mul(bo, lt); G.LeftLeg = mul(G.LeftUpLeg, lk); G.LeftFoot = G.LeftToeBase = mul(G.LeftLeg, la); G.RightUpLeg = mul(bo, rt); G.RightLeg = mul(G.RightUpLeg, rk); G.RightFoot = G.RightToeBase = mul(G.RightLeg, ra); F.push([G, y]); } range(nom, F); }
  const gl = await new GLTFLoader().parseAsync(Uint8Array.from(atob(CORPS), c => c.charCodeAt(0)).buffer, ''), B = {}, R = {}; gl.scene.updateMatrixWorld(true); gl.scene.traverse(b => { if (b.isBone) { const k = b.name.replace(/mixamorig:?/, ''); B[k] = b; R[k] = b.getWorldQuaternion(new Q()).invert(); } }); const h0 = B.Hips.getWorldPosition(V()).y, mx = new T.AnimationMixer(gl.scene);
  for (const nom of ['idle', 'walk']) { const c = gl.animations.find(a => a.name === nom), k = Math.round(c.duration * 30), F = []; mx.stopAllAction(); mx.clipAction(c).play(); for (let i = 0; i <= k; i++) { mx.setTime(i === k ? 0 : c.duration * i / k); gl.scene.updateMatrixWorld(true); const G = {}; for (const o of os) G[o] = B[o].getWorldQuaternion(new Q()).multiply(R[o]); F.push([G, B.Hips.getWorldPosition(V()).y - h0]); } range(nom, F); }
  const h = Buffer.from(JSON.stringify({ os, bind: J.bind, g: meta })), t = Buffer.alloc(4); t.writeUInt32LE(h.length); ecrit('courses.geo', gzipSync(Buffer.concat([t, h, ...buf]), { level: 9 }), ['src/classic-assets/mouvements.js', 'src/classic-assets/corps.js'], Object.entries(meta).map(([k, v]) => k + ' ' + v[0] + ' images').join(', '));
}

// ---------- Public ----------
// Les modèles SM_Foule_* n'existent qu'en .uasset. Ils sont refaits avec la recette d'origine (Content/Python/foot_public.py) : mêmes corps,
// mêmes huit poses au même instant, mêmes cinq matières (peau, haut, bas, cheveux, chaussures), puis allégés pour le navigateur.
if (veut('public')) {
  const { MeshoptSimplifier: S } = await import('meshoptimizer'), { litModele, litGestes } = await import('../src/decode.js'), { Squelette } = await import('../src/squelette.js'); await S.ready; const L = f => readFileSync(join(OUT, f));
  const sq = JSON.parse(L('modeles/squelette.json')), K = new Squelette(sq, await litGestes(L('gestes.geo')), await litGestes(L('courses.geo'))), QUI = [['magma', 'decu', 1.5], ['nova', 'decu', .1], ['volt', 'joie', .5], ['gardien', 'joie2', .8], ['magma', 'but2', 1.5], ['nova', 'joie2', 1.5], ['gardien', 'captehaut', .35], ['volt', 'decu2', .1]], J = {};
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], rot = (q, v) => mul(mul(q, [...v, 0]), [-q[0], -q[1], -q[2], q[3]]).slice(0, 3);
  for (const [i, [qui, geste, t]] of QUI.entries()) {
    const { bas: m } = await litModele(L('modeles/perso_' + qui + '.geo')), c = K.clip(geste), [w, p] = K.pose(c, Math.min(c.n - 1, Math.round(t * 30))), n = m.p.length / 3, P = [], NO = [], col = [], tete = sq[K.id.head].pos, M = sq.map((b, j) => mul(w[j], [-b.rot[0], -b.rot[1], -b.rot[2], b.rot[3]]));
    for (let v = 0; v < n; v++) { const x = [m.p[v * 3], m.p[v * 3 + 1], m.p[v * 3 + 2]], o = [0, 0, 0], no = [0, 0, 0], n0 = [m.n[v * 3], m.n[v * 3 + 1], m.n[v * 3 + 2]]; let best = 0, bi = 0, W = 0; for (let k = 0; k < 4; k++) { const a = m.sw[v * 4 + k] / 255, j = m.si[v * 4 + k]; if (!a) continue; if (a > best) { best = a; bi = j; } const r = rot(M[j], x.map((y, z) => y - sq[j].pos[z])); for (let z = 0; z < 3; z++) o[z] += (r[z] + p[j][z]) * a; const rn = rot(M[j], n0); for (let z = 0; z < 3; z++) no[z] += rn[z] * a; W += a; } NO.push(...no); P.push(...o.map(y => y / W)); const os = sq[bi].n; col.push(/^(head|neck)/.test(os) ? (x[1] > tete[1] + .13 || (x[2] < tete[2] - .01 && x[1] > tete[1] + .01) ? 3 : 0) : /^(spine|clavicle|upperarm)/.test(os) ? 1 : /^(pelvis|thigh|calf)/.test(os) ? 2 : /^(foot|ball)/.test(os) ? 4 : 0); }
    // Sommets soudés par position et matière : l'allègement garde une peau fermée.
    const cle = new Map(), id = []; const Q = [], R = [], QN = []; for (let v = 0; v < n; v++) { const k = [0, 1, 2].map(a => Math.round(P[v * 3 + a] * 2000)).join() ; let j = cle.get(k); if (j === undefined) { j = Q.length / 3; cle.set(k, j); Q.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); R.push(col[v]); QN.push(0, 0, 0); } for (let a = 0; a < 3; a++) QN[j * 3 + a] += NO[v * 3 + a]; id.push(j); } const T0 = []; for (let t = 0; t < m.index.length; t += 3) { const a = id[m.index[t]], b = id[m.index[t + 1]], c = id[m.index[t + 2]]; if (a !== b && b !== c && a !== c) T0.push(a, b, c); }
    const qp = new Float32Array(Q), at = new Float32Array(R.length * 5); R.forEach((r, v) => { at[v * 5 + r] = 1; }); const fond = Math.min(...Q.filter((_, x) => x % 3 === 1)), hx = p[K.id.pelvis];
    for (const [k, but, er] of [['p', 560, .04], ['b', 280, .1], ['c', 120, .2]]) { let [t, e] = S.simplifyWithAttributes(new Uint32Array(T0), qp, 3, at, 5, [.05, .05, .05, .05, .05], null, but * 3, er, ['Prune']); if (t.length > but * 3.6) [t, e] = S.simplifySloppy(new Uint32Array(T0), qp, 3, null, but * 3, .3);
      // Une couleur par triangle (celle du milieu, comme la recette) : les sommets sont séparés entre matières.
      const V = new Map(), g = { v: [], n: [], uv: [], t: [] };
      for (let x = 0; x < t.length; x += 3) { const tri = [t[x], t[x + 1], t[x + 2]], so = tri.map(y => R[y]).sort()[1]; for (const y of tri) { const key = y * 8 + so; let j = V.get(key); if (j === undefined) { j = g.v.length / 3; V.set(key, j); g.v.push((Q[y * 3] - hx[0]) * 100, (Q[y * 3 + 2] - hx[2]) * 100, (Q[y * 3 + 1] - fond) * 100); let z = QN.slice(y * 3, y * 3 + 3), l = Math.hypot(...z); if (l < 1e-3) { z = [Q[y * 3] - hx[0], .2, Q[y * 3 + 2] - hx[2]]; l = Math.hypot(...z); } g.n.push(z[0] / l, z[2] / l, z[1] / l); g.uv.push(so / 4, 0); } g.t.push(j); } } J[k + i] = g; }
  }
  mkdirSync('dist', { recursive: true }); writeFileSync('dist/public.json', JSON.stringify(J)); geo(process.cwd().replace(/\\/g, '/') + '/dist/public.json', 'modeles/public.geo', ['Content/Python/foot_public.py', ...['magma', 'nova', 'volt', 'gardien'].map(x => OUT + '/modeles/perso_' + x + '.geo')]);
}

// ---------- Images et sons : convertis par Chrome ----------
if (veut('images') || veut('sons')) {
  const { sert, lance } = await import('../test/nav.mjs'), s = await sert(REF), b = await lance(), p = await b.newPage(); await p.route('**/vide.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' })); await p.goto(s.url + 'vide.html');
  const de64 = x => Buffer.from(x, 'base64');
  if (veut('images')) {
    const L = []; for (const d of ['dragon', 'betes', 'elem', 'stade', 'menu']) for (const f of readdirSync(join(REF, 'Import', d)).filter(f => f.endsWith('.png') && !/_v\d\.png$/.test(f))) L.push([d, f]);
    for (const [d, f] of L) {
      const large = d === 'menu' ? (/titre/.test(f) ? 1920 : /avatar/.test(f) ? 256 : 960) : 4096;
      const r = await p.evaluate(async ([u, q, max]) => { const i = await createImageBitmap(await (await fetch(u)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), k = Math.min(1, max / i.width), c = new OffscreenCanvas(Math.round(i.width * k), Math.round(i.height * k)), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data; let a = 255; for (let j = 3; j < d.length; j += 4) if (d[j] < a) a = d[j]; const B = await c.convertToBlob({ type: 'image/webp', quality: q }), t = new Uint8Array(await B.arrayBuffer()); let s = ''; for (let j = 0; j < t.length; j += 32768) s += String.fromCharCode(...t.subarray(j, j + 32768)); return [btoa(s), c.width, c.height, i.width, a]; }, [`/Import/${d}/${f}`, d === 'menu' ? 0.86 : 0.9, large]);
      ecrit(`${d === 'menu' ? 'menu' : 'textures'}/${f.replace('.png', '.webp')}`, de64(r[0]), `Import/${d}/${f}`, `${r[1]} x ${r[2]}${r[3] !== r[1] ? ' (source ' + r[3] + ')' : ''}${r[4] < 255 ? ', transparence' : ''}`);
    }
  }
  if (veut('sons')) for (const f of readdirSync(join(REF, 'Import/sons')).filter(f => f.endsWith('.wav'))) {
    const debit = /musique/.test(f) ? 128000 : 96000; // débits acceptés par l'encodeur AAC de Windows
    const r = await p.evaluate(async ([u, br]) => {
      const D = new DataView(await (await fetch(u)).arrayBuffer()); let o = 12, ch, sr, bits, d0, dl; while (o < D.byteLength - 8) { const id = String.fromCharCode(...[0, 1, 2, 3].map(i => D.getUint8(o + i))), l = D.getUint32(o + 4, true); if (id === 'fmt ') { ch = D.getUint16(o + 10, true); sr = D.getUint32(o + 12, true); bits = D.getUint16(o + 22, true); } if (id === 'data') { d0 = o + 8; dl = Math.min(l, D.byteLength - d0); } o += 8 + l + (l & 1); }
      if (bits !== 16) throw new Error('WAV ' + bits + ' bits non prévu'); const n = dl / 2 / ch, R = sr === 48000 || sr === 44100 ? sr : 44100, oc = new OfflineAudioContext(ch, Math.ceil(n * R / sr), R), ab = oc.createBuffer(ch, n, sr); for (let c = 0; c < ch; c++) { const x = ab.getChannelData(c); for (let i = 0; i < n; i++) x[i] = D.getInt16(d0 + (i * ch + c) * 2, true) / 32768; } const q = oc.createBufferSource(); q.buffer = ab; q.connect(oc.destination); q.start(); const m = await oc.startRendering();
      const out = [], cfg = { codec: 'mp4a.40.2', sampleRate: R, numberOfChannels: ch, bitrate: br, aac: { format: 'adts' } }; const sup = await AudioEncoder.isConfigSupported(cfg); if (!sup.supported) throw new Error('AAC non pris en charge');
      const E = new AudioEncoder({ output: c => { const a = new Uint8Array(c.byteLength); c.copyTo(a); out.push(a); }, error: e => { throw e; } }); E.configure(cfg); const B = 1024 * 16; for (let i = 0; i < m.length; i += B) { const l = Math.min(B, m.length - i), t = new Float32Array(l * ch); for (let c = 0; c < ch; c++) t.set(m.getChannelData(c).subarray(i, i + l), c * l); E.encode(new AudioData({ format: 'f32-planar', sampleRate: R, numberOfFrames: l, numberOfChannels: ch, timestamp: Math.round(i / R * 1e6), data: t })); } await E.flush();
      const T = new Uint8Array(out.reduce((a, x) => a + x.length, 0)); let k = 0; for (const x of out) { T.set(x, k); k += x.length; } const v = await new OfflineAudioContext(ch, 1024, R).decodeAudioData(T.slice().buffer); let s = ''; for (let j = 0; j < T.length; j += 32768) s += String.fromCharCode(...T.subarray(j, j + 32768)); return [btoa(s), ch, R, n / sr, v.duration];
    }, [`/Import/sons/${f}`, debit]);
    ecrit('sons/' + f.replace('.wav', '.aac'), de64(r[0]), 'Import/sons/' + f, `${r[1]} voie(s), ${r[2]} Hz, ${r[3].toFixed(2)} s (relu : ${r[4].toFixed(2)} s)`);
  }
  await b.close(); s.ferme();
}
const tri = {}; for (const k of Object.keys(man).sort()) tri[k] = man[k]; writeFileSync(MF, JSON.stringify(tri, null, 1)); const tot = Object.values(tri).reduce((a, x) => a + x.octets, 0); console.log('Total', Object.keys(tri).length, 'fichiers', (tot / 1048576).toFixed(2) + ' Mo');
