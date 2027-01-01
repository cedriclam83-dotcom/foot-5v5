// Clavier (touches repérées par leur place : ZQSD ou WASD), manette et écran tactile.
import { B } from './sim.js';
const K = new Set(), K2 = { KeyJ: B.PASS, KeyK: B.SHOOT, KeyL: B.LOB, Space: B.POWER, KeyI: B.SWITCH, KeyE: B.SHIELD, KeyY: B.TRICK, KeyU: B.HOOK, ShiftLeft: B.SPRINT, ShiftRight: B.SPRINT };
export const touch = { mx: 0, mz: 0, b: 0, on: false }; let tap = 0; export let pad = false; const held = {};
export const keys = { onKey: null, active: false };
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (keys.active && (K2[e.code] || e.code.startsWith('Arrow'))) e.preventDefault(); if (!e.repeat) { K.add(e.code); if (K2[e.code]) tap |= K2[e.code]; keys.onKey?.(e); } });
addEventListener('keyup', e => K.delete(e.code)); addEventListener('blur', () => { K.clear(); touch.mx = touch.mz = touch.b = 0; });

// ---------- Manette ----------
export const padMenu = { on: null, found: null }; export let xbox = false; const rest = new Map(); let cur = -1, seen = -1, menuHeld = {};
const idle = { b: Array(16).fill(0), a: [0, 0, 0, 0] };
// Ramène toutes les manettes à l'ordre standard (Croix 0, Rond 1, Carré 2, Triangle 3…).
function norm(g) {
  const v = g.buttons.map(b => Math.max(b.value, b.pressed ? 1 : 0)), a = [...g.axes]; if (g.mapping === 'standard') return { b: v, a };
  const sony = /054c|sony|dualshock|dualsense|playstation/i.test(g.id), b = Array(16).fill(0), o = sony ? [1, 2, 0, 3, 4, 5, 6, 7, 8, 9] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]; o.forEach((k, i) => { b[i] = v[k] || 0; }); if (!sony && v.length >= 16) for (let i = 12; i < 16; i++) b[i] = v[i];
  const h = a.length > 9 ? a[9] : 9; if (Math.abs(h) <= 1.01) { const n = Math.round((h + 1) * 3.5); if ([7, 0, 1].includes(n)) b[12] = 1; if ([1, 2, 3].includes(n)) b[15] = 1; if ([3, 4, 5].includes(n)) b[13] = 1; if ([5, 6, 7].includes(n)) b[14] = 1; }
  return { b, a: [a[0] || 0, a[1] || 0, a[2] || 0, a[a.length > 5 ? 5 : 3] || 0] };
}
// Prend la manette réellement utilisée : Windows en déclare parfois une fantôme en première place.
function poll() {
  let L = []; try { L = [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected && g.buttons.length >= 4); } catch { } if (!L.length) { cur = seen = -1; return idle; }
  for (const g of L) { const k = g.index + g.id; if (!rest.has(k)) rest.set(k, [...g.axes]); const r = rest.get(k); if (g.index !== cur && (g.buttons.some(b => b.pressed) || g.axes.some((x, i) => i < 4 && Math.abs(x - r[i]) > 0.5))) { cur = g.index; break; } }
  const g = L.find(g => g.index === cur); if (!g) return idle; pad = true; xbox = !/054c|sony|dualshock|dualsense|playstation|wireless controller/i.test(g.id) || /xbox|xinput|045e/i.test(g.id); if (seen !== cur) { seen = cur; padMenu.found?.(); } return norm(g);
}
export const padName = i => (xbox ? ['A', 'B', 'X', 'Y'] : ['Croix', 'Rond', 'Carré', 'Triangle'])[i];
// À appeler à chaque image, menu ouvert ou non.
export function pollMenu(now) {
  const { b, a } = poll(), P = i => b[i] > 0.4, [x, y] = a, S = { ok: P(0), back: P(1), start: P(9), cam: P(8), up: P(12) || y < -0.55 && Math.abs(y) > Math.abs(x), down: P(13) || y > 0.55 && Math.abs(y) > Math.abs(x), left: P(14) || x < -0.55 && Math.abs(x) >= Math.abs(y), right: P(15) || x > 0.55 && Math.abs(x) >= Math.abs(y) };
  for (const n in S) { if (!S[n]) { menuHeld[n] = 0; continue; } const dir = 'updownleftright'.includes(n); if (!menuHeld[n]) { menuHeld[n] = now + 380; padMenu.on?.(n); } else if (dir && now > menuHeld[n]) { menuHeld[n] = now + 120; padMenu.on?.(n); } }
}
export function rumble(ms, strong = 0.6) { if (cur < 0) return; try { navigator.getGamepads()[cur]?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * 0.7 })?.catch?.(() => { }); } catch { } }
let block = false; export const blockPad = () => { block = true; }; // le bouton qui valide un menu ne doit pas aussi jouer
export function read(teamHasBall) {
  let mx = 0, mz = 0, b = tap; tap = 0; if (K.has('KeyA') || K.has('ArrowLeft')) mx--; if (K.has('KeyD') || K.has('ArrowRight')) mx++; if (K.has('KeyW') || K.has('ArrowUp')) mz--; if (K.has('KeyS') || K.has('ArrowDown')) mz++; for (const c in K2) if (K.has(c)) b |= K2[c];
  if (touch.on) { if (touch.mx || touch.mz) { mx = touch.mx; mz = touch.mz; if (Math.hypot(mx, mz) > 0.93) b |= B.SPRINT; } b |= touch.b; }
  const g = poll(), P = i => g.b[i] > 0.3, [x, y, rx, ry] = g.a; if (Math.hypot(x, y) > 0.22) { mx = x; mz = y; } if (P(14)) mx = -1; if (P(15)) mx = 1; if (P(12)) mz = -1; if (P(13)) mz = 1;
  if (block && ![0, 1, 2, 3].some(P)) block = false;
  if (!block) { const act = (i, off, def) => { if (P(i)) { held[i] ??= teamHasBall ? off : def; b |= held[i]; } else held[i] = undefined; }; act(0, B.PASS, B.PASS); act(1, B.LOB, B.SHOOT); act(2, B.SHOOT, B.LOB); act(3, B.POWER, B.POWER); act(4, B.SWITCH, B.SWITCH); act(5, B.HOOK, B.HOOK); }
  if (P(6)) b |= B.SHIELD; if (P(7)) b |= B.SPRINT; if (Math.hypot(rx || 0, ry || 0) > 0.7) b |= B.TRICK;
  const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; } return { mx, mz, b };
}
