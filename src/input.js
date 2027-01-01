// Clavier (touches repérées par leur place : ZQSD ou WASD), manette et écran tactile.
import { B } from './sim.js';
const K = new Set(), K2 = { KeyJ: B.PASS, KeyK: B.SHOOT, KeyL: B.LOB, Space: B.POWER, KeyI: B.SWITCH, KeyE: B.SHIELD, KeyY: B.TRICK, KeyU: B.HOOK, ShiftLeft: B.SPRINT, ShiftRight: B.SPRINT };
export const touch = { mx: 0, mz: 0, b: 0, on: false }; let tap = 0; export let pad = false; const held = {};
export const keys = { onKey: null, active: false };
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (keys.active && (K2[e.code] || e.code.startsWith('Arrow'))) e.preventDefault(); if (!e.repeat) { K.add(e.code); if (K2[e.code]) tap |= K2[e.code]; keys.onKey?.(e); } });
addEventListener('keyup', e => K.delete(e.code)); addEventListener('blur', () => { K.clear(); touch.mx = touch.mz = touch.b = 0; });
let prevMenu = {}; export const padMenu = { on: null };
export function read(teamHasBall) {
  let mx = 0, mz = 0, b = tap; tap = 0; if (K.has('KeyA') || K.has('ArrowLeft')) mx--; if (K.has('KeyD') || K.has('ArrowRight')) mx++; if (K.has('KeyW') || K.has('ArrowUp')) mz--; if (K.has('KeyS') || K.has('ArrowDown')) mz++; for (const c in K2) if (K.has(c)) b |= K2[c];
  if (touch.on) { if (touch.mx || touch.mz) { mx = touch.mx; mz = touch.mz; if (Math.hypot(mx, mz) > 0.93) b |= B.SPRINT; } b |= touch.b; }
  for (const g of navigator.getGamepads?.() || []) { if (!g?.connected) continue; const x = g.axes[0] || 0, y = g.axes[1] || 0; if (Math.hypot(x, y) > 0.22) { mx = x; mz = y; pad = true; } const P = i => g.buttons[i]?.pressed; if (P(14)) mx = -1; if (P(15)) mx = 1; if (P(12)) mz = -1; if (P(13)) mz = 1;
    const act = (i, off, def) => { if (P(i)) { held[i] ??= teamHasBall ? off : def; b |= held[i]; } else held[i] = undefined; }; act(0, B.PASS, B.PASS); act(1, B.LOB, B.SHOOT); act(2, B.SHOOT, B.LOB); act(3, B.POWER, B.POWER); act(4, B.SWITCH, B.SWITCH); act(5, B.HOOK, B.HOOK); if (P(6)) b |= B.SHIELD; if (P(7)) b |= B.SPRINT; if (Math.hypot(g.axes[2] || 0, g.axes[3] || 0) > 0.7) b |= B.TRICK;
    for (const [i, n] of [[0, 'ok'], [1, 'back'], [12, 'up'], [13, 'down'], [14, 'left'], [15, 'right'], [9, 'start'], [8, 'cam']]) { const v = P(i) || (n === 'up' && y < -0.6) || (n === 'down' && y > 0.6) || (n === 'left' && x < -0.6) || (n === 'right' && x > 0.6); if (v && !prevMenu[n]) padMenu.on?.(n); prevMenu[n] = v; } break; }
  const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; } return { mx, mz, b };
}
