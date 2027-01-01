import { Match, unpack, moveStep, CHARS, LEVELS, B, PH, ST, L, W, DT } from './sim.js';
import { View, CAMS } from './view.js';
import { read, keys, touch, pad, padMenu, pollMenu, padName, blockPad, rumble } from './input.js';
import { sfx, unlock, excite, setVolume, music } from './audio.js';
import { Net, newCode, cleanCode } from './net.js';
const $ = i => document.getElementById(i), ui = $('ui'), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const mem = (k, d) => { try { const v = localStorage.getItem('foot5-' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, keep = (k, v) => { try { localStorage.setItem('foot5-' + k, JSON.stringify(v)); } catch { } };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TEAM = ['Bleus', 'Rouges'], mob = matchMedia('(pointer:coarse)').matches;
const opt = { size: mem('size', 5), dur: mem('dur', 180), mus: mem('mus', true), level: mem('level', 1), ch: mem('ch', 1), q: mem('q', mob ? 0 : 2), vol: mem('vol', 0.8), cam: mem('cam', 0) };
let name = mem('name', ''), mode = 'menu', match = null, view, you = -1, paused = false, snaps = [], names = {}, ctl = {}, acc = 0, lastIn = '', pred = null, curS = null, prevS = null, lobby = null, net = null, hostId = null, code = '', endShown = false, quiet = false;
document.fonts?.load('800 20px "Barlow Condensed"').finally(() => setTimeout(boot, 30)); let booted = false; setTimeout(boot, 1500);

function boot() {
  if (booted) return; booted = true;
  try { view = new View($('c'), opt.q); } catch (e) { ui.className = 'on veil'; ui.append(el('h2', '', 'Ton navigateur ne peut pas afficher la 3D'), el('p', '', 'Essaie avec une version récente de Chrome, Edge, Firefox ou Safari, et vérifie que l\'accélération graphique est activée.')); return; }
  view.mode = opt.cam; setVolume(opt.vol); menuScene(); requestAnimationFrame(frame);
  const c = cleanCode(new URLSearchParams(location.search).get('salon')); if (c.length === 5 && !SOLO) online(c); else home();
  // Un minuteur à part garde le match de l'hôte en vie même si son onglet passe derrière.
  try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)']))); w.onmessage = tick; w.onerror = () => setInterval(tick, 16); } catch { setInterval(tick, 16); }
}
for (const e of ['pointerdown', 'keydown']) addEventListener(e, unlock);
function toast(t, ms = 2600) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), ms); }
function big(a, b = '', ms = 1500) { const e = $('big'); e.children[0].textContent = a; e.children[1].textContent = b; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(big.t); big.t = setTimeout(() => e.classList.remove('on'), ms); }

// ---------- Menus ----------
function show(veil, ...kids) { ui.replaceChildren(...kids); ui.className = 'on' + (veil ? ' veil' : ''); ui.scrollTop = 0; keys.active = false; $('touch').hidden = true; if (!mob) ui.querySelector('.go,.b')?.focus({ preventScroll: true }); }
function hideUi() { ui.className = ''; ui.replaceChildren(); document.activeElement?.blur(); keys.active = true; $('touch').hidden = !mob; touch.on = mob; document.body.classList.toggle('tc', mob); }
function btn(t, f, small, c = '') { const b = el('button', 'b ' + c); b.append(el('span', '', t)); if (small !== undefined) b.append(el('small', '', small)); b.onclick = () => { sfx.ui(); f(b); }; return b; }
function choice(t, list, get, set) { const cur = () => list.find(x => x[0] === get()) || list[0], b = btn(t, () => { set(list[(list.indexOf(cur()) + 1) % list.length][0]); b.lastChild.textContent = cur()[1]; }, cur()[1]); b.step = d => { const i = list.indexOf(cur()); set(list[(i + d + list.length) % list.length][0]); b.lastChild.textContent = cur()[1]; }; return b; }
const SIZES = [2, 3, 4, 5].map(n => [n, `${n} contre ${n}`]), DURS = [[120, '2 minutes'], [180, '3 minutes'], [300, '5 minutes'], [0, 'Premier à 3 buts']], LV = LEVELS.map((l, i) => [i, l.name]);
const set = k => v => { opt[k] = v; keep(k, v); };
const menu = (...b) => { const m = el('div', 'menu'); m.append(...b); return m; }, title = (a, e) => { const h = el('h1', '', a); if (e) h.append(el('em', '', e)); return h; };
function menuScene() { mode = 'menu'; view.setup(2); $('hud').hidden = true; you = -1; const m = new Match({ size: 2 }); m.phase = PH.PLAY; m.ball.owner = -1; m.players.forEach((p, i) => { p.x = i === 1 ? 1.5 : 60; p.z = i === 1 ? 2 : -40; p.face = 1.1; p.vx = p.vz = 0; p.st = 0; }); m.ball.x = 1.75; m.ball.z = 2.75; curS = unpack(m.pack()); curS.players.forEach((p, i) => { if (i !== 1) p.x = 60; }); curS.menu = { x: 1.5, z: 2 }; prevS = null; }
function home() { show(false, title('FOOT ', '5v5'), menu(btn('Jouer', solo, 'contre l\'ordinateur', 'go'), ...(SOLO ? [] : [btn('Jouer avec mes potes', () => online(), 'en ligne')]), btn('Commandes', () => help(home)), btn('Réglages', () => settings(home))), el('p', 'ver', 'Version 1.0')); ui.back = null; }
function solo() {
  show(false, title('JOUER'), menu(btn('Coup d\'envoi', () => startSolo(), undefined, 'go'), choice('Format', SIZES, () => opt.size, v => { set('size')(v); }), choice('Durée', DURS, () => opt.dur, set('dur')), choice('Niveau', LV, () => opt.level, set('level')), choice('Joueur', [1, 2, 3, 4].map(i => [i, CHARS[i].name]), () => opt.ch, set('ch')), btn('Retour', home))); ui.back = home;
}
function settings(back) { const V = [[0, 'Coupé'], [0.4, 'Bas'], [0.8, 'Normal'], [1.2, 'Fort']]; show(back !== home, title('RÉGLAGES'), menu(choice('Image', [[0, 'Légère'], [1, 'Moyenne'], [2, 'Belle']], () => opt.q, v => { set('q')(v); view.setQuality(v); quiet = true; }), choice('Son', V, () => opt.vol, v => { set('vol')(v); setVolume(v); }), choice('Musique', [[true, 'Oui'], [false, 'Non']], () => opt.mus, set('mus')), choice('Caméra', CAMS.map((c, i) => [i, c]), () => opt.cam, v => { set('cam')(v); view.mode = v; }), btn('Retour', back, undefined, 'go'))); ui.back = back; }
function help(back) {
  const p = el('div', 'panel'), t = el('table'); p.style.maxWidth = '820px';
  for (const [i, r] of [['Action', 'Clavier', 'Manette'], ['Courir', 'ZQSD ou flèches', 'Stick gauche'], ['Sprinter', 'Maj', 'R2'], ['Passe (changer de joueur ou appeler sans ballon)', 'J', 'Croix / A'], ['Passe en profondeur', 'I tenu + J', 'L1 tenu + Croix / A'], ['Tir, à maintenir pour charger', 'K', 'Carré / X'], ['Lob ou centre', 'L', 'Rond / B'], ['Tacle glissé / debout', 'K / L', 'Rond / Carré (B / X)'], ['Roulette / crochet', 'Y / U', 'Stick droit / R1'], ['Protéger le ballon', 'E', 'L2'], ['Pouvoir, puis arrêter le curseur dans le vert', 'Espace', 'Triangle / Y'], ['Caméra / pause', 'C / P', 'Select / Start'], ['Messages aux potes', '1 2 3 4', '']].entries()) { const tr = el('tr'); for (const c of r) tr.append(el(i ? 'td' : 'th', '', c)); t.append(tr); }
  p.append(t); show(back !== home, title('COMMANDES'), p, menu(btn('Retour', back, undefined, 'go'))); ui.back = back;
}
// Navigation à la manette ou aux flèches : va au bouton le plus proche dans la direction voulue.
const inNav = v => document.body.classList.toggle('nav', v); addEventListener('pointermove', e => { if (e.movementX || e.movementY) inNav(false); });
const items = () => [...ui.querySelectorAll('button:not(:disabled)')].filter(b => b.offsetParent);
function first() { const b = ui.querySelector('.go:not(:disabled)') || items()[0]; b?.focus({ preventScroll: true }); return b; }
function move(n) {
  const a = document.activeElement, L = items(); if (!L.includes(a)) return first(); const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[n];
  if (d[0] && a.step && a.closest('.menu')) { sfx.ui(); return a.step(d[0]); } const r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let best = null, bs = 1e9;
  for (const b of L) { if (b === a) continue; const q = b.getBoundingClientRect(), x = q.left + q.width / 2 - cx, y = q.top + q.height / 2 - cy, al = x * d[0] + y * d[1]; if (al < 6) continue; const gap = d[0] ? Math.max(0, Math.abs(y) - (q.height + r.height) / 2 + 4) : Math.max(0, q.left - r.right, r.left - q.right), s = al + gap * 4 + (d[0] ? Math.abs(y) : Math.abs(x)) * 0.15; if (s < bs) { bs = s; best = b; } }
  if (!best && d[1]) best = d[1] > 0 ? L[0] : L[L.length - 1]; if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest' }); sfx.ui(); }
}
padMenu.found = () => { toast('Manette connectée'); inNav(true); $('hint').replaceChildren(); for (const t of [`${padName(0)} : valider`, `${padName(1)} : retour`, 'Flèches ou stick : choisir']) $('hint').append(el('span', '', t)); if (ui.classList.contains('on') && !items().includes(document.activeElement)) first(); };
padMenu.on = n => {
  const open = ui.classList.contains('on'); if (!open) { if (mode === 'menu') return; if (n === 'start') pause(); if (n === 'cam') cam(); return; }
  inNav(true); if (n === 'cam') return; if (n === 'back') return ui.back?.(); if (n === 'start') { if (paused) ui.back?.(); else if (hostId === 'me' && ui.querySelector('.pitch')) startHost(); return; }
  if (n === 'ok') { const a = document.activeElement; if (!items().includes(a)) { first(); return; } blockPad(); unlock(); return a.click(); } move(n);
};
// Petit clavier à l'écran, pour écrire à la manette
function osk(input) { const g = el('div', 'osk'); for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') { const b = el('button', 'k', c); b.onclick = () => { if (input.value.length < input.maxLength) input.value += c; sfx.ui(); }; g.append(b); } const d = el('button', 'k w', 'Effacer'); d.onclick = () => { input.value = input.value.slice(0, -1); sfx.ui(); }; g.append(d); return g; }
keys.onKey = e => {
  if (ui.classList.contains('on')) { const m = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'back' }[e.code]; if (m && e.target.tagName !== 'INPUT') { e.preventDefault(); padMenu.on(m); } return; }
  if (mode === 'menu') return; if (e.code === 'KeyP' || e.code === 'Escape') pause(); if (e.code === 'KeyC') cam(); const d = /^Digit([1-4])$/.exec(e.code); if (d) emote(+d[1] - 1);
};
function cam() { view.mode = (view.mode + 1) % 3; set('cam')(view.mode); toast('Caméra : ' + CAMS[view.mode], 1200); }
function pause() {
  if (ui.classList.contains('on') || curS?.phase === PH.END) return; paused = true; const back = () => { paused = false; hideUi(); }, on = mode !== 'solo';
  const again = () => { show(true, title('PAUSE'), ...(on ? [el('p', '', 'En ligne, le match continue pendant la pause.')] : []), menu(btn('Reprendre', back, undefined, 'go'), btn('Commandes', () => help(again)), btn('Réglages', () => settings(again)), ...(mode === 'host' ? [btn('Arrêter le match', () => { paused = false; backToLobby(); })] : []), btn(on ? 'Quitter le salon' : 'Quitter le match', quit))); ui.back = back; }; again();
}
function quit() { paused = false; net?.close(); net = null; lobby = null; match = null; hostId = null; if (location.search.includes('salon')) history.replaceState(null, '', location.pathname); menuScene(); home(); excite(0); }

// ---------- Lancement ----------
function begin(size) { view.setup(size); snaps = []; prevS = curS = null; pred = null; endShown = false; acc = 0; paused = false; $('hud').hidden = false; $('feed').replaceChildren(); hideUi(); tags = {}; $('tags').replaceChildren(); view.scorer = undefined; rec = []; replay = null; tips(); quiet = false; slow = 0; }
function startSolo() { const s = Math.min(opt.ch, opt.size - 1); match = new Match({ size: opt.size, duration: opt.dur, level: opt.level, humans: [{ pid: 'me', team: 0, slot: s }] }); mode = 'solo'; names = {}; you = s; begin(opt.size); if (s !== opt.ch) toast(`${CHARS[opt.ch].name} n'est pas dans ce format : tu joues ${CHARS[s].name}`); }

// ---------- En ligne ----------
function askName(next) { if (name) return next(); const i = el('input'); i.type = 'text'; i.maxLength = 14; i.id = 'pseudo'; const p = el('div', 'panel'), go = () => { name = i.value.trim().slice(0, 14) || 'Joueur'; keep('name', name); next(); }, l = el('label', '', 'Ton pseudo, affiché au-dessus de ton joueur'); l.htmlFor = 'pseudo'; const r = el('div', 'row'); r.append(i, btn('Continuer', go, undefined, 'go')); p.append(l, r, osk(i)); i.onkeydown = e => { if (e.key === 'Enter') go(); }; show(true, title('EN LIGNE'), p); if (document.body.classList.contains('nav')) first(); else i.focus(); ui.back = home; }
function online(c) {
  if (c) return askName(() => join(c));
  askName(() => { const p = el('div', 'panel'), i = el('input'), r = el('div', 'row'), l = el('label', '', 'Code donné par ton pote'), go = () => { const k = cleanCode(i.value); k.length === 5 ? join(k) : toast('Le code fait cinq caractères'); }; i.type = 'text'; i.id = 'code'; l.htmlFor = 'code'; i.maxLength = 7; i.autocapitalize = 'characters'; i.placeholder = 'KP2NM'; i.onkeydown = e => { if (e.key === 'Enter') go(); }; r.append(i, btn('Rejoindre', go)); p.append(l, r, osk(i)); show(true, title('EN LIGNE'), menu(btn('Ouvrir un salon', host, undefined, 'go'), btn('Pseudo', () => { name = ''; online(); }, name)), p, menu(btn('Retour', home))); ui.back = home; });
}
const link = () => `${location.protocol.startsWith('http') ? location.origin + location.pathname : 'https://cedriclam83-dotcom.github.io/foot-5v5/'}?salon=${code}${new URLSearchParams(location.search).get('relais') ? '&relais=' + encodeURIComponent(new URLSearchParams(location.search).get('relais')) : ''}`;
const capSize = () => lobby.size - 1;
function host() {
  code = newCode(); mode = 'menu'; lobby = { size: opt.size, dur: opt.dur, level: opt.level, playing: false, seats: { me: { name, team: 0, slot: 1, ready: true } } };
  net = new Net(code, { msg: hostMsg, error: e => console.warn(e), join: id => { net.send('lob', { ...pubLobby(), you: id }, id); }, leave: id => { const s = lobby?.seats[id]; if (!s) return; delete lobby.seats[id]; if (match && ctl[id] !== undefined) { match.removeHuman(id); sendCtl(); } feed(`${s.name} est parti`); pushLobby(); } }); hostId = 'me'; drawLobby();
}
const pubLobby = () => ({ v: 1, size: lobby.size, dur: lobby.dur, level: lobby.level, playing: lobby.playing, seats: lobby.seats });
function pushLobby() { if (net) for (const id of net.peers) net.send('lob', { ...pubLobby(), you: id }, id); if (!lobby.playing) drawLobby(); }
const taken = (t, s, but) => Object.entries(lobby.seats).some(([i, x]) => i !== but && x.team === t && x.slot === s);
function freeSeat() { const n = t => Object.values(lobby.seats).filter(x => x.team === t && x.slot > 0).length; for (const t of n(1) < n(0) ? [1, 0] : n(0) < n(1) ? [0, 1] : [1, 0]) for (let s = 1; s <= capSize(); s++) if (!taken(t, s)) return [t, s]; return [-1, 0]; }
function hostMsg(k, d, id) {
  const s = lobby.seats[id];
  if (k === 'hi' && !s) { if (Object.keys(lobby.seats).length >= 12) return; const [team, slot] = freeSeat(); lobby.seats[id] = { name: String(d?.name || 'Joueur').slice(0, 14), team, slot, ready: false }; feed(`${lobby.seats[id].name} est arrivé`); sfx.style(3); if (match) { if (slot && match.addHuman(id, team, slot) === false) lobby.seats[id].slot = 0; net.send('go', { size: match.size }, id); sendCtl(); } pushLobby(); }
  if (!s) return;
  if (k === 'act') { if (d.emo !== undefined) return emo(id, d.emo); if (lobby.playing) return; if (d.pick) { const [t, n] = d.pick; if ((t === 0 || t === 1) && Number.isInteger(n) && n >= 1 && n <= capSize() && !taken(t, n, id)) { s.team = t; s.slot = n; s.ready = false; } } if (d.ready !== undefined && s.slot) s.ready = !!d.ready; pushLobby(); }
  if (k === 'in' && match && d?.length >= 4) match.input(id, clamp(d[0] / 100, -1, 1) || 0, clamp(d[1] / 100, -1, 1) || 0, (d[2] & 127) | (d[3] & 127) << 7);
}
function sendCtl() { ctl = {}; names = {}; for (const [id, i] of match.ctrl) { ctl[id] = i; names[i] = lobby.seats[id]?.name || ''; } you = match.ctrl.get('me') ?? -1; for (const id of net.peers) net.send('ctl', { you: ctl[id] ?? -1, names }, id); }
function startHost() {
  const humans = Object.entries(lobby.seats).filter(([, s]) => s.slot > 0).map(([pid, s]) => ({ pid, team: s.team, slot: s.slot })); lobby.playing = true; match = new Match({ size: lobby.size, duration: lobby.dur, level: lobby.level, humans }); mode = 'host'; net.send('go', { size: lobby.size }); begin(lobby.size); sendCtl(); pushLobby();
}
function backToLobby() { match = null; lobby.playing = false; for (const [i, s] of Object.entries(lobby.seats)) { s.ready = i === 'me'; if (!s.slot) [s.team, s.slot] = freeSeat(); } menuScene(); pushLobby(); excite(0); }
function join(c) {
  code = c; mode = 'menu'; lobby = null; hostId = null; wait('Recherche du salon ' + code + '…'); const n = net = new Net(c, { msg: guestMsg, error: e => { if (e.code === 'peer-connect-failed' && !hostId) fail('La liaison directe avec ton pote est bloquée', 'Le réseau de l\'un de vous deux empêche la connexion. Essayez en Wi-Fi plutôt qu\'en 4G, ou changez de réseau.'); }, join: () => { }, leave: id => { if (id === hostId) { net?.close(); net = null; match = null; menuScene(); fail('Le salon est fermé', 'Le joueur qui avait ouvert le salon est parti.'); } } });
  clearTimeout(join.t); join.t = setTimeout(() => { if (net === n && !hostId) fail('Salon introuvable', 'Vérifie le code, et que ton pote a toujours le salon ouvert sur son écran. Certains réseaux bloquent aussi la liaison directe.'); }, 50000);
}
function wait(t) { const p = el('div', 'panel'); p.append(el('h2', '', t), el('p', '', 'En général, il faut de 5 à 30 secondes.')); show(true, title('EN LIGNE'), p, menu(btn('Annuler', quit))); ui.back = quit; }
function fail(a, b) { const c = code, p = el('div', 'panel'); net?.close(); net = null; mode = 'menu'; p.append(el('h2', '', a), el('p', '', b)); show(true, title('EN LIGNE'), p, menu(btn('Réessayer', () => join(c), undefined, 'go'), btn('Retour au menu', quit))); ui.back = quit; }
function guestMsg(k, d, id) {
  if (k === 'lob') { if (!hostId) { hostId = id; net.send('hi', { name }, id); } if (id !== hostId) return; net.self = d.you; const was = lobby?.playing; lobby = d; if (!d.playing) { if (mode === 'guest' || was) { mode = 'menu'; menuScene(); excite(0); } drawLobby(); } return; }
  if (id !== hostId) return;
  if (k === 'go') { mode = 'guest'; you = -1; begin(d.size); } if (k === 'ctl') { if (d.you !== you) pred = null; you = d.you; names = d.names; if (you < 0 && mode === 'guest') toast('Plus de place libre : tu regardes ce match', 4000); }
  if (k === 'st' && mode === 'guest') { const s = unpack(d instanceof Int16Array ? d : new Int16Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength))); s.at = performance.now(); const l = snaps[snaps.length - 1]; if (l) { let g = s.tick - l.tick; if (g < -16000) g += 32768; if (g <= 0) return; s.T = l.T + g * DT * 1000; } else s.T = s.at; const o = s.at - s.T; off = off === null || Math.abs(o - off) > 400 ? o : off + (o - off) * (o < off ? 0.25 : 0.03); snaps.push(s); if (snaps.length > 40) snaps.shift(); }
  if (k === 'ev' && mode === 'guest') for (const e of d) evQ.push({ e, at: performance.now() + 70 });
}
let off = null; const evQ = [];
function drawLobby() {
  if (!lobby) return; const own = hostId === 'me', w = el('div', 'lob'), foc = document.activeElement?.dataset?.k;
  const top = el('div', 'row'), c = el('div'); c.append(el('div', '', 'Code du salon'), el('div', 'code', code)); const inv = btn('Inviter mes potes', async () => { const u = link(); try { if (navigator.share && mob) await navigator.share({ title: 'Foot 5 contre 5', text: 'Viens jouer !', url: u }); else { await navigator.clipboard.writeText(u); toast('Lien copié : envoie-le à tes potes'); } } catch (e) { if (e.name !== 'AbortError') toast(u, 9000); } }, 'copier le lien', 'go'); const a = el('div', 'row'); a.append(inv); top.append(c, a); w.append(top);
  const pitch = el('div', 'pitch'), ids = Object.keys(lobby.seats);
  for (const t of [0, 1]) { const h = el('div', 'half'); for (let s = lobby.size - 1; s >= 1; s--) { const k = [0, 1, 2, 3, 4][s], id = ids.find(i => lobby.seats[i].team === t && lobby.seats[i].slot === k), o = lobby.seats[id], b = el('button', 'seat'); b.style.setProperty('--a', CHARS[k].col); b.append(el('b', '', CHARS[k].name), el('span', '', CHARS[k].role)); const mine = own ? id === 'me' : id === net?.self; if (mine) b.classList.add('me'); b.append(el('span', o ? (o.ready ? 'r' : 'n') : '', o ? o.name + (id === 'me' ? ' (hôte)' : '') + (o.ready ? ' : prêt' : '') : 'ordinateur')); b.disabled = !!o && !mine; b.dataset.k = t + '-' + k; b.onclick = () => { if (mine) return; sfx.ui(); if (own) { lobby.seats.me.team = t; lobby.seats.me.slot = k; pushLobby(); } else net.send('act', { pick: [t, k] }, hostId); }; h.append(b); } pitch.append(h); }
  const hd = el('div', 'row'); hd.append(el('h2', '', 'BLEUS'), el('h2', '', 'ROUGES')); hd.style.marginTop = '8px'; w.append(hd, pitch); const n = ids.length; w.append(el('p', '', n === 1 ? 'Choisis ta place sur le terrain. L\'ordinateur joue les places libres et les gardiens.' : `${n} joueurs dans le salon. L'ordinateur joue les places libres et les gardiens.`));
  const bar = el('div', 'row'); bar.style.marginTop = '12px'; bar.style.justifyContent = 'flex-start';
  if (own) { const upd = k => v => { lobby[k] = v; set(k)(v); if (k === 'size') for (const [i, s] of Object.entries(lobby.seats)) if (s.slot > capSize()) { s.slot = 0; s.team = -1; [s.team, s.slot] = freeSeat(); s.ready = i === 'me'; } pushLobby(); }; const bs = [btn('Lancer le match', startHost, undefined, 'go'), choice('Format', SIZES, () => lobby.size, upd('size')), choice('Durée', DURS, () => lobby.dur, upd('dur')), choice('Niveau', LV, () => lobby.level, upd('level'))]; bs.forEach((b, i) => b.dataset.k = 'o' + i); bar.append(...bs); }
  else { const m = lobby.seats[net?.self]; const b = btn(m?.ready ? 'Changer d\'avis' : 'Je suis prêt', () => net.send('act', { ready: !m?.ready }, hostId), undefined, m?.ready ? '' : 'go'); b.dataset.k = 'rd'; b.disabled = !m?.slot; bar.append(b, el('span', '', `${lobby.size} contre ${lobby.size}, ${lobby.dur ? lobby.dur / 60 + ' minutes' : 'premier à 3 buts'}. L'hôte lance le match.`)); }
  const q = btn('Quitter', quit); q.dataset.k = 'q'; bar.append(q); w.append(bar); show(true, w); if (foc) [...ui.querySelectorAll('[data-k]')].find(b => b.dataset.k === foc)?.focus(); ui.back = quit;
}
const EMO = ['Passe !', 'Bien joué !', 'Oh non…', 'Haha !']; function emote(i) { if (mode === 'host') emo('me', i); else if (mode === 'guest') net.send('act', { emo: i }, hostId); }
function emo(id, i) { const p = match?.ctrl.get(id); if (p === undefined || !EMO[i]) return; out.push({ k: 'emo', i: p, n: i }); }

// ---------- Boucle ----------
let last = 0, out = [], nt = 0, ctlKey = '';
function tick() { // avance le match chez l'hôte ou en solo
  const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000); last = now; if (!match || (mode === 'solo' && paused)) return; acc += dt; let n = 0;
  while (acc >= DT && n++ < 16) {
    acc -= DT; { const s = match.ball.owner, i = paused || ui.classList.contains('on') ? { mx: 0, mz: 0, b: 0 } : read(s >= 0 && you >= 0 && match.players[s].t === match.players[you].t); match.input('me', i.mx, i.mz, i.b); } match.step(); const ev = match.events.splice(0).concat(out); out = []; prevS = curS; const k = match.pack(); curS = unpack(k); curS.match = match;
    const y = match.ctrl.get('me') ?? -1; if (mode === 'host') { let key = ''; for (const [id, i] of match.ctrl) key += id + i; if (key !== ctlKey) { ctlKey = key; sendCtl(); } if (ev.length) net.send('ev', ev); if (++nt % 2 === 0 || match.cast) net.send('st', k); } you = y; for (const e of ev) onEvent(e, curS);
  } if (n >= 16) acc = 0;
}
const lerp = (a, b, u) => a + (b - a) * u, la = (a, b, u) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u;
function mix(a, b, u) { if (!a || a.size !== b.size) return b; const s = { ...b, ball: { ...b.ball }, players: b.players.map((p, i) => { const q = a.players[i], j = Math.hypot(p.x - q.x, p.z - q.z) > 3; return j ? p : { ...p, x: lerp(q.x, p.x, u), z: lerp(q.z, p.z, u), vx: lerp(q.vx, p.vx, u), vz: lerp(q.vz, p.vz, u), face: la(q.face, p.face, u), stT: q.st === p.st ? lerp(q.stT, p.stT, u) : p.stT }; }) }; if (Math.hypot(a.ball.x - b.ball.x, a.ball.z - b.ball.z) < 5) for (const k of ['x', 'y', 'z']) s.ball[k] = lerp(a.ball[k], b.ball[k], u); return s; }
function guestState(now, dt) {
  const i = paused || ui.classList.contains('on') ? { mx: 0, mz: 0, b: 0 } : read(curS && you >= 0 && curS.ball.owner >= 0 && curS.players[curS.ball.owner].t === curS.players[you].t), d = [Math.round(i.mx * 100), Math.round(i.mz * 100), i.b & 127, i.b >> 7], key = d.join(); if (key !== lastIn) { lastIn = key; net.send('in', d, hostId); }
  if (!snaps.length) return null; const T = now - off - 75; let a = snaps[0], b = snaps[snaps.length - 1]; for (let k = snaps.length - 1; k > 0; k--) if (snaps[k - 1].T <= T) { a = snaps[k - 1]; b = snaps[k]; break; }
  const s = mix(a, b, clamp((T - a.T) / (b.T - a.T || 1), 0, 1.15)), L0 = snaps[snaps.length - 1];
  // Prédiction : ton joueur répond tout de suite, puis se recale doucement sur l'hôte.
  const m = L0.players[you]; if (m && L0.phase === PH.PLAY && !L0.cast && (m.st === ST.RUN || m.st === ST.KICK) && !m.dash) {
    const sv = s.players[you], lag = clamp((rtt + 60) / 1000, 0.03, 0.3), tx = m.x + m.vx * lag, tz = m.z + m.vz * lag; if (!pred || Math.hypot(pred.x - tx, pred.z - tz) > 2.6) pred = { ...sv };
    pred.stam = m.stam; moveStep(pred, i.mx, i.mz, i.b & B.SHIELD ? -1 : i.b & B.SPRINT ? 1 : 0, L0.ball.owner === you, CHARS[m.ch].spd, Math.min(dt, 0.05)); const e = 1 - Math.exp(-5 * dt); pred.x += (tx - pred.x) * e; pred.z += (tz - pred.z) * e;
    if (s.ball.owner === you && b.ball.owner === you) { const r = 0.6; s.ball.x = lerp(s.ball.x, pred.x + Math.cos(pred.face) * r, 0.9); s.ball.z = lerp(s.ball.z, pred.z + Math.sin(pred.face) * r, 0.9); } Object.assign(sv, { x: pred.x, z: pred.z, vx: pred.vx, vz: pred.vz, face: pred.face });
  } else if (pred) { const sv = s.players[you]; if (sv) { pred.x += (sv.x - pred.x) * Math.min(1, dt * 12); pred.z += (sv.z - pred.z) * Math.min(1, dt * 12); if (Math.hypot(pred.x - sv.x, pred.z - sv.z) < 0.08) pred = null; else { sv.x = pred.x; sv.z = pred.z; } } }
  return s;
}
let rec = [], replay = null;
// Ralenti du but : chaque joueur rejoue ses propres images, rien ne passe par Internet.
function replayed(s, now) {
  if (s.phase === PH.COUNT || s.phase === PH.END) { rec = []; replay = null; return s; }
  if (!replay && (s.phase === PH.PLAY || rec.length)) { rec.push({ t: now, s: { ...s, phase: PH.PLAY } }); while (rec.length && now - rec[0].t > 3200) rec.shift(); }
  if (s.phase !== PH.GOAL) return s; const g = now - goalAt; if (!replay && g > 650 && g < 1500 && rec.length > 8) replay = { a: rec, t1: rec[rec.length - 1].t, side: Math.random() < 0.5 ? 1 : -1, g: Math.sign(s.ball.x) || 1 }; if (!replay || g < 1900 || goalAt > now) return s;
  const cut = !replay.on; replay.on = true; const a = replay.a, T = Math.max(a[0].t, replay.t1 - 2300) + (g - 1900) * 0.58; if (T > replay.t1) return s; let k = 1; while (k < a.length - 1 && a[k].t < T) k++; const r = mix(a[k - 1].s, a[k].s, clamp((T - a[k - 1].t) / (a[k].t - a[k - 1].t || 1), 0, 1)); return { ...r, cast: 0, score: s.score, time: s.time, golden: s.golden, replay: replay.g, side: replay.side, cut };
}
let goalAt = 0, rtt = 60, lastPing = 0, ft = 0, slow = 0, prevF = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (now - prevF) / 1000 || 0.016); prevF = now; if (document.hasFocus()) pollMenu(now); tick(); let s = curS;
  if (mode === 'guest') { s = guestState(now, dt) || null; if (s) curS = s; while (evQ.length && evQ[0].at <= now) { const e = evQ.shift().e; if (curS) onEvent(e, curS); } if (now - lastPing > 2000) { lastPing = now; net?.ping(hostId)?.then(v => { rtt = v; }).catch(() => { }); } $('net').textContent = snaps.length && now - snaps[snaps.length - 1].at > 1500 ? 'Connexion interrompue…' : rtt > 130 ? `Connexion lente (${Math.round(rtt)} ms)` : ''; }
  else if (mode !== 'menu' && curS) { s = mix(prevS, curS, clamp(acc / DT, 0, 1)); $('net').textContent = ''; } else if (mode === 'menu') read(false);
  if (!s) return; if (mode !== 'menu') s = replayed(s, now); document.body.classList.toggle('ral', !!s.replay); music(opt.mus && mode === 'menu'); view.render(s, mode === 'menu' ? -1 : you, mode === 'solo' && paused ? 0 : s.replay ? dt * 0.58 : dt); if (mode !== 'menu') hud(s, now, dt);
  // Baisse la qualité toute seule si l'appareil peine.
  ft += (dt - ft) * 0.03; if (!quiet && !document.hidden && mode !== 'menu' && s.phase === PH.PLAY && ft > 1 / 48) { slow += dt; if (slow > 1.5) { slow = 0; if (view.res > 0.75) view.setRes(view.res - 0.15); else if (opt.q > 0) { opt.q--; keep('q', opt.q); view.setQuality(opt.q); } } } else slow = Math.max(0, slow - dt);
}

// ---------- Affichage tête haute ----------
let mapAt = 0, mapG = null, tags = {}, emos = {}; const txt = (i, v) => { const e = $(i); if (e.textContent !== String(v)) e.textContent = v; };
function hud(s, now, dt) {
  const b = s.ball; txt('clock', s.golden ? 'OR' : `${Math.floor(s.time / 60)}:${String(s.time % 60).padStart(2, '0')}`); $('clock').classList.toggle('or', s.golden); txt('s0', s.score[0]); txt('s1', s.score[1]); excite(s.phase === PH.GOAL ? 0.9 : s.phase === PH.END ? 0.6 : clamp((Math.abs(b.x) - 8) / 22, 0, 0.45));
  const me = s.players[you], fin = s.phase === PH.END; $('pow').hidden = $('sty').hidden = !me || fin; $('map').hidden = $('tags').hidden = fin;
  if (me) { const c = CHARS[me.ch], w = $('pow'); w.style.setProperty('--a', c.col); txt('pn', c.name.toUpperCase()); txt('pp', Math.floor(me.pow * 100) + ' %'); $('pb').style.width = me.pow * 100 + '%'; $('sb').style.width = me.stam * 100 + '%'; w.classList.toggle('ok', me.pow >= 1); $('ph').hidden = me.pow < 1; txt('ph', `${c.pow} : ${pad ? padName(3) : 'Espace'}`); }
  const ch = $('chg'), act = me && me.charge >= 0 && s.phase === PH.PLAY; ch.hidden = !act; if (act) { const [x, y] = view.project(me.x, 0, me.z); ch.style.translate = `${x}px ${y + 12}px`; ch.firstChild.style.width = me.charge * 100 + '%'; }
  const du = $('duel'), dOn = s.cast && b.owner === you && !duelHit; du.hidden = !dOn; if (dOn) du.lastChild.style.left = `calc(${(0.5 + 0.5 * Math.sin((s.cast - 100) / 900 * 9 - 1.57)) * 100}% - 3px)`;
  for (const i in tags) if (!names[i] && !emos[i]) { tags[i].remove(); delete tags[i]; }
  for (const i of new Set([...Object.keys(names), ...Object.keys(emos)])) { const p = s.players[i]; if (!p) continue; const t = tags[i] || (tags[i] = $('tags').appendChild(el('span'))), [x, y, v] = view.project(p.x, 2.15, p.z); if (t.textContent !== (names[i] || '')) t.textContent = names[i] || ''; t.style.color = +i === you ? '#ffd23a' : p.t ? '#ffb0b0' : '#b5d4ff'; t.style.translate = `${x}px ${y - (+i === you ? 18 : 0)}px`; t.hidden = !v; if (emos[i] && now > emos[i].t) delete emos[i]; t.classList.toggle('em', !!emos[i]); if (emos[i]) t.dataset.e = emos[i].x; }
  $('cb').style.width = clamp(combo -= dt / 3.4, 0, 1) * 100 + '%';
  if (now - mapAt < 30) return; mapAt = now; const g = mapG ||= $('map').getContext('2d'), X = x => 160 + x / L * 148, Z = z => 100 + z / W * 90; g.clearRect(0, 0, 320, 200); g.strokeStyle = '#ffffffb0'; g.lineWidth = 2; g.strokeRect(12, 10, 296, 180); g.beginPath(); g.moveTo(160, 10); g.lineTo(160, 190); g.stroke();
  for (const p of s.players) { g.fillStyle = p.i === you ? '#ffd23a' : p.t ? '#ff4a4a' : '#3f9bff'; g.beginPath(); g.arc(X(p.x), Z(p.z), p.i === you ? 9 : 7, 0, 7); g.fill(); if (names[p.i] && p.i !== you) { g.strokeStyle = '#fff'; g.stroke(); } } g.fillStyle = '#fff'; g.beginPath(); g.arc(X(b.x), Z(b.z), 4.5, 0, 7); g.fill();
}
// Rappel des touches pendant les premières secondes des trois premiers matchs
function tips() { const n = mem('tips', 0); $('tips').hidden = n >= 3; if (n >= 3) return; keep('tips', n + 1); const k = mob ? ['Rond de gauche : courir, à fond pour sprinter', 'Tir : maintenir pour charger, ou tacler sans ballon'] : pad ? [`${padName(0)} passe`, `${padName(2)} tir, à maintenir`, `${padName(1)} lob, ou tacle sans ballon`, `${padName(3)} pouvoir`, 'R2 sprint'] : ['ZQSD courir, Maj sprinter', 'J passe', 'K tir, à maintenir, ou tacle sans ballon', 'L lob', 'Espace pouvoir']; $('tips').replaceChildren(...k.map(t => el('span', '', t))); clearTimeout(tips.t); tips.t = setTimeout(() => { $('tips').hidden = true; }, 11000); }
let combo = 0, duelHit = false;
function feed(t) { const d = el('div', '', t); $('feed').append(d); setTimeout(() => d.remove(), 5000); while ($('feed').children.length > 4) $('feed').firstChild.remove(); if ($('hud').hidden) toast(t); }
const who = i => names[i] ? `${CHARS[i % curS.size].name} (${names[i]})` : CHARS[i % curS.size].name;
function onEvent(e, s) {
  view.event(e, s); const mine = e.i === you;
  switch (e.k) {
    case 'beep': sfx.beep(); big(e.n, '', 800); break; case 'whistle': sfx.whistle(1); big('JOUEZ !', '', 800); break; case 'count': break;
    case 'kick': sfx.kick(e.v); break; case 'touch': case 'swing': sfx.kick(0.3); break; case 'block': case 'blast': sfx.tackle(); break; case 'bounce': sfx.bounce(e.v); break; case 'wall': sfx.wall(e.v); break; case 'post': sfx.post(); sfx.ooh(); feed('Poteau !'); break; case 'slide': sfx.slide(); break; case 'tackle': sfx.tackle(); if (mine || e.j === you) rumble(180, 0.7); break; case 'steal': sfx.kick(0.35); break; case 'dive': break; case 'save': sfx.save(); sfx.ooh(); break;
    case 'shot': if (mine) rumble(e.type >= 4 ? 450 : 90, e.type >= 4 ? 1 : 0.5); if (e.type >= 4) { sfx.shot(1.2); if (e.type === 4) sfx.roar(); else sfx.power(e.type === 5 ? 3 : e.type === 6 ? 2 : 4); } else sfx.shot(e.v); break;
    case 'power': duelHit = false; sfx.power(e.ch); big(CHARS[e.ch].pow.toUpperCase(), mine ? (mob ? 'Touche Tir dans le vert' : `${pad ? padName(3) : 'Espace'} dans le vert`) : '', 1500); break; case 'wave': sfx.power(e.ch); break; case 'dash': sfx.power(e.ch); break; case 'duel': if (mine) { duelHit = true; if (e.ok) { sfx.style(5); big('PARFAIT', '', 700); } } break;
    case 'style': if (mine) { $('combo').hidden = false; txt('cx', 'x' + String(e.mul).replace('.', ',')); txt('cp', e.pend); txt('cl', `${e.label} +${e.g}`); combo = 1; sfx.style(e.mul); } break; case 'bank': if (mine) { txt('stN', e.tot); $('combo').hidden = true; txt('cl', ''); } break; case 'lost': if (mine) { $('combo').hidden = true; txt('cl', ''); } break; case 'switch': break;
    case 'golden': sfx.whistle(2); big('BUT EN OR', 'Le prochain but gagne', 2200); break; case 'emo': emos[e.i] = { x: EMO[e.n], t: performance.now() + 2500 }; sfx.ui(); break; case 'trick': sfx.slide(); break;
    case 'goal': goalAt = performance.now(); rumble(500, 1); sfx.goal(); big(e.own ? 'CONTRE SON CAMP' : 'BUT !', `${e.own ? 'But' : who(e.i)} pour les ${TEAM[e.t]}${e.km > 90 ? ', ' + e.km + ' km/h' : ''}`, 3000); if (e.as >= 0) feed('Passe de ' + who(e.as)); break;
    case 'end': sfx.whistle(3); if (mode !== 'guest' && match) { const st = match.stats, d = { k: 'res', score: match.score, stats: st, goals: match.goals, best: match.style.reduce((a, x, i) => x.pts > (a ? a[1] : 0) ? [i, x.pts] : a, null) }; out.push(d); } break; case 'res': setTimeout(() => { if (curS?.phase === PH.END && mode !== 'menu') endScreen(e); }, 2200); { const w = e.score[0] === e.score[1] ? -1 : e.score[0] > e.score[1] ? 0 : 1, m = s.players[you]; big(!m ? `Victoire des ${TEAM[w]}` : m.t === w ? 'VICTOIRE !' : 'DÉFAITE', `${e.score[0]} à ${e.score[1]}`, 2100); } break;
  }
}
function endScreen(e) {
  const me = curS.players[you], w = e.score[0] > e.score[1] ? 0 : 1, r = el('div', 'end'), t = el('div', 'st'), P = Math.round(e.stats[0].poss / ((e.stats[0].poss + e.stats[1].poss) || 1) * 100);
  r.append(el('h1', '', !me ? `Victoire des ${TEAM[w]}` : me.t === w ? 'Victoire !' : 'Défaite'));
  for (const [n, a, b, u = ''] of [['Buts', ...e.score], ['Tirs', e.stats[0].shots, e.stats[1].shots], ['Arrêts', e.stats[0].saves, e.stats[1].saves], ['Passes', e.stats[0].passes, e.stats[1].passes], ['Possession', P, 100 - P, ' %'], ['Tir le plus fort', e.stats[0].max, e.stats[1].max, ' km/h']]) { const d = el('div'), q = el('u'); q.style.width = (a + b ? a / (a + b) * 100 : 50) + '%'; d.append(q); const A = el('b', '', a + u.replace(' km/h', '')), C = el('b', '', b + u.replace(' km/h', '')); for (const x of [A, C]) x.style.gridRow = 'span 2'; const N = el('span', '', n + (u === ' km/h' ? ' (km/h)' : '')); t.append(A, N, C, d); }
  r.append(t); if (e.best) r.append(el('p', '', `Le plus de style : ${who(e.best[0])}, ${e.best[1]} points`)); const m = el('div', 'menu'); if (mode === 'solo') m.append(btn('Revanche', startSolo, undefined, 'go'), btn('Retour au menu', quit)); else if (mode === 'host') m.append(btn('Revanche', startHost, undefined, 'go'), btn('Retour au salon', backToLobby)); else { m.append(btn('Quitter', quit)); r.append(el('p', '', 'L\'hôte peut lancer la revanche.')); } r.append(m); show(false, r); ui.back = null;
}

// ---------- Écran tactile ----------
{ const j = $('joy'); let id = null, x0, y0; j.onpointerdown = e => { id = e.pointerId; j.setPointerCapture(id); x0 = e.clientX; y0 = e.clientY - j.getBoundingClientRect().top; for (const [k, v] of [['--x', x0], ['--y', y0], ['--u', x0], ['--v', y0]]) j.style.setProperty(k, v + 'px'); }; j.onpointermove = e => { if (e.pointerId !== id) return; let x = (e.clientX - x0) / 58, y = (e.clientY - j.getBoundingClientRect().top - y0) / 58; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } touch.mx = m < 0.15 ? 0 : x; touch.mz = m < 0.15 ? 0 : y; j.style.setProperty('--u', x0 + x * 58 + 'px'); j.style.setProperty('--v', y0 + y * 58 + 'px'); }; j.onpointerup = j.onpointercancel = () => { id = null; touch.mx = touch.mz = 0; for (const k of ['--x', '--y', '--u', '--v']) j.style.removeProperty(k); };
  for (const b of document.querySelectorAll('#btns button')) { const v = +b.dataset.b; b.onpointerdown = e => { e.preventDefault(); touch.b |= v; b.classList.add('on'); b.setPointerCapture(e.pointerId); }; b.onpointerup = b.onpointercancel = () => { touch.b &= ~v; b.classList.remove('on'); }; } $('tpause').onclick = pause; }
// Onglet caché : pause en solo seulement. En ligne, le match doit continuer pour les autres.
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'solo' && !paused && curS?.phase !== PH.END) pause(); });
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('beforeunload', () => net?.close());
if (new URLSearchParams(location.search).has('essai') || SOLO) window.__foot = { get s() { return curS; }, get you() { return you; }, get match() { return match; }, get view() { return view; }, get mode() { return mode; }, get lobby() { return lobby; }, get snaps() { return snaps.length; }, get rtt() { return rtt; }, get ft() { return ft; } };
