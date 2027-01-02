// Lecture des fichiers .geo produits par outils/convertir.mjs. Aucun accès à la page : sert aussi aux essais sous Node.
export async function degzip(b) { return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }
// Octets rangés par plans, valeurs en différences successives.
function lecteur(b, o) { return (Cl, n) => { const s = Cl.BYTES_PER_ELEMENT, q = new Uint8Array(b, o, n * s), d = new Uint8Array(n * s); o += n * s; for (let k = 0; k < s; k++) for (let i = 0; i < n; i++) d[i * s + k] = q[k * n + i]; return new Cl(d.buffer); }; }
const cumul = a => { for (let i = 1; i < a.length; i++) a[i] += a[i - 1]; return a; };
const entete = b => { const l = new DataView(b).getUint32(0, true); return [JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))), 4 + l]; };
export async function litModele(octets) {
  const b = await degzip(octets), [H, d] = entete(b), R = {};
  for (const [k, e] of Object.entries(H)) {
    const L = lecteur(b, d + e.o), P = [0, 1, 2].map(() => cumul(L(Uint16Array, e.n))), N = [0, 1, 2].map(() => cumul(L(Int8Array, e.n))), U = [0, 1].map(() => cumul(L(Uint16Array, e.n))), index = cumul(L(e.large ? Uint32Array : Uint16Array, e.t)), p = new Float32Array(e.n * 3), n = new Float32Array(e.n * 3), u = new Float32Array(e.n * 2), r = R[k] = { p, n, u, index };
    for (let i = 0; i < e.n; i++) { for (let a = 0; a < 3; a++) { p[i * 3 + a] = e.min[a] + P[a][i] / 65535 * e.ext[a]; n[i * 3 + a] = N[a][i] / 127; } for (let a = 0; a < 2; a++) u[i * 2 + a] = e.umin[a] + U[a][i] / 65535 * e.uext[a]; }
    if (e.os) { const W = cumul(L(Uint16Array, e.n)), C = (e.poids || Object.values(H).find(x => x.poids).poids); r.si = new Uint8Array(e.n * 4); r.sw = new Uint8Array(e.n * 4); for (let i = 0; i < e.n; i++) { const c = C[W[i]]; let t = 0; for (let j = 0; j < c.length; j += 2) t += c[j + 1]; let u = 0, v = 0; for (let j = 0; j < c.length; j += 2) { u += c[j + 1]; const k = Math.round(u / t * 255); r.si[i * 4 + j / 2] = c[j]; r.sw[i * 4 + j / 2] = k - v; v = k; } /* total exact : 255, sinon le sommet saute de 6 mm */ } }
  }
  return R;
}
// Gestes : rotations mondes de 22 os à 30 images/s, et place du bassin en mètres.
export async function litGestes(octets) {
  const b = await degzip(octets), [H, d] = entete(b), g = {};
  for (const [n, [k, o, m]] of Object.entries(H.g)) { const a = lecteur(b, d + o)(Int16Array, k * 91); for (let c = 0; c < 91; c++) for (let i = 1; i < k; i++) a[c * k + i] += a[c * k + i - 1]; g[n] = { n: k, miroir: !!m, q: (i, os, x) => a[(os * 4 + x) * k + i] / 32767, r: (i, x) => a[(88 + x) * k + i] / 10000 }; }
  return { os: H.os, bind: H.bind, g };
}
