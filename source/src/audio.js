// Sons du jeu PC, chargés après le premier geste du joueur. Cinq sons d'origine n'existent que dans un fichier Unreal
// (passe, tir, poteau, « ooh » du public, « Coup d'envoi ») : les quatre premiers sont fabriqués ici, et annoncés comme tels.
import { octets, utilise } from './ressources.js';
let A, out, bruit, fond, zik, vol = 0.8, volZ = 0.34, tFoule = 0; const S = {}, echecs = new Set();
const SONS = ['ambiance', 'sifflet', 'sifflet_fin', 'filet', 'bip', 'foule_but', 'foule_ole'];
export const PISTES = [['musique2', 'Néons du port'], ['musique3', 'Turbo Volt'], ['musique4', 'Samba de la rue']];
const charge = n => S[n] ??= octets(`sons/${n}.aac`).then(b => A.decodeAudioData(b.slice(0))).then(b => { b.nom = n; return b; }).catch(e => { if (!echecs.has(n)) console.warn('son indisponible', n, e.message); echecs.add(n); delete S[n]; return null; });
export function unlock() {
  if (!SON) return; // son coupé dans cette version
  if (A) { if (A.state === 'suspended') A.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); out = A.createGain(); out.gain.value = vol; const cp = A.createDynamicsCompressor(); out.connect(cp).connect(A.destination);
  bruit = A.createBuffer(1, A.sampleRate * 3, A.sampleRate); const d = bruit.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = l * 0.9 + w * 0.1; d[i] = l * 2.6 + w * 0.12; }
  fond = A.createGain(); fond.gain.value = 0.07; fond.connect(out); charge('ambiance').then(b => { if (!b) return; const s = A.createBufferSource(); s.buffer = b; s.loop = true; s.connect(fond); s.start(); utilise('sons/ambiance.aac'); });
  for (const n of SONS) charge(n); musique.joue();
}
function son(n, v, ton = 1, at = 0) { if (!A) return; charge(n).then(b => { if (!b) return; const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.playbackRate.value = ton; g.gain.value = v; s.connect(g).connect(out); s.start(A.currentTime + at); utilise(`sons/${n}.aac`); }); }
// Le public ne réagit qu'aux moments forts, jamais deux fois de suite (règle du jeu PC).
function foule(n, v, force) { if (!A || !force && A.currentTime < tFoule) return; tFoule = A.currentTime + 2.2; const t = 0.96 + Math.random() * 0.09; n ? son(n, v, t) : souffle(900, 1.1, v, 0.8, 'bandpass', 380); }
export const setVolume = v => { vol = v; if (out) out.gain.value = v; };
export const excite = v => { if (fond) fond.gain.setTargetAtTime(v < 0 ? 0.07 : 0.16 + v * 0.34, A.currentTime, 0.4); };
// Musique d'origine : plus présente au menu, en retrait pendant le match, morceau suivant toutes les 95 s.
export const musique = {
  on: true, n: 0, tour: 0, t0: 0,
  async joue(n = this.n) { this.n = (n + PISTES.length) % PISTES.length; const k = ++this.tour; zik?.s.stop(); zik = null; if (!A || !this.on) return; const b = await charge(PISTES[this.n][0]); if (k !== this.tour || !b) return; const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(volZ, A.currentTime, 0.5); s.connect(g).connect(out); s.start(); this.t0 = A.currentTime; zik = { s, g }; utilise(`sons/${PISTES[this.n][0]}.aac`); },
  regle(on) { this.on = on; this.joue(); }, match(m) { const v = m ? 0.16 : 0.34; if (v === volZ) return; volZ = v; zik?.g.gain.setTargetAtTime(v, A.currentTime, 0.7); }, suit() { if (zik && A.currentTime - this.t0 > 95) this.joue(this.n + 1); }, get titre() { return PISTES[this.n][1]; }, get joueEnCours() { return !!zik; },
};
export const etatSon = () => ({ actif: A?.state, sons: Object.keys(S), echecs: [...echecs], musique: zik ? PISTES[musique.n][1] : null });
function tone(f0, f1, t, v, type = 'sine', at = 0) { if (!A) return; const o = A.createOscillator(), g = A.createGain(), n = A.currentTime + at; o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), n + t); g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(v, n + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, n + t); o.connect(g).connect(out); o.start(n); o.stop(n + t + 0.02); }
function souffle(f, t, v, q = 1, type = 'bandpass', f1, at = 0) { if (!A) return; const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(), n = A.currentTime + at; s.buffer = bruit; b.type = type; b.frequency.setValueAtTime(f, n); if (f1) b.frequency.exponentialRampToValueAtTime(f1, n + t); b.Q.value = q; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.0001, n + t); s.connect(b).connect(g).connect(out); s.start(n, Math.random() * 2); s.stop(n + t); }
export const sfx = {
  kick: (v = 0.5) => { tone(170, 55, 0.13, 0.5 * v + 0.1); souffle(1800, 0.05, 0.5 * v); }, shot: (v = 1) => { tone(210, 42, 0.22, 0.85 * v); souffle(1300, 0.1, 0.9 * v); souffle(700, 0.4, 0.25 * v, 1, 'bandpass', 250); },
  bounce: v => tone(140, 70, 0.08, 0.22 * v), wall: v => { souffle(2600, 0.25, 0.5 * v, 2); tone(95, 60, 0.15, 0.35 * v); }, post: () => { tone(880, 860, 0.7, 0.4, 'triangle'); tone(1330, 1310, 0.45, 0.2); }, slide: () => souffle(900, 0.35, 0.5, 0.7, 'bandpass', 300), tackle: () => { tone(120, 50, 0.14, 0.6); souffle(1500, 0.1, 0.6); },
  save: () => { tone(200, 90, 0.12, 0.6); souffle(900, 0.12, 0.7); }, whistle: n => { for (let i = 0; i < n; i++) son('sifflet', 0.45, 1, i * 0.35); }, fin: () => son('sifflet_fin', 0.55), beep: hi => son('bip', 0.3, hi ? 1.35 : 1), net: () => son('filet', 0.9, 0.95 + Math.random() * 0.1),
  goal: () => foule('foule_but', 0.85, true), ole: () => foule('foule_ole', 0.55), ooh: () => foule(null, 0.5), style: m => tone(600 + m * 160, 900 + m * 220, 0.14, 0.1, 'triangle'), ui: () => tone(520, 700, 0.06, 0.1, 'triangle'),
  power: c => { if (c === 1) { tone(70, 190, 1.1, 0.5, 'sawtooth'); souffle(300, 1.4, 0.9, 0.7, 'lowpass', 1600); } else if (c === 2) { tone(48, 30, 1.2, 0.9); souffle(180, 1.2, 1.3, 0.6, 'lowpass'); } else if (c === 3) { for (let i = 0; i < 5; i++) souffle(4200, 0.12, 0.9, 0.8, 'highpass', 900, i * 0.09 + Math.random() * 0.05); tone(1200, 90, 0.7, 0.2, 'sawtooth'); } else { tone(220, 1250, 1.1, 0.25); tone(330, 1900, 1.1, 0.14, 'triangle', 0.1); souffle(500, 1.2, 0.4, 2, 'bandpass', 3200); } }, roar: () => { tone(95, 45, 1.3, 0.7, 'sawtooth'); souffle(420, 1.5, 1.2, 0.7, 'lowpass', 120); tone(140, 60, 1, 0.35, 'square', 0.05); },
};
