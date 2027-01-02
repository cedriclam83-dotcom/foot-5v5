// Ressources d'origine du jeu PC : chargées à la demande, gardées en cache, et comptées.
// En ligne, chaque fichier est à part (assets/) ; dans la version solo, tout est dans la page.
import * as T from 'three'; import { litModele, litGestes } from './decode.js'; import { Squelette } from './squelette.js';
const carte = RESSOURCES, mem = new Map(), journal = new Map();
const note = (n, o) => journal.set(n, { ...(journal.get(n) || {}), ...o });
export const etat = () => Object.fromEntries(journal); export const total = () => Object.keys(carte).length;
// Un fichier au nom signé ne change jamais : le cache du navigateur évite de le télécharger deux fois.
const COFFRE = 'foot5-ressources-1'; let coffre = null;
if (!SOLO && globalThis.caches && globalThis.isSecureContext) coffre = caches.open(COFFRE).then(async c => { const bons = new Set(Object.values(carte)); for (const r of await c.keys()) if (!bons.has(r.url.split('/').slice(-2).join('/').replace(/^.*?(assets\/)/, '$1'))) c.delete(r); return c; }).catch(() => null);
async function lit(n) {
  if (!(n in carte)) throw new Error('Ressource inconnue : ' + n); const t0 = performance.now(); let b;
  if (SOLO) { const e = document.getElementById('r:' + n), s = atob(e.textContent); b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); b = b.buffer; }
  else { const c = coffre && await coffre, u = carte[n]; let r = c && await c.match(u).catch(() => null); if (!r) { for (let k = 0; ; k++) { try { r = await fetch(u); if (!r.ok) throw new Error(n + ' : réponse ' + r.status); break; } catch (e) { if (k > 1) throw e; await new Promise(f => setTimeout(f, 400 * (k + 1))); } } if (c) c.put(u, r.clone()).catch(() => { }); } b = await r.arrayBuffer(); }
  note(n, { octets: b.byteLength, ms: Math.round(performance.now() - t0) }); return b;
}
const une = (k, f) => { let p = mem.get(k); if (!p) { p = f(); mem.set(k, p); p.catch(e => { mem.delete(k); note(k.split('|')[0], { erreur: String(e.message || e) }); }); } return p; };
const suivi = { voulu: 0, fait: 0 }; export const progres = () => suivi.voulu ? suivi.fait / suivi.voulu : 0;
export const octets = n => une(n, () => { suivi.voulu++; return lit(n).finally(() => suivi.fait++); });
const MIME = { webp: 'image/webp', aac: 'audio/aac' };
export const adresse = n => une(n + '|url', async () => URL.createObjectURL(new Blob([await octets(n)], { type: MIME[n.split('.').pop()] })));
// Une carte graphique surchargée peut refuser de décoder une image sur le moment : on réessaie avant de déclarer l'échec.
const image = async b => { for (let k = 0; ; k++) try { return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { if (k > 3) throw e; await new Promise(f => setTimeout(f, 300 * 2 ** k)); } };
export const texture = (n, { srgb = true, repete = false } = {}) => une(n + '|tex' + srgb + repete, async () => {
  const i = await image(new Blob([await octets(n)], { type: 'image/webp' })), t = new T.Texture(i);
  // Les coordonnées d'origine ont leur zéro en haut, comme l'image : pas de retournement.
  t.flipY = false; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 8; if (repete) t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; t.name = n; note(n, { pixels: i.width + 'x' + i.height }); return t;
});
export const modele = n => une(n + '|geo', async () => {
  const M = await litModele(await octets(n)), R = {}; let tris = 0;
  for (const [k, e] of Object.entries(M)) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(e.p, 3)); g.setAttribute('normal', new T.BufferAttribute(e.n, 3)); g.setAttribute('uv', new T.BufferAttribute(e.u, 2)); g.setIndex(new T.BufferAttribute(e.index, 1));
    if (e.si) { g.setAttribute('skinIndex', new T.BufferAttribute(e.si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(e.sw, 4, true)); }
    g.computeBoundingSphere(); g.computeBoundingBox(); g.name = n + ':' + k; R[k] = g; tris += e.index.length / 3;
  }
  note(n, { triangles: tris, pieces: Object.keys(M).length }); return R;
});
export const squelette = () => une('squelette', async () => { const [a, b, c, d] = await Promise.all([octets('gestes.geo'), octets('courses.geo'), octets('modeles/squelette.json'), octets('mixamo.geo')]), G = await litGestes(a), C = await litGestes(b), X = await litGestes(d), S = new Squelette(JSON.parse(new TextDecoder().decode(c)), G, C, X); note('mixamo.geo', { gestes: Object.keys(X.g).length }); note('gestes.geo', { gestes: Object.keys(G.g).length }); note('courses.geo', { gestes: Object.keys(C.g).length }); note('modeles/squelette.json', { os: S.n }); return S; });
// Une ressource ne compte comme « utilisée » que si elle a été posée dans la scène et dessinée.
export const utilise = n => { const j = journal.get(n); if (j && !j.rendu) j.rendu = Math.round(performance.now()); };

// Note l'usage au premier vrai dessin de l'objet à l'écran, pas à sa création.
export const marque = (o, ...noms) => { o.onBeforeRender = () => { for (const n of noms) utilise(n); o.onBeforeRender = T.Object3D.prototype.onBeforeRender; }; return o; };
