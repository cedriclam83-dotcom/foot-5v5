// Le stade de nuit du jeu PC : tribunes, toit, écrans, projecteurs et muret d'origine, pelouse et ciel selon leurs formules, public refait selon sa recette.
// Une seule différence voulue : dans le jeu web le ballon rebondit sur les lignes, donc le muret et le grillage d'origine sont posés sur les lignes, ouverts aux buts.
import * as T from 'three'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'; import { modele, texture, marque } from './ressources.js'; import { L, W, GW, GH, GD } from './sim.js';
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (c, rep) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
let K = null; export const pret = () => !!K;
export async function charge(avance) { let n = 0; const P = [modele('modeles/stade.geo'), modele('modeles/public.geo'), texture('textures/stade_led.webp', { repete: true }), texture('textures/stade_muret.webp', { repete: true }), texture('textures/public.webp')]; for (const p of P) p.then(() => avance?.(++n / P.length), () => { }); const [stade, gens, led, muret, corps] = await Promise.all(P); K = { stade, gens, led, muret, corps }; }
const C = (r, g, b) => new T.Color().setRGB(r, g, b, T.LinearSRGBColorSpace);
// Pelouse : tontes, lignes et surfaces de foot_rendu.py (unités d'origine en centimètres). Les brins viennent d'un motif dessiné ici,
// car la licence des photos d'herbe d'origine n'est pas connue.
function pelouse() {
  const brins = tex(cv(512, 512, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512); g.lineWidth = 1.6; for (let i = 0; i < 11000; i++) { const x = Math.random() * 512, y = Math.random() * 512, l = 5 + Math.random() * 13, k = (Math.random() - .5) * 8, v = 60 + Math.random() * 150 | 0; g.strokeStyle = `rgb(${v},${v},${v * .8 | 0})`; for (const ox of [0, x < 12 ? 512 : x > 500 ? -512 : 0]) for (const oy of [0, y < 18 ? 512 : 0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + k, y + oy - l); g.stroke(); } } }), true); brins.colorSpace = T.NoColorSpace;
  const m = new T.MeshStandardMaterial({ roughness: .9, envMapIntensity: .22 }); m.onBeforeCompile = s => {
    s.uniforms.uB = { value: brins }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=vec2(position.x,-position.y)*100.;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vP;uniform sampler2D uB;const vec3 uG=vec3(1.45,1.22,1.15);float li(float d){float w=fwidth(d)*.6;return 1.-smoothstep(4.3-w*.3,6.+w,abs(d));}`).replace('#include <map_fragment>', `vec2 p=vP,a=abs(p);const float X=${(L * 100).toFixed(1)},Y=${(W * 100).toFixed(1)},G=${(GW * 100).toFixed(1)};
float d1=texture2D(uB,p/170.).r*2.,d2=texture2D(uB,vec2(p.x*.857-p.y*.515,p.x*.515+p.y*.857)/577.).g*2.,det=mix(d1,d1*d2,.55);
float band=smoothstep(-.10,.10,sin((p.x+6000.)*3.14159/300.)),croix=smoothstep(-.12,.12,sin((p.y+6150.)*3.14159/300.)),dedans=step(a.x,X+6.)*step(a.y,Y+6.);
vec3 oeil=normalize(vViewPosition);float pres=smoothstep(26.,5.,length(vViewPosition)),sens=band*2.-1.;band=clamp(.5+sens*.5,0.,1.);
vec3 g=mix(vec3(.021,.066,.013),vec3(.040,.103,.019),clamp(band*.84+croix*.16,0.,1.));g=mix(vec3(.027,.076,.015),g,dedans);g*=uG;
float fin=texture2D(uB,p/61.).r,var2=texture2D(uB,p/4100.+.17).g;det=mix(det,det*(.35+1.3*fin),pres*.75);g=mix(g,g*vec3(1.25,1.12,.7),pres*smoothstep(.55,.8,fin)*.5);
float us=texture2D(uB,p/2300.).r*.5+texture2D(uB,p.yx/900.+.3).g*.5;g=mix(g,vec3(.105,.112,.036),clamp((.44-us)*2.,0.,.35));g*=pow(max(det,.02),1.12);
float l=max(li(a.x-X+6.),li(a.y-Y+6.));l=max(l,li(p.x));l=max(l,li(length(p)-300.));l=max(l,1.-smoothstep(11.,13.5,length(p)));
vec2 s=vec2(X-a.x,max(a.y-G,0.));l=max(l,li(length(s)-600.));l=max(l,1.-smoothstep(9.,11.5,length(vec2(a.x-(X-600.),p.y))));
diffuseColor.rgb=mix(g,vec3(.72,.74,.70)*clamp(.62+.38*det,0.,1.),l*dedans*clamp(.80+.22*det,0.,1.));`);

    // Relief des brins : chaque touffe accroche la lumière des projecteurs.
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `
#if NUM_DIR_LIGHTS > 2
vec2 gp=vP/95.;float h0=texture2D(uB,gp).r,hx=texture2D(uB,gp+vec2(.006,0.)).r-h0,hy=texture2D(uB,gp+vec2(0.,.006)).r-h0;float fo=.9*smoothstep(34.,6.,length(vViewPosition))*(1.-l*.5);normal=normalize(normal+(viewMatrix*vec4(-hx*fo,0.,hy*fo,0.)).xyz);
#endif
`).replace('#include <common>', '#include <common>');
  }; const o = new T.Mesh(new T.PlaneGeometry(46.2, 29.2), m); o.rotation.x = -Math.PI / 2; o.receiveShadow = true; o.name = 'pelouse'; return o;
}
// Public : mêmes tribunes, rangs, écarts, allées et couleurs que Public() et M_Foule.
function foule(up) {
  const g = new T.Group(); g.name = 'public'; const mat = new T.MeshStandardMaterial({ roughness: .85, envMapIntensity: .4 }); mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: up.t, uE: up.ex, uCo: { value: K.corps } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uE;varying vec3 vL;varying vec2 vP;flat varying float vS,vR,vO;').replace('#include <begin_vertex>', `#include <begin_vertex>
vL=position*100.;vS=floor(uv.x*.5+1e-3);vP=vec2(uv.x-vS*2.,uv.y);vO=instanceMatrix[3].x*100.;vR=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);
float k=clamp(vL.y/120.,0.,1.),sa=abs(sin(uT*(4.5+2.5*vR)+vR*40.)),dd=sin(uT*(.7+.5*fract(vR*5.3))+vR*30.);transformed.x+=dd*.026*k*k;transformed.y+=pow(sa,1.5)*uE*.26*step(.25,fract(vR*3.7));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vL;varying vec2 vP;uniform sampler2D uCo;flat varying float vS,vR,vO;vec3 habit(){float S=vS,R=vR,h=fract(R*17.31),q=fract(R*7.77),s=fract(R*43.1),b=fract(R*91.7);
if(S>4.5)return texture2D(uCo,vP).rgb*.9;if(S<.5)return texture2D(uCo,vP).rgb*mix(vec3(.13,.10,.08),vec3(1.0,.97,.93),h*h*.6+h*.4);if(S>3.5)return mix(vec3(.02,.02,.022),vec3(.45,.45,.46),step(.7,b));
if(S>2.5)return h<.3?vec3(.008,.006,.005):q<.55?vec3(.030,.016,.009):q<.8?vec3(.10,.055,.022):vec3(.32,.20,.075);if(S>1.5)return s<.5?vec3(.018,.026,.055):s<.8?vec3(.02,.02,.022):vec3(.16,.14,.11);
float cote=clamp(.5+vO/5200.,0.,1.);vec3 v=(b<cote?vec3(.33,.010,.014):vec3(.010,.045,.30))*(.65+.7*s);
if(q>.58)v=q<.72?vec3(.55,.56,.58):q<.84?vec3(.022,.024,.030):q<.90?vec3(.50,.27,.02):q<.95?vec3(.10,.12,.15):vec3(.05,.16,.09);else if(q<.16)v=mix(v,vec3(.55,.55,.56),step(.5,fract(vL.x/11.)));else if(q<.26)v=mix(v,vec3(.55,.55,.56),step(.62,fract(vL.y/17.)));return v*1.25;}`).replace('#include <map_fragment>', 'diffuseColor.rgb=habit();if(vS>.5&&vS<2.5)diffuseColor.rgb*=.35+.65*texture2D(uCo,vP).r;');
  };
  const TR = [[0, -17.5, 0, -1, 60], [0, 18.1, 0, 1, 60], [-27.2, 0, -1, 0, 35], [27.2, 0, 1, 0, 35], [-27.6, -17.4, -1, -1, 0], [-27.6, 17.4, -1, 1, 0], [27.6, -17.4, 1, -1, 0], [27.6, 17.4, 1, 1, 0]], o = new T.Object3D(); let total = 0; const R = Math.random; up.gens = [];
  for (const [cx, cz, ax, az, lg] of TR) {
    const n = Math.hypot(ax, az), x = ax / n, z = az / n, coin = lg < .01, M = Array.from({ length: 16 }, () => []), cap = Math.atan2(-x, -z);
    for (let r = 0; r < 15; r++) { const Y = r * 1.15 + (r > 7 ? 1.4 : 0), H = 1.5 + r * .82 + (r > 7 ? 1.8 : 0), l = coin ? (Y + .6) * 2 + 2 : lg; for (let X = -l / 2 + .45 + (r % 2) * .2; X < l / 2 - .4; X += .74) { if ((!coin && Math.abs((X + l / 2) % 14.3 - 7.1) < .75) || R() > .93) continue; const e = X + (R() - .5) * .18, d = Y - .24, s = .9 + R() * .13; o.position.set(cx - z * e + x * d, H + .02, cz + x * e + z * d); o.rotation.set(0, cap + (R() - .5) * .56, 0); o.scale.set(s, s * (.97 + R() * .06), s); o.updateMatrix(); M[(R() * 8 | 0) + (r < 6 && cz < 18 ? 0 : 8)].push(o.matrix.clone()); total++; } }
    M.forEach((m, i) => { if (!m.length) return; const q = new T.InstancedMesh(K.gens[(i < 8 ? 'p' : 'b') + i % 8], mat, m.length); m.forEach((a, j) => q.setMatrixAt(j, a)); q.computeBoundingSphere(); q.userData = { n: m.length, i }; marque(q, 'modeles/public.geo'); g.add(q); up.gens.push(q); });
  } up.places = total; return g;
}
export function buildStadium(scene) {
  const up = { t: { value: 0 }, ex: { value: .15 } }, g = up.g = new T.Group(), S = K.stade; g.name = 'stade'; scene.add(g); scene.background = null; const pose = (n, m, ...r) => { const o = marque(new T.Mesh(typeof n === 'string' ? S[n] : n, m), 'modeles/stade.geo', ...r); if (typeof n === 'string') o.name = 'stade:' + n; g.add(o); return o; };
  const ciel = new T.Mesh(new T.SphereGeometry(140, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 w;void main(){vec3 d=normalize(w),q=floor(d*260.);float e=fract(sin(dot(q,vec3(12.99,78.23,37.7)))*43758.5);gl_FragColor=vec4(mix(vec3(.012,.024,.075),vec3(.0025,.005,.018),clamp(d.y*1.6,0.,1.))+step(.9985,e)*step(.12,d.y)*.35,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); ciel.renderOrder = -1; g.add(ciel);
  g.add(pelouse()); const sol = new T.Mesh(new T.PlaneGeometry(150, 130), new T.MeshStandardMaterial({ color: C(.034, .039, .05), roughness: .95 })); sol.rotation.x = -Math.PI / 2; sol.position.y = -.03; g.add(sol);
  const M = (c, r, me, e) => new T.MeshStandardMaterial({ color: C(...c), roughness: r, metalness: me || 0, envMapIntensity: .35, ...(e ? { emissive: C(...c), emissiveIntensity: e } : {}) });
  pose('beton', M([.02, .025, .038], .9)).receiveShadow = false; up.sieges = pose('siege', M([.01, .036, .17], .55)); const toit = M([.012, .016, .028], .6, .4); toit.side = T.DoubleSide; pose('toit', toit); pose('poutre', M([.27, .31, .36], .35, .8)); pose('lampe', M([.85, .92, 1], .5, 0, 7));
  const led = K.led; up.led = led; pose('led', new T.MeshBasicMaterial({ map: led, color: C(1.25, 1.25, 1.25) }), 'textures/stade_led.webp');
  // Muret et grillage d'origine, posés sur les lignes de jeu.
  const mur = new T.MeshStandardMaterial({ map: K.muret, roughness: .8, side: T.DoubleSide }), gri = new T.MeshStandardMaterial({ color: C(.20, .23, .27), roughness: .5, metalness: .3, side: T.DoubleSide, alphaTest: .5, transparent: false }); gri.defines = { USE_UV: '' };
  gri.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec2 fp=abs(fract(vec2(vUv.x+vUv.y,vUv.x-vUv.y))-.5);float ma=max(fp.x,fp.y),wf=fwidth(vUv.x)+fwidth(vUv.y);float cv=wf>.5?.10:smoothstep(.474-wf,.474+wf*.5,ma)*.85;diffuseColor.a=cv;').replace('#include <alphatest_fragment>', ''); }; gri.transparent = true; gri.depthWrite = false; gri.alphaTest = 0;
  const pan = (x0, z0, x1, z1, y0, y1, ku, kv, u0 = 0) => { const l = Math.hypot(x1 - x0, z1 - z0), q = new T.BufferGeometry(), nx = -(z1 - z0) / l, nz = (x1 - x0) / l; q.setAttribute('position', new T.Float32BufferAttribute([x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0], 3)); q.setAttribute('normal', new T.Float32BufferAttribute([nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz], 3)); q.setAttribute('uv', new T.Float32BufferAttribute([u0, kv ? y0 * kv : 1, u0 + l * ku, kv ? y0 * kv : 1, u0 + l * ku, kv ? y1 * kv : 0, u0, kv ? y1 * kv : 0], 2)); q.setIndex([0, 1, 2, 0, 2, 3]); return q; };
  const X = L + .12, Z = W + .12, e = .2, H = 1.09, pm = [], pg = [], u = 1 / 8.03, ajoute = (x0, z0, x1, z1, nx, nz) => { pm.push(pan(x0, z0, x1, z1, 0, H, u, 0), pan(x0 + nx * e, z0 + nz * e, x1 + nx * e, z1 + nz * e, 0, H, u, 0)); };
  ajoute(-X, -Z, X, -Z, 0, -1); ajoute(X, Z, -X, Z, 0, 1); for (const s of [-1, 1]) { const a = GW + .07, f = X + GD + .25; if (s > 0) { ajoute(X, -Z, X, -a, 1, 0); ajoute(X, a, X, Z, 1, 0); ajoute(f, -a - .2, f, a + .2, 1, 0); } else { ajoute(-X, -a, -X, -Z, -1, 0); ajoute(-X, Z, -X, a, -1, 0); ajoute(-f, a + .2, -f, -a - .2, -1, 0); } pg.push(pan(s * X, -Z, s * X, -a, 1.12, 3.03, 2.4, 2.4), pan(s * X, a, s * X, Z, 1.12, 3.03, 2.4, 2.4), pan(s * X, -a, s * X, a, GH + .1, 3.03, 2.4, 2.4)); } pg.push(pan(-X, -Z, X, -Z, 1.12, 3.4, 2.4, 2.4));
  pose(mergeGeometries(pm), mur, 'textures/stade_muret.webp').name = 'stade:muret'; const gm = pose(mergeGeometries(pg), gri); gm.name = 'stade:grille'; gm.renderOrder = 2; const acier = M([.27, .31, .36], .35, .8), tubes = [], tube = (len, x, y, z, rx, rz, r = .035) => { const q = new T.CylinderGeometry(r, r, len, 8); q.rotateX(rx); q.rotateZ(rz); q.translate(x, y, z); tubes.push(q); }; for (let i = 0; i <= 10; i++) tube(3.4, -X + i * 2 * X / 10, 1.7, -Z, 0, 0); tube(2 * X, 0, 3.4, -Z, 0, Math.PI / 2); for (const s of [-1, 1]) { for (const z of [-Z, -Z * .6, -GW - .1, GW + .1, Z * .6, Z]) tube(3.03, s * X, 1.515, z, 0, 0); tube(2 * Z, s * X, 3.03, 0, Math.PI / 2, 0); } g.add(new T.Mesh(mergeGeometries(tubes), acier));
  const dessus = []; for (const [x, z, a, b] of [[0, -Z - e / 2, 2 * X + .4, e], [0, Z + e / 2, 2 * X + .4, e], ...[-1, 1].flatMap(s => [[s * (X + e / 2), (Z + GW) / 2, e, Z - GW], [s * (X + e / 2), -(Z + GW) / 2, e, Z - GW]])]) { const q = new T.BoxGeometry(a, .04, b); q.translate(x, H, z); dessus.push(q); } g.add(new T.Mesh(mergeGeometries(dessus), M([.03, .09, .42], .5)));
  // Buts et filets
  const blanc = new T.MeshStandardMaterial({ color: C(.9, .9, .92), roughness: .28 }), net = tex(cv(64, 64, q => { q.strokeStyle = '#fff'; q.lineWidth = 6; q.strokeRect(0, 0, 64, 64); }), true); up.nets = [];
  for (const s of [-1, 1]) {
    const q = new T.Group(); q.position.x = s * L; g.add(q); const P = (len, x, y, z, rx, rz, r = .06) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, len, 14), blanc); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; q.add(m); };
    for (const c of [-1, 1]) { P(GH, 0, GH / 2, c * GW, 0, 0); P(GH, s * GD, GH / 2, c * GW, 0, 0, .03); P(GD, s * GD / 2, GH, c * GW, 0, Math.PI / 2, .03); } P(GW * 2 + .12, 0, GH, 0, Math.PI / 2, 0); P(GW * 2, s * GD, GH, 0, Math.PI / 2, 0, .03);
    const nm = (w, h) => { const t = net.clone(); t.repeat.set(w / .15, h / .15); t.needsUpdate = true; return new T.MeshStandardMaterial({ map: t, transparent: true, opacity: .75, side: T.DoubleSide, depthWrite: false, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12 }); };
    const back = new T.Mesh(new T.PlaneGeometry(GW * 2, GH, 18, 10), nm(GW * 2, GH)); back.position.set(s * GD, GH / 2, 0); back.rotation.y = Math.PI / 2; q.add(back); up.nets.push({ m: back, s, k: 0, y: 0, z: 0 });
    const top = new T.Mesh(new T.PlaneGeometry(GD, GW * 2), nm(GD, GW * 2)); top.position.set(s * GD / 2, GH, 0); top.rotation.x = Math.PI / 2; q.add(top); for (const c of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(GD, GH), nm(GD, GH)); m.position.set(s * GD / 2, GH / 2, c * GW); q.add(m); }
  }
  // Halo des projecteurs
  const gl = tex(cv(128, 128, q => { const r = q.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.18, 'rgba(215,232,255,.4)'); r.addColorStop(1, 'rgba(150,190,255,0)'); q.fillStyle = r; q.fillRect(0, 0, 128, 128); })); up.glow = gl; for (let i = 0; i < 5; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: gl, blending: T.AdditiveBlending, depthWrite: false, opacity: .5 })); s.position.set(-22 + i * 11, 18.6, -17.3); s.scale.setScalar(5); g.add(s); }
  g.add(foule(up)); up.qualite = q => { for (const o of up.gens) { o.count = q ? o.userData.n : Math.ceil(o.userData.n * .5); o.visible = true; o.geometry = K.gens[(q >= 2 ? o.userData.i < 8 ? 'p' : 'b' : o.userData.i < 8 ? 'b' : 'c') + o.userData.i % 8]; } };
  return up;
}
export function ballTexture() {
  const f = (1 + 5 ** 0.5) / 2, V = []; for (const a of [-1, 1]) for (const b of [-f, f]) V.push([0, a, b], [a, b, 0], [b, 0, a]); const n = Math.hypot(1, f);
  return tex(cv(512, 256, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = y / h * Math.PI, p = x / w * 2 * Math.PI, X = Math.sin(t) * Math.cos(p), Y = Math.cos(t), Z = Math.sin(t) * Math.sin(p); let a = -1, b = -1; for (const v of V) { const k = (X * v[0] + Y * v[1] + Z * v[2]) / n; if (k > a) { b = a; a = k; } else if (k > b) b = k; } const q = a > 0.94 ? 22 : a - b < 0.012 ? 120 : 246, i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = q; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }));
}
