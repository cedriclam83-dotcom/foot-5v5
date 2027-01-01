// Moteur du match : règles, ballon, joueurs, ordinateur. Aucun affichage ici.
// L'hôte (ou le joueur seul) fait tourner ce code ; les invités reçoivent l'état.
export const L = 21, W = 13, GW = 2, GH = 2.2, GD = 1.5, BR = 0.16;
export const DT = 1 / 60;
export const B = { SPRINT: 1, PASS: 2, SHOOT: 4, LOB: 8, POWER: 16, TRICK: 32, SWITCH: 64, SHIELD: 128, HOOK: 256 };
export const ST = { RUN: 0, KICK: 1, SLIDE: 2, STUN: 3, DIVE: 4, CHEER: 5, SAD: 6, TRICK: 7, VOLLEY: 8, HOLD: 9, CAST: 10 };
export const PH = { COUNT: 0, PLAY: 1, GOAL: 2, END: 3 };
export const CHARS = [
  { id: 'gk', name: 'Gardien', role: 'ordinateur', col: '#f2c230', spd: 1, shot: 1 },
  { id: 'magma', name: 'Magma', role: 'Buteur', col: '#ff7a1f', spd: 1, shot: 1.1, pow: 'Tir du dragon', cast: 0.85, pv: 1.38 },
  { id: 'granit', name: 'Granit', role: 'Défenseur', col: '#58f0a0', spd: 0.96, shot: 1.05, pow: 'Séisme', cast: 0.62, pv: 1.28 },
  { id: 'volt', name: 'Volt', role: 'Ailier', col: '#ffe03a', spd: 1.04, shot: 1, pow: 'Foudre', cast: 1.05, pv: 1.6 },
  { id: 'nova', name: 'Nova', role: 'Milieu', col: '#b07cff', spd: 1.06, shot: 0.97, pow: 'Comète', cast: 1, pv: 1.22 },
];
export const LEVELS = [
  { name: 'Facile', spd: 0.88, think: 0.42, err: 1.5, press: 0.9, gk: 0.75, steal: 0.55, pow: 0.15 },
  { name: 'Normal', spd: 0.96, think: 0.26, err: 1.0, press: 1.5, gk: 1, steal: 1, pow: 0.4 },
  { name: 'Difficile', spd: 1.02, think: 0.15, err: 0.6, press: 2.6, gk: 1.18, steal: 1.5, pow: 0.9 },
];
// Mode club : niveau fixe des coéquipiers joués par l'ordinateur, et ce que rapporte chaque point d'attribut du joueur.
export const MATE = { spd: 0.94, think: 0.3, err: 1.15, press: 1.2, gk: 0.92, steal: 0.8, pow: 0.35 };
export const bonusDe = a => a ? { v: 1 + 0.008 * a.v, t: 1 + 0.012 * a.t, d: 1 + 0.04 * a.d, e: 1 - 0.04 * a.e, p: 1 + 0.05 * a.p } : null;
const passe = p => p.tour > 0 && p.tour < 4 && p.tcd > 0.2; // en train de contourner un défenseur après un sombrero ou un petit pont
const G = 13, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Déplacement d'un joueur ; partagé avec les invités, qui prédisent leur propre joueur.
export function moveStep(p, mx, mz, sprint, hasBall, mul, dt) {
  const m = hyp(mx, mz); if (m > 1) { mx /= m; mz /= m; }
  const run = sprint > 0 && p.stam > 0.02 && m > 0.3;
  let v = (sprint < 0 ? 2.9 : run ? 6.95 : 4.8) * mul * (hasBall && sprint >= 0 ? 0.92 : 1);
  const ax = mx * v - p.vx, az = mz * v - p.vz, al = hyp(ax, az), max = (m > 0.1 ? 34 : 26) * dt;
  const k = al > max ? max / al : 1;
  p.vx += ax * k; p.vz += az * k;
  p.stam = clamp(p.stam + (run ? -0.13 * (p.eco || 1) : 0.1) * dt, 0, 1);
  if (m > 0.15) p.face = wrap(p.face + clamp(wrap(Math.atan2(mz, mx) - p.face), -14 * dt, 14 * dt));
  p.x = clamp(p.x + p.vx * dt, -L + 0.35, L - 0.35);
  p.z = clamp(p.z + p.vz * dt, -W + 0.35, W - 0.35);
}

export class Match {
  // humans : [{pid, team, slot}] avec slot de 1 à size-1 (0 = gardien, toujours l'ordinateur)
  constructor({ size = 5, duration = 180, level = 1, humans = [], allowSwitch = true, controlMode = "manual", rnd = Math.random, mode = duration ? 0 : 1, mate = null, atts = null }) { // mode, comme sur PC : 0 au temps, 1 premier à trois, 2 entraînement
    this.size = size; this.duration = duration; this.mode = mode; this.clock = 0; this.lv = typeof level === 'object' ? level : LEVELS[level]; this.mate = mate; this.atts = atts || {}; this.rnd = rnd; this.allowSwitch = allowSwitch && controlMode !== "individual"; this.controlMode = controlMode; this.teamControllers = new Set(humans.filter(h=>h.control==='team').map(h=>h.pid));
    this.players = []; this.inputs = new Map(); this.ctrl = new Map(); this.prev = new Map();
    for (let t = 0; t < 2; t++) for (let s = 0; s < size; s++)
      this.players.push({
        i: t * size + s, t, s, ch: s, x: 0, z: 0, vx: 0, vz: 0, face: t ? Math.PI : 0, st: 0, stT: 0, stam: 1, pow: 0.15, aura: 0, slow: 0, dash: 0,
        cd: 0, tcd: 0, charge: -1, human: null, off: mode === 2 && t === 1 && s > 0, think: 0, ax: 0, az: 0, asp: false, call: 0, hold: 0, run: this.rnd() * 9, tx: 0, tz: 0, lock: 0
      });
    this.ball = { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, owner: -1, last: -1, kicker: -1, to: -1, type: 0, shotT: 0, passFrom: -1 };
    this.score = [0, 0]; this.time = duration; this.golden = false; this.tick = 0; this.events = [];
    this.stats = [0, 1].map(() => ({ shots: 0, saves: 0, passes: 0, poss: 0, max: 0 }));
    this.cast = null; this.style = this.players.map(() => ({ pts: 0, pend: 0, mul: 1, t: 0, rep: {} })); this.goals = [];
    for (const h of humans) this.addHuman(h.pid, h.team, h.slot);
    this.led = [0, 1].map(t => this.players.some(p => p.t === t && p.human));
    for (const p of this.players) if (this.led[p.t]) p.pow = 0.5;
    this.kickoff(mode === 2 || this.rnd() < 0.5 ? 0 : 1);
  }
  ev(k, o = {}) { this.events.push({ k, ...o }); }
  addHuman(pid, team, slot) {
    const p = this.players[team * this.size + slot]; if (!pid || this.ctrl.has(pid) || (team !== 0 && team !== 1) || !Number.isInteger(slot) || slot < 1 || slot >= this.size || !p || p.human) return false;
    p.human = pid; this.ctrl.set(pid, p.i); return true;
  }
  removeHuman(pid) {
    const i = this.ctrl.get(pid); if (i === undefined) return;
    this.players[i].human = null; this.players[i].charge = -1; this.ctrl.delete(pid); this.teamControllers.delete(pid); this.inputs.delete(pid); this.prev.delete(pid);
  }
  input(pid, mx, mz, b) {
    if (!this.ctrl.has(pid)) return;
    const o = this.inputs.get(pid) || { mx: 0, mz: 0, b: 0, press: 0 };
    o.press |= b & ~o.b; o.rel = (o.rel || 0) | (o.b & ~b); o.mx = mx; o.mz = mz; o.b = b; this.inputs.set(pid, o);
  }
  alone(team) { let n = 0; for (const p of this.players) if (p.t === team && p.human) n++; return n === 1; }
  canSwitch(pid) { return this.allowSwitch && (this.controlMode !== "mixed" || this.teamControllers.has(pid)); }
  teamDriver(t) { if((this.controlMode!=="team" && this.controlMode!=="mixed")||!this.alone(t))return null; return this.players.find(p=>p.t===t&&p.human&&this.canSwitch(p.human))||null; }
  switchTo(pid, i, keeper = false) {
    const a = this.players[this.ctrl.get(pid)], b = this.players[i];
    if (!this.canSwitch(pid) || !a || a.human !== pid || !b || b === a || b.t !== a.t || b.human || (b.s === 0 && !keeper)) return;
    a.human = null; a.charge = -1; a.think = 0; a.gkRush=false; a.powerHeld=0; b.human = pid; b.charge = -1; this.ctrl.set(pid, i); this.ev('switch', { i });
    const o = this.inputs.get(pid); if (o) o.press = o.rel = 0; // l'appui qui change de joueur ne vaut qu'une fois : le nouveau joueur ne le rejoue pas
  }
  // Solo equipe : comme Donne() dans FootMatch.cpp. Les autres modes restent fixes.
  followTeam(p) {
    if(!p||p.human||p.off||(!p.s&&this.ball.owner!==p.i))return;
    const h=this.teamDriver(p.t); if(h)this.switchTo(h.human,p.i,!p.s);
  }
  returnField(p, target=null) {if(!p.human||!this.canSwitch(p.human))return;const q=target?.s&&target.t===p.t?target:this.players.filter(x=>x.t===p.t&&x.s&&!x.human&&!x.off).sort((a,b)=>hyp(a.x-this.ball.x,a.z-this.ball.z)-hyp(b.x-this.ball.x,b.z-this.ball.z))[0];if(q)this.switchTo(p.human,q.i);}

  dir(t) { return t ? -1 : 1; }
  home(p) { // place de départ
    const d = this.dir(p.t), H = [[-19.9, 0], [-3.4, 0], [-11.5, 0], [-6, 7.5], [-6, -7.5]];
    return [H[p.s][0] * d, H[p.s][1] * (p.t ? -1 : 1)];
  }
  kickoff(team) {
    this.phase = PH.COUNT; this.phT = 3.2; this.ko = team;
    for (const p of this.players) {
      const [x, z] = this.home(p);
      Object.assign(p, { x, z, vx: 0, vz: 0, face: p.t ? Math.PI : 0, st: 0, stT: 0, aura: 0, slow: 0, dash: 0, shield: false, cd: 0, tcd: 0, charge: -1, hold: 0, lock: 0, call: 0, keeperFeet:false, gkRush:false, powerHeld:0 });
    }
    for (const p of this.players) if (p.off) { p.x = p.s * 3 - 6; p.z = -30; } // entraînement : les adversaires de champ attendent hors du stade
    const k = this.players[team * this.size + 1]; k.x = -0.75 * this.dir(team); k.z = 0;
    Object.assign(this.ball, { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, owner: k.i, last: k.i, kicker: -1, to: -1, type: 0, shotT: 0, passFrom: -1 });
    this.followTeam(k);
    this.ev('count');
  }
  addStyle(p, label, pts) { // enchaînement : +0,25 par geste, x3 au plus ; un geste répété rapporte moins
    const s = this.style[p.i]; s.mul = s.t > 0 ? Math.min(s.mul + 0.25, 3) : 1; if (s.t <= 0) s.rep = {}; s.t = 3.4;
    const n = s.rep[label] = (s.rep[label] || 0) + 1, g = Math.round(pts * [1, 0.6, 0.35, 0.2][Math.min(n, 4) - 1]); s.pend += g;
    this.gain(p, g / (this.led[p.t] ? 1200 : 1800)); this.ev('style', { i: p.i, label, g, mul: s.mul, pend: Math.round(s.pend * s.mul), tot: s.pts });
  }
  bank(i, x = 1) { const s = this.style[i]; if (s.pend) { s.pts += Math.round(s.pend * s.mul * x); this.ev('bank', { i, tot: s.pts }); } s.pend = 0; s.t = 0; s.mul = 1; }
  gain(p, v) { if (p.s) p.pow = Math.min(1, p.pow + v * (this.bonus(p)?.p || 1)); }
  // Niveau de l'ordinateur pour ce joueur (les coéquipiers du club ont le leur), et attributs du joueur humain en match de club.
  lvl(p) { return this.mate && p.t === 0 ? this.mate : this.lv; }
  bonus(p) { return p.human ? this.atts[p.human] : null; }
  set(p, st, t) { p.st = st; p.stT = t; }
  free(p) { return p.st === ST.RUN || p.st === ST.KICK || p.st === ST.HOLD; }

  step() {
    this.tick++; const b = this.ball; this.scale = this.cast ? 0.36 : 1; const dt = DT * this.scale;
    if (this.phase === PH.COUNT) {
      const o = this.phT; this.phT -= dt;
      if (Math.ceil(o) !== Math.ceil(this.phT) && this.phT > 0 && this.phT <= 3) this.ev('beep', { n: Math.ceil(this.phT) });
      if (this.phT <= 0) { this.phase = PH.PLAY; this.ev('whistle'); }
      for (const o of this.inputs.values()) o.press = o.rel = 0;
      return;
    }
    if (this.phase === PH.END) { this.anim(dt); return; }
    if (this.phase === PH.GOAL) {
      this.phT -= dt; this.anim(dt); this.ballFree(dt);
      for (const o of this.inputs.values()) o.press = o.rel = 0;
      if (this.phT <= 0) (this.mode ? this.mode === 1 && Math.max(...this.score) >= 3 : this.golden || this.time <= 0 && this.score[0] !== this.score[1]) ? this.finish() : this.kickoff(this.mode === 2 ? 0 : 1 - this.lastGoal);
      return;
    }
    this.clock += dt; if (this.mode === 2) for (const p of this.players) if (!p.t && p.s) p.pow = 1;
    if (!this.mode) this.time -= dt;
    if (!this.mode && this.time <= 0 && !this.golden && b.shotT <= 0) {
      if (this.score[0] === this.score[1]) { this.golden = true; this.ev('golden'); } else return this.finish();
    }
    if (b.owner >= 0) this.stats[this.players[b.owner].t].poss += dt;
    this.style.forEach((s, i) => { if (s.t > 0 && (s.t -= dt) <= 0) this.bank(i); }); if (this.cast) this.castStep(dt);
    this.plan();
    for (const p of this.players) if (!p.off) this.stepPlayer(p, dt);
    this.separate();
    if (b.owner >= 0) this.dribble(dt); else this.ballFree(dt);
    if (this.phase === PH.PLAY && b.owner < 0) this.capture();
    for (const o of this.inputs.values()) o.press = o.rel = 0;
  }
  anim(dt) {
    for (const p of this.players) {
      if (p.off) continue; p.stT += dt; p.vx *= 0.9; p.vz *= 0.9;
      if (p.st === ST.CHEER && this.phase === PH.GOAL && p.i === this.scorer) {
        const tx = this.dir(p.t) * 16, tz = (p.z >= 0 ? 1 : -1) * 9.5, d = hyp(tx - p.x, tz - p.z);
        if (d > 1) { p.vx = (tx - p.x) / d * 6; p.vz = (tz - p.z) / d * 6; p.face = Math.atan2(p.vz, p.vx); }
      }
      p.x = clamp(p.x + p.vx * dt, -L + 0.4, L - 0.4); p.z = clamp(p.z + p.vz * dt, -W + 0.4, W - 0.4);
    }
  }
  finish() {
    this.phase = PH.END; this.phT = 0; this.ball.owner = -1;
    const w = this.score[0] === this.score[1] ? -1 : this.score[0] > this.score[1] ? 0 : 1;
    for (const p of this.players) { p.charge = -1; this.set(p, p.t === w ? ST.CHEER : ST.SAD, 0); }
    this.ev('end', { w });
  }

  stepPlayer(p, dt) {
    const b = this.ball, has = b.owner === p.i, lv = p.human ? null : this.lvl(p), bo = this.bonus(p); p.eco = bo?.e || 1;
    p.cd -= dt; p.tcd -= dt; p.slow -= dt; p.call -= dt; p.lock -= dt;
    if (p.s) p.pow = Math.min(1, p.pow + dt * (this.led[p.t] ? 0.016 : 0.011));
    if (p.aura > 0) { p.aura -= dt; this.auraStep(p, dt); }
    if (p.st !== ST.RUN) { p.stT -= dt; if (p.stT <= 0) { if (p.st === ST.SLIDE) p.cd = Math.max(p.cd, 0.25); p.st = ST.RUN; p.stT = 0; } }
    const mul = CHARS[p.ch].spd * (lv ? (p.s ? lv.spd : 1) : 1) * (p.slow > 0 ? 0.42 : 1) * (bo?.v || 1);
    if (p.dash > 0) return this.dashStep(p, dt);
    if (this.cast && this.cast.i === p.i) { p.st = ST.CAST; p.stT = 0.1; p.vx *= 0.97; p.vz *= 0.97; return this.slideMove(p, dt); }
    if (p.st === ST.STUN || p.st === ST.CAST) { p.vx *= 0.86; p.vz *= 0.86; p.charge = -1; return this.slideMove(p, dt); }
    if (p.st === ST.SLIDE) { const k = p.stT > 0.25 ? 1 : 0.88; p.vx *= k; p.vz *= k; this.slideMove(p, dt); return this.slideHit(p); }
    if (p.st === ST.DIVE) { if (p.stT < 0.45) { p.vx *= 0.8; p.vz *= 0.8; } return this.slideMove(p, dt); }
    if (p.st === ST.TRICK && p.tour > 0 && p.tour < 4) return this.slideMove(p, dt); // le ballon est en l'air : le joueur garde son élan
    if (p.st === ST.TRICK) { const v = 7.4 * mul; p.vx = Math.cos(p.face) * v; p.vz = Math.sin(p.face) * v; return this.slideMove(p, dt); }
    if (p.st === ST.VOLLEY) { p.vx *= 0.93; p.vz *= 0.93; return this.slideMove(p, dt); }
    if (p.s === 0) return this.keeper(p, dt);
    if (p.human) {
      const o = this.inputs.get(p.human) || { mx: 0, mz: 0, b: 0, press: 0, rel: 0 };
      moveStep(p, o.mx, o.mz, o.b & B.SHIELD ? -1 : o.b & B.SPRINT ? 1 : 0, has, mul * (p.charge > 0.25 && has ? 0.72 : 1), dt);
      this.human(p, o, has, dt);
    } else {
      p.think -= dt;
      if (p.think <= 0) { p.think = lv.think * (0.7 + this.rnd() * 0.6); this.brain(p, has); }
      else if (!has) this.chase(p);
      moveStep(p, p.ax, p.az, p.asp ? 1 : 0, b.owner === p.i, mul, dt);
    }
  }
  slideMove(p, dt) { p.x = clamp(p.x + p.vx * dt, -L + 0.35, L - 0.35); p.z = clamp(p.z + p.vz * dt, -W + 0.35, W - 0.35); }

  human(p, o, has, dt) {
    const b = this.ball, pr = o.press || 0, aim = hyp(o.mx, o.mz) > 0.25 ? Math.atan2(o.mz, o.mx) : p.face;
    const near = b.owner < 0 && hyp(b.x - p.x, b.z - p.z) < 2 && b.y < 2.6;
    const mate = b.owner >= 0 && this.players[b.owner].t === p.t; p.shield = !!(o.b & B.SHIELD);
    const team=this.teamDriver(p.t), ours=mate||(b.to>=0&&this.players[b.to]?.t===p.t);
    if(team===p&&!ours){ if(o.b&B.POWER){p.powerHeld=(p.powerHeld||0)+dt;p.gkRush=p.powerHeld>=0.2;}else{if(p.powerHeld>0&&p.powerHeld<0.2)this.power(p);p.powerHeld=0;p.gkRush=false;} } else {p.gkRush=false;p.powerHeld=0;if(pr&B.POWER)this.power(p);}
    if (p.shield && has && pr & (B.TRICK | B.HOOK) && this.envole(p, aim, !!(pr & B.HOOK))) return;
    if (pr & B.TRICK) this.trick(p, aim);
    if (pr & B.HOOK) this.trick(p, aim, true);
    if (this.canSwitch(p.human) && pr & B.SWITCH && !has) return this.nextPlayer(p);
    if (pr & B.SHOOT) {
      if (has || near || mate || b.to === p.i) p.charge = 0; else { this.slide(p, aim); return; }
    }
    if (p.charge >= 0) {
      p.charge = Math.min(1, p.charge + dt / 0.75);
      if (o.rel & B.SHOOT || !(o.b & B.SHOOT)) {
        const c = p.charge; 
        if (has) { p.charge = -1; this.shoot(p, c, o.mz, aim); return; }
        if (near) { p.charge = -1; this.volley(p, c, o.mz); return; }
        p.charge = -1;
      }
    }
    if (pr & (B.PASS | B.LOB)) {
      if (has || (near && b.cdv !== p.i && p.cd <= 0)) { const to = this.passTarget(p, aim); this.pass(p, to, !!(pr & B.LOB), aim, !!(o.b & B.SWITCH)); }
      else if (mate) { p.call = 1.2; this.ev('call', { i: p.i }); }
      else if (pr & B.LOB) this.poke(p);
    }
  }
  nextPlayer(p) {
    const b = this.ball; if (this.alone(p.t)) {{
        let best = null, bd = 1e9;
        for (const q of this.players) if (q.t === p.t && q.s && q !== p) { const d = hyp(q.x - b.x, q.z - b.z) + (this.dir(p.t) * (q.x - b.x) > 0 ? 3 : 0); if (d < bd) { bd = d; best = q; } }
        if (best) this.switchTo(p.human, best.i);
      }
    }
  }
  poke(p) { // tacle debout
    const b = this.ball; if (!this.free(p) || p.cd > 0) return; p.cd = 0.55; this.set(p, ST.KICK, 0.3); this.ev('swing', { i: p.i });
    if (b.owner < 0 || hyp(b.x - p.x, b.z - p.z) > 1.45) return; const q = this.players[b.owner];
    if (q.t === p.t || !q.s || q.st === ST.TRICK || this.rnd() < (q.shield ? 0.65 : 0.25)) return;
    b.owner = -1; q.cd = 0.7; this.take(p); p.cd = 0; this.ev('steal', { i: p.i }); this.addStyle(p, 'Récupération', 35);
  }
  trick(p, a, hook) { // roulette : tourne sur place et repart ; crochet : coupe sur le côté
    if (!this.free(p) || p.tcd > 0 || p.stam < 0.1 || this.ball.owner !== p.i) return;
    if (hook) { const s = Math.sin(wrap(a - p.face)) >= 0 ? 1 : -1; a = Math.abs(wrap(a - p.face)) > 0.5 ? a : p.face + s * 1.1; }
    p.face = wrap(a); p.stam -= 0.1; p.tcd = hook ? 0.7 : 1; p.hook = hook; p.tour = 0; this.set(p, ST.TRICK, hook ? 0.22 : 0.36); this.ev('trick', { i: p.i, hook: !!hook });
    for (const q of this.players) if (q.t !== p.t && hyp(q.x - p.x, q.z - p.z) < 2.3) { this.addStyle(p, hook ? 'Crochet' : 'Roulette', hook ? 60 : 110); q.cd = Math.max(q.cd, 0.45); break; }
  }
  // Gestes du jeu PC où le ballon quitte le pied, avec « protéger » tenu. Crochet : sombrero vers l'avant, élastico sur le côté. Roulette : petit pont face à un défenseur, sinon rainbow flick.
  envole(p, a, haut) {
    if (!this.free(p) || p.tcd > 0 || p.stam < 0.1) return false; const r = wrap(a - p.face); if (Math.cos(r) < -0.6) return false;
    let d = null, bd = 2.3; for (const q of this.players) if (q.t !== p.t && q.s && !q.off) { const D = hyp(q.x - p.x, q.z - p.z); if (D < bd) { bd = D; d = q; } }
    if (haut && Math.abs(Math.sin(r)) > 0.55) { this.trick(p, a, true); p.tour = 4; if (d) { this.set(d, ST.STUN, 0.55); d.cd = Math.max(d.cd, 0.8); } this.addStyle(p, 'Élastico', d ? 260 : 85); return true; }
    p.face = a; const c = Math.cos(a), s = Math.sin(a); if (d && ((d.x - p.x) * c + (d.z - p.z) * s) / (bd || 1) < 0.6) d = null;
    const g = haut ? 1 : d ? 2 : 3, vit = Math.max(0, p.vx * c + p.vz * s), v = g === 1 ? clamp(Math.max(vit, 4.4), 4.4, 6.6) : g === 2 ? 9.5 : clamp(Math.max(vit, 5.2), 5.2, 6.8);
    this.release(p, c * v, g === 1 ? 7.4 : g === 3 ? 7.1 : 0, s * v); this.ball.to = p.i; p.cd = g === 2 ? 0.2 : 0.42; p.stam -= 0.1; p.tcd = 1.2; p.hook = true; p.tour = g; p.charge = -1; this.set(p, ST.TRICK, 0.3);
    if (d) { this.set(d, ST.STUN, g === 1 ? 0.75 : 0.6); d.cd = Math.max(d.cd, g === 1 ? 1.3 : 0.85); } this.ev('trick', { i: p.i, hook: true, tour: g }); this.addStyle(p, ['', 'Sombrero', 'Petit pont', 'Rainbow flick'][g], g === 3 ? 200 : d ? g === 1 ? 300 : 220 : 60); return true;
  }
  slide(p, a) {
    if (!this.free(p) || p.cd > 0) return;
    p.face = a; p.vx = Math.cos(a) * 10.2; p.vz = Math.sin(a) * 10.2; p.hit = false; this.set(p, ST.SLIDE, 0.55); this.ev('slide', { i: p.i });
  }
  slideHit(p) {
    const b = this.ball; if (p.hit || p.stT < 0.16) return;
    const fx = p.x + Math.cos(p.face) * 0.6, fz = p.z + Math.sin(p.face) * 0.6, R = p.ch === 2 ? 1.15 : 0.95;
    if (b.owner >= 0) {
      const q = this.players[b.owner]; if (q.t === p.t || q.s === 0) return;
      if (hyp(b.x - fx, b.z - fz) < R || hyp(q.x - fx, q.z - fz) < R * 0.75) {
        if (q.st === ST.TRICK) { p.hit = true; this.addStyle(q, 'Tacle évité', 90); return; }
        p.hit = true; this.set(q, ST.STUN, 0.75); q.cd = 0.9;
        this.release(p, Math.cos(p.face) * 6 + (this.rnd() - 0.5) * 3, 1.5, Math.sin(p.face) * 6 + (this.rnd() - 0.5) * 3); p.cd = 0;
        this.ev('tackle', { i: p.i, j: q.i }); this.addStyle(p, 'Tacle glissé', 70);
      }
    } else if (b.y < 0.9 && hyp(b.x - fx, b.z - fz) < R && b.kicker !== p.i) {
      p.hit = true; this.release(p, Math.cos(p.face) * 7, 1.6, Math.sin(p.face) * 7); this.ev('touch', {});
    }
  }
  release(p, vx, vy, vz) {
    const b = this.ball; Object.assign(b, { owner: -1, last: p.i, kicker: p.i, to: -1, safe: false, vx, vy, vz, type: 0, shotT: 0, passFrom: -1 }); p.cd = Math.max(p.cd, 0.32);
  }
  openness(q) { let m = 99; for (const o of this.players) if (o.t !== q.t) m = Math.min(m, hyp(o.x - q.x, o.z - q.z)); return m; }
  lane(x0, z0, x1, z1, t, skipGk) { // distance du défenseur le plus proche de la trajectoire
    const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1; let m = 9;
    for (const o of this.players) if (o.t !== t && !(skipGk && o.s === 0)) {
      const u = clamp(((o.x - x0) * dx + (o.z - z0) * dz) / l2, 0, 1); if (u < 0.04) continue;
      m = Math.min(m, hyp(o.x - x0 - u * dx, o.z - z0 - u * dz) + (1 - u) * 0.3);
    } return m;
  }
  // Choix du partenaire, repris du jeu PC (MeilleureCible) : la direction d'abord, puis la ligne de passe dégagée et la distance. Il y a toujours un destinataire.
  passTarget(p, a) {
    let best = null, bs = -1e9;
    for (const q of this.players) if (q.t === p.t && q !== p && !q.off) {
      const d = hyp(q.x - p.x, q.z - p.z); if (d < 1.5) continue;
      const s = Math.min(2.6, this.lane(p.x, p.z, q.x, q.z, p.t)) * 35 - d * 12 + (q.s ? 0 : -320) + Math.cos(Math.atan2(q.z - p.z, q.x - p.x) - a) * 1500; if (s > bs) { bs = s; best = q; }
    } return best;
  }
  // Passe, reprise du jeu PC (VitessePasse) : le point visé suit la course du receveur pendant le trajet, et la vitesse compense les frottements.
  pass(p, q, lob, a = p.face, deep, libre) {
    const b = this.ball; let tx, tz, d = 1, T = 0.5;
    if (q) {
      // Trop près, un centre n'a pas la place de retomber : passe au sol (règle du jeu PC).
      if (lob && !libre && p.s && hyp(q.x - p.x, q.z - p.z) < 7.2) lob = false;
      const m = Math.min(1, 7 / (hyp(q.vx, q.vz) || 1)), vx = q.vx * m, vz = q.vz * m;
      for (let i = 0; i < 4; i++) {
        if (deep) { const e = clamp(2.4 + d * 0.16, 2.6, 5.2); tx = q.x + vx * T * 0.55 + this.dir(p.t) * e + Math.cos(a) * 1.3; tz = q.z + vz * T * 0.55 + Math.sin(a) * 1.3; } else { const k = Math.min(T, lob ? 1.3 : 0.9) * 0.94; tx = q.x + vx * k; tz = q.z + vz * k; }
        tx = clamp(tx, -L + 0.7, L - 0.7); tz = clamp(tz, -W + 0.7, W - 0.7); d = Math.max(1, hyp(tx - b.x, tz - b.z)); T = lob ? clamp(0.5 + d / 27, 0.65, 1.4) : d / (deep ? 8.6 + d * 0.32 : 9 + d * 0.4);
      }
    } else { tx = p.x + Math.cos(a) * 11; tz = p.z + Math.sin(a) * 11; d = Math.max(1, hyp(tx - b.x, tz - b.z)); T = lob ? clamp(d / 14, 0.65, 1.35) : d / (9 + d * 0.4); }
    const ux = (tx - b.x) / d, uz = (tz - b.z) / d; p.face = Math.atan2(uz, ux);
    if (lob) { const v = d * 0.1 / (1 - Math.exp(-0.1 * T)); this.release(p, ux * v, G * T / 2 + 0.35 / T, uz * v); }
    else { const k = 0.82, f = 0.9, v = clamp((d + f / k * T) * k / (1 - Math.exp(-k * T)) - f / k, 6.2, 27); this.release(p, ux * v, 0.2, uz * v); }
    b.to = q ? q.i : -1; b.passFrom = p.i; b.type = lob ? 2 : 1; this.set(p, ST.KICK, 0.3); this.ev('kick', { i: p.i, v: lob ? 0.6 : 0.45 });
    if (q?.t === p.t) this.followTeam(q);
  }
  aimShot(p, mz, err) {
    const d = this.dir(p.t), gx = L * d, b = this.ball; let z;
    if (Math.abs(mz) > 0.2) z = clamp(mz * 2.6, -GW + 0.38, GW - 0.38);
    else { const k = this.players[(1 - p.t) * this.size]; z = (k.z > (p.z * 0.1) ? -1 : 1) * 1.55; }
    return [gx, z + (this.rnd() + this.rnd() - 1) * err];
  }
  shoot(p, c, mz, a, opt = {}) {
    const b = this.ball, d = this.dir(p.t); let gx, gz;
    const toGoal = Math.cos(a) * d > -0.35 || opt.goal;
    const dist = hyp(L * d - p.x, p.z);
    // Une frappe trop chargée de loin perd en précision, comme un vrai tir en force.
    if (toGoal) [gx, gz] = this.aimShot(p, mz, opt.err ?? (0.25 + dist * 0.045 + Math.max(0, c - 0.85) * 2.4));
    else { gx = p.x + Math.cos(a) * 12; gz = p.z + Math.sin(a) * 12; }
    const v = opt.v || (20.5 + 12.5 * c) * CHARS[p.ch].shot * (this.bonus(p)?.t || 1) * (1 - 0.28 * clamp((dist - 8) / 20, 0, 1));
    const D = Math.max(0.8, hyp(gx - b.x, gz - b.z)), T = D / v, hy = opt.h ?? clamp(0.25 + c * 1.55 + (c > 0.92 ? this.rnd() * 1.1 : 0), 0.2, 3);
    p.face = Math.atan2(gz - b.z, gx - b.x);
    this.release(p, (gx - b.x) / D * v, (hy - b.y) / T + G * T / 2, (gz - b.z) / D * v);
    b.type = opt.type || 3; b.shotT = 1.6; b.power = opt.power || 0; this.set(p, opt.st || ST.KICK, opt.st ? 0.6 : 0.38);
    const s = this.stats[p.t]; if (toGoal) s.shots++; const km = Math.round(v * 3.6); s.max = Math.max(s.max, km); b.km = km;
    this.ev('shot', { i: p.i, v: clamp(v / 34, 0.4, 1.3), km, type: b.type }); this.keeperReact(1 - p.t);
  }
  volley(p, c, mz) {
    if (p.cd > 0 || !this.free(p)) return; const b = this.ball, hi = b.y > 1.5, mid = b.y > 0.55;
    const back = Math.cos(p.face) * this.dir(p.t) < 0 && mid;
    this.shoot(p, 0, mz, this.dir(p.t) > 0 ? 0 : Math.PI, { v: hi && !back ? 20 : 27 + c * 3, err: 0.7, h: 0.5 + this.rnd() * 1.3, st: mid || back ? ST.VOLLEY : 0, goal: true });
    p.volK = back ? 2 : hi ? 1 : 0;
    if (mid || back) this.addStyle(p, back ? 'Retourné acrobatique' : hi ? 'Tête' : 'Reprise de volée', back ? 250 : hi ? 90 : 130);
  }

  power(p) {
    if (p.pow < 1 || !this.free(p) || this.cast || !p.s) return; const b = this.ball, has = b.owner === p.i, D = hyp(b.x - p.x, b.z - p.z);
    if (has) { // courte scène au ralenti, puis frappe ; curseur à arrêter dans le vert
      p.pow = 0; p.charge = -1; this.cast = { i: p.i, t: 0, T: CHARS[p.ch].cast, hit: 0, far: hyp(L * this.dir(p.t) - p.x, p.z) > 16.5 }; this.set(p, ST.CAST, 0.1);
      p.face = Math.atan2(-p.z, L * this.dir(p.t) - p.x); this.ev('power', { i: p.i, ch: p.ch, T: this.cast.T }); return;
    }
    if (p.ch < 3) { // onde de choc
      if (!this.players.some(q => q.t !== p.t && q.s && hyp(q.x - p.x, q.z - p.z) < 5.4)) return;
      p.pow = 0; this.set(p, ST.CAST, 0.3); this.ev('wave', { i: p.i, ch: p.ch }); this.addStyle(p, 'Onde de choc', 120);
      for (const q of this.players) if (q.t !== p.t && q.s) {
        const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || 1; if (d > 5.6) continue;
        if (b.owner === q.i) this.release(q, -dx / d * 3, 2, -dz / d * 3); this.set(q, ST.STUN, 1.1); q.cd = 1.2; q.vx = dx / d * 9; q.vz = dz / d * 9; q.face = Math.atan2(-dz, -dx);
      }
    } else { if (D > 13 || (b.owner >= 0 && this.players[b.owner].t === p.t) || b.owner >= 0 && !this.players[b.owner].s) return; p.pow = 0; p.dash = 0.75; p.aura = 0.9; this.ev('dash', { i: p.i, ch: p.ch }); this.addStyle(p, 'Ruée', 80); }
  }
  castStep(dt) {
    const c = this.cast, p = this.players[c.i], b = this.ball; if (b.owner !== c.i) { this.cast = null; return; } c.t += dt;
    const u = c.t / c.T, cur = 0.5 + 0.5 * Math.sin(u * 9 - 1.57); // 0..1, vert entre 0.8 et 1
    if (!c.hit && p.human && u > 0.12) { const o = this.inputs.get(p.human); if (o && o.press & (B.POWER | B.SHOOT)) { c.hit = cur > 0.78 ? 2 : 1; this.ev('duel', { i: p.i, ok: c.hit === 2 }); } }
    if (!p.human && !c.hit && u > 0.5) c.hit = this.rnd() < 0.3 ? 2 : 1;
    if (u < 1) return; this.cast = null; p.st = ST.RUN;
    const C = CHARS[p.ch], ok = c.hit === 2 ? 1.12 : 1, far = clamp((hyp(L * this.dir(p.t) - p.x, p.z) - 8) / 20, 0, 1), P = { 1: [4, 0.8, 1.2], 2: [6, 0.72, 0.8], 3: [5, 0.78, 1.2], 4: [7, 0.72, 1.7] }[p.ch];
    if (c.far) { // trop loin : passe aérienne que personne ne peut couper
      let q = null, s = -1e9; for (const o of this.players) if (o.t === p.t && o.s && o !== p) { const e = o.x * this.dir(p.t) + Math.min(5, this.openness(o)) * 1.5; if (e > s) { s = e; q = o; } }
      if (q) { this.pass(p, q, true, p.face, false, true); b.safe = true; b.type = P[0]; return; }
    }
    const o = p.human && this.inputs.get(p.human);
    this.shoot(p, 1, o ? o.mz : 0, p.face, { v: 33 * C.shot * C.pv * ok * (1 - 0.22 * far), h: P[2], type: P[0], goal: true, err: ok > 1 ? 0.15 : 0.5, power: ok > 1 ? 0.95 : P[1], st: p.ch === 1 ? ST.VOLLEY : 0 });
    p.volK = 2; this.addStyle(p, C.pow, p.ch === 1 ? 250 : 200);
  }
  dashStep(p, dt) {
    const b = this.ball, d = hyp(b.x - p.x, b.z - p.z) || 1; p.dash -= dt; p.face = Math.atan2(b.z - p.z, b.x - p.x); p.vx = (b.x - p.x) / d * 15; p.vz = (b.z - p.z) / d * 15;
    const q = b.owner >= 0 ? this.players[b.owner] : null; if (q && (q.t === p.t || !q.s)) p.dash = 0;
    if (d < 1 && b.y < 2.4 && p.dash > 0) { p.dash = 0; if (q) { b.owner = -1; this.set(q, ST.STUN, 0.7); q.cd = 1; } this.take(p); this.addStyle(p, 'Récupération', 35); } if (p.dash <= 0) { p.vx *= 0.4; p.vz *= 0.4; }
    this.slideMove(p, dt);
  }
  auraStep() {}

  // ---------- Gardien ----------
  keeperReact(t) {
    const k = this.players[t * this.size], b = this.ball, gx = -L * this.dir(t); k.tx = 0;
    if (Math.abs(b.vx) < 1 || Math.sign(b.vx) !== Math.sign(gx)) return;
    const T = (gx - b.x) / b.vx, spd = hyp(b.vx, b.vz); k.react = 0.11 / this.lvl(k).gk + this.rnd() * 0.09;
    k.err = (this.rnd() + this.rnd() - 1) * (0.35 + spd * 0.028) / this.lvl(k).gk + (b.power && this.rnd() < b.power ? 2.2 * (this.rnd() < 0.5 ? -1 : 1) : 0);
    k.plan = true;
  }
  keeper(p, dt) {
    const b = this.ball, d = this.dir(p.t), gx = -L * d, driver=this.teamDriver(p.t);
    if(p.human && b.owner!==p.i) this.returnField(p);
    if (b.owner === p.i) {
      p.hold += dt; p.vx *= 0.8; p.vz *= 0.8; p.st = ST.HOLD; p.stT = 0.1; p.face = d > 0 ? 0 : Math.PI;
      if(p.human && driver===p){const o=this.inputs.get(p.human)||{mx:0,mz:0,b:0,press:0},pr=o.press||0;let mx=o.mx,mz=o.mz;moveStep(p,mx,mz,o.b&B.SPRINT?1:0,true,0.65,dt);p.x=d*clamp(p.x*d,-L+0.6,-L+6);p.z=clamp(p.z,-5.8,5.8);const aim=hyp(mx,mz)>.25?Math.atan2(mz,mx):p.face; if(pr&(B.SHOOT|B.PASS|B.LOB)||p.hold>=7){const long=!!(pr&(B.SHOOT|B.LOB)),cs=Math.max(.35,Math.cos(aim)*d),sn=Math.sin(aim),norm=hyp(cs,sn)||1,a=Math.atan2(sn/norm,d*cs/norm); p.keeperFeet=false;p.hold=0;p.st=ST.RUN;const q=this.passTarget(p,a);if(pr&B.SHOOT){this.release(p,Math.cos(a)*17.5,8.2,Math.sin(a)*17.5);b.type=2;b.passFrom=p.i;this.set(p,ST.KICK,.5);this.ev('kick',{i:p.i,v:.8});this.returnField(p,q);}else{this.pass(p,q&&q.s?q:null,long,a);if(this.ball.vx*d<4||hyp(b.vx,b.vz)<7){this.release(p,d*13,5,0);b.type=2;b.passFrom=p.i;}this.returnField(p,q);}p.cd=Math.max(p.cd,.65);return;} return;}
      if (p.hold > 1.1) {
        let best = null, bs = -1e9;
        // Écarter les destinataires collés aux mains, derrière le gardien ou indisponibles.
        for (const q of this.players) if (q.t === p.t && q.s && this.free(q)) {
          const dist = hyp(q.x - b.x, q.z - b.z);
          if (dist < 3 || (q.x - b.x) * d < 1.5) continue;
          const s = Math.min(6, this.openness(q)) + Math.min(5, this.lane(p.x, p.z, q.x, q.z, p.t) * 1.5) + (q.human && q.call > 0 ? 6 : 0) + this.rnd() * 2;
          if (s > bs) { bs = s; best = q; }
        }
        p.hold = 0; p.st = ST.RUN;
        if (best) this.pass(p, best, this.lane(p.x, p.z, best.x, best.z, p.t) < 1.6);
        else this.pass(p, null, true, d > 0 ? 0 : Math.PI);
        // Une anticipation de la passe peut ramener sa cible au point de départ.
        // Dans ce cas dégager vers le terrain plutôt que lâcher sur place.
        if (b.vx * d < 4 || hyp(b.vx, b.vz) < 7) {
          this.release(p, d * 13, 5, 0); b.type = 2; b.passFrom = p.i;
          p.face = d > 0 ? 0 : Math.PI;
        }
        p.cd = Math.max(p.cd, 0.65);
      } return this.slideMove(p, dt);
    }
    p.hold = 0;
    const dx = b.x - gx, ad = Math.abs(dx);
    if (b.owner < 0 && b.shotT > 0 && b.vx * d < -3 && p.plan) {
      p.react -= dt; const T = (p.x - b.x) / b.vx;
      if (p.react <= 0 && T > 0 && T < 0.62) {
        p.plan = false; const z = clamp(b.z + b.vz * T, -GW - 0.4, GW + 0.4) + p.err, y = b.y + b.vy * T - G * T * T / 2, dz = z - p.z;
        p.diveY = clamp(y, 0.2, 2.1);
        if (Math.abs(dz) > 0.45) { p.vz = clamp(dz / Math.max(0.16, T), -8.6, 8.6); p.vx = 0; p.face = d > 0 ? 0 : Math.PI; p.diveD = Math.sign(dz); this.set(p, ST.DIVE, 0.95); this.ev('dive', { i: p.i }); return; }
      }
    }
    // Sort sur un ballon libre tout proche, sinon ferme l'angle.
    let tx, tz; const loose = b.owner < 0 && b.shotT <= 0 && ad < 6 && Math.abs(b.z) < 5.5 && hyp(b.vx, b.vz) < 12;
    let own = 99, opp = 99; if (loose) for (const q of this.players) if (q !== p) { const e = hyp(q.x - b.x, q.z - b.z); q.t === p.t ? own = Math.min(own, e) : opp = Math.min(opp, e); }
    if(driver&&driver.gkRush && dx*d>0 && ad<13 && Math.abs(b.z)<8 && (b.owner<0||this.players[b.owner]?.t!==p.t)){tx=d*clamp(b.x*d,-L+.6,-L+12);tz=clamp(b.z,-7,7); if(b.owner>=0&&hyp(p.x-b.x,p.z-b.z)<.9&&ad<6&&Math.abs(b.z)<5.5){this.take(p);this.ev('save',{i:p.i,x:b.x,y:b.y,z:b.z});return;}}
    else if (!driver && loose && hyp(p.x - b.x, p.z - b.z) < opp + 0.5 && own > 1.2) { tx = b.x; tz = b.z; }
    else { const r = b.owner >= 0 && this.players[b.owner].t !== p.t && ad < 8 ? clamp(8 - ad, 0, 2.6) + 1 : 0.9, l = hyp(dx, b.z) || 1; tx = gx + dx / l * r; tz = clamp(b.z / l * (r + 1.3), -GW + 0.5, GW - 0.5); }
    const ex = tx - p.x, ez = tz - p.z, e = hyp(ex, ez), s = Math.min(1, e / 0.5);
    moveStep(p, e > 0.05 ? ex / e * s : 0, e > 0.05 ? ez / e * s : 0, loose, false, 0.92 * (0.8 + 0.2 * this.lvl(p).gk), dt);
    p.face = Math.atan2(b.z - p.z, b.x - p.x);
  }

  // ---------- Ordinateur ----------
  plan() { // qui va au ballon dans chaque équipe
    const b = this.ball; this.first = [-1, -1]; this.hsecond = [-1, -1];
    for (let t = 0; t < 2; t++) {
      let a = 1e9;
      for (const p of this.players) if (p.t === t && p.s && p.st !== ST.STUN && !p.human && !p.off) {
        let d = hyp(p.x - b.x - b.vx * 0.3, p.z - b.z - b.vz * 0.3); if (this.dir(t) * (p.x - b.x) > 0 && b.owner >= 0) d += 2; if (b.to === p.i) d -= 30;
        if (d < a) { a = d; this.first[t] = p.i; }
      }
      // Si un humain de l'équipe est déjà le plus près ou attend la passe, l'ordinateur le laisse faire.
      for (const p of this.players) if (p.t === t && p.human && (b.to === p.i || (b.owner < 0 && hyp(p.x - b.x, p.z - b.z) < a - 1.5))) this.first[t] = -1;
    }
  }
  go(p, x, z, sprint) {
    const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz), s = d < 0.25 ? 0 : Math.min(1, d / 1.2);
    p.ax = d ? dx / d * s : 0; p.az = d ? dz / d * s : 0; p.asp = sprint && d > 2 && p.stam > 0.2;
  }
  chase(p) {
    const b = this.ball; if (this.first[p.t] !== p.i) return;
    if (b.owner < 0) {
      // Point d'interception simple sur la course du ballon
      const v = hyp(b.vx, b.vz); let T = 0;
      for (T = 0; T < 1.6; T += 0.1) { const k = (1 - Math.exp(-0.85 * T)) / 0.85; if (hyp(b.x + b.vx * k - p.x, b.z + b.vz * k - p.z) < 7 * T + 0.5) break; }
      const k = (1 - Math.exp(-0.85 * T)) / 0.85; this.go(p, clamp(b.x + b.vx * k, -L + 0.5, L - 0.5), clamp(b.z + b.vz * k, -W + 0.5, W - 0.5), true);
      if (v < 2 || T < 0.15) { const d = hyp(b.x - p.x, b.z - p.z) || 1; p.ax = (b.x - p.x) / d; p.az = (b.z - p.z) / d; }
    } else if (this.players[b.owner].t !== p.t) {
      const q = this.players[b.owner], d = this.dir(p.t), D = hyp(q.x - p.x, q.z - p.z);
      this.go(p, q.x + q.vx * 0.18 - d * Math.min(1.1, D * 0.3), q.z + q.vz * 0.18, D > 2.5);
      if (D < 1.3) { p.ax = (b.x - p.x) / 1.3; p.az = (b.z - p.z) / 1.3; }
    }
  }
  brain(p, has) {
    const b = this.ball, d = this.dir(p.t), lv = this.lvl(p), R = this.rnd, gx = L * d, o = b.owner >= 0 ? this.players[b.owner] : null;
    if (has) return this.carry(p);
    if (!this.teamDriver(p.t) && p.pow >= 1 && R() < lv.pow * lv.think) {
      const D = hyp(b.x - p.x, b.z - p.z); if (!(o && o.t === p.t) && D < (p.ch < 3 ? 4.5 : 9) && !(o && !o.s)) { this.power(p); return; }
    }
    if (this.first[p.t] === p.i && (!o || o.t !== p.t)) {
      this.chase(p);
      if (!o && b.y > 0.5 && hyp(b.x - p.x, b.z - p.z) < 1.6 && Math.abs(gx - p.x) < 10) return this.volley(p, 0.5, R() * 2 - 1);
      if (o && o.s && o.st !== ST.TRICK) { const D = hyp(b.x - p.x, b.z - p.z); if (D < 2.1 && D > 0.7 && R() < lv.press * lv.think * 0.5) this.slide(p, Math.atan2(b.z + o.vz * 0.15 - p.z, b.x + o.vx * 0.15 - p.x)); }
      return;
    }
    p.run += lv.think; let tx, tz; const bx = b.x * d, sway = Math.sin(p.run * 0.9 + p.s) * 1.6;
    if (o && o.t === p.t || (!o && this.players[Math.max(0, b.last)].t === p.t)) {
      // Attaque : se démarquer autour du porteur
      const side = p.s === 3 ? 1 : -1, zz = p.t ? -side : side;
      if (p.s === 1) { tx = clamp(bx + 8, -8, 17.5); tz = -Math.sign(b.z || 1) * 2.8 + sway; }
      else if (p.s === 2) { tx = clamp(bx - 7, -16, 6); tz = b.z * 0.25 + sway; }
      else if (p.s === 3) { tx = clamp(bx + 5.5, -9, 16); tz = zz * 9.3 + sway; }
      else { tx = clamp(bx + (Math.sign(b.z) === zz ? 2 : 5), -11, 13); tz = zz * 8 + sway; }
      tx *= d;
      // Cherche un endroit libre à côté de la place prévue
      let bs = -1e9, X = tx, Z = tz;
      for (const [ox, oz] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.8], [0, -2.8]]) {
        const x = clamp(tx + ox, -L + 2, L - 2), z = clamp(tz + oz, -W + 1.2, W - 1.2); let m = 9;
        for (const q of this.players) if (q !== p) m = Math.min(m, hyp(q.x - x, q.z - z) * (q.t === p.t ? 0.8 : 1));
        const s = Math.min(m, 4) + Math.min(3, this.lane(b.x, b.z, x, z, p.t)) * 0.9 - (ox || oz ? 0.7 : 0); if (s > bs) { bs = s; X = x; Z = z; }
      }
      this.go(p, X, Z, hyp(X - p.x, Z - p.z) > 5);
    } else {
      // Défense : marquer un adversaire, côté but
      let m = null, ms = 1e9;
      for (const q of this.players) if (q.t !== p.t && q.s && q !== o) {
        let s = hyp(q.x - p.x, q.z - p.z) + (q.x * d + L) * 0.25; for (const r of this.players) if (r.t === p.t && r !== p && r.s && hyp(r.x - q.x, r.z - q.z) < 2) s += 7; if (s < ms) { ms = s; m = q; }
      }
      if (m && p.s !== 2) { tx = m.x - d * 1.6 + (-L * d - m.x) * 0.1; tz = m.z * 0.86; }
      else { tx = (b.x - L * d * 1.0) / 2 - d * 1; tz = b.z * 0.55; }
      if (tx * d > b.x * d + 1) tx = b.x - d * 2; this.go(p, tx, tz, hyp(tx - p.x, tz - p.z) > 3.5);
    }
  }
  carry(p) {
    const d = this.dir(p.t), lv = this.lvl(p), R = this.rnd, gx = L * d, dist = hyp(gx - p.x, p.z);
    let press = 99, pq = null; for (const q of this.players) if (q.t !== p.t && q.s && q.st !== ST.STUN) { const e = hyp(q.x - p.x, q.z - p.z); if (e < press) { press = e; pq = q; } }
    const angle = Math.abs(p.z) < 9 || dist < 9, aimZ = this.rnd() * 3.6 - 1.8, open = this.lane(p.x, p.z, gx, aimZ, p.t, true);
    if (!this.teamDriver(p.t) && p.pow >= 1 && R() < lv.pow * 0.5) {
      if (dist < 16) return this.power(p);
    }
    for (const q of this.players) if (q.t === p.t && q.human && q.call > 0) { q.call = 0; return this.pass(p, q, this.lane(p.x, p.z, q.x, q.z, p.t) < 1.1); }
    if (angle && dist < 14.5 && open > 0.75 && R() < (dist < 8.5 ? 0.85 : 0.33)) return this.shoot(p, clamp(dist / 20 + R() * 0.3, 0.2, 0.85), clamp(aimZ / 2.6, -1, 1) || 0.3, d > 0 ? 0 : Math.PI, { err: (0.35 + dist * 0.07) * lv.err, goal: true });
    // Passe
    let best = null, bs = -1e9;
    for (const q of this.players) if (q.t === p.t && q !== p && q.s) {
      const e = hyp(q.x - p.x, q.z - p.z); if (e < 3.5) continue;
      const s = Math.min(5, this.openness(q)) * 1.1 + Math.min(3, this.lane(p.x, p.z, q.x, q.z, p.t)) * 1.7 + (q.x - p.x) * d * 0.28 - Math.abs(e - 9) * 0.1 + R() * 1.2; if (s > bs) { bs = s; best = q; }
    }
    const want = press < 1.9 ? 6.2 : press < 3.6 ? 8.6 : 10.8;
    if (best && bs > want && p.lock <= 0) return this.pass(p, best, this.lane(p.x, p.z, best.x, best.z, p.t) < 1);
    if (!this.teamDriver(p.t) && press < 1.7 && pq && R() < 0.28 * lv.press * 0.5) { const s = (pq.z - p.z) > 0 ? -1 : 1; this.trick(p, Math.atan2(s * 0.9, d)); }
    // Conduite : vers le but en contournant
    let x = (gx * 0.93 - p.x) / (dist || 1), z = (-p.z * (dist < 12 ? 1 : 0.35)) / (dist || 1);
    for (const q of this.players) if (q.t !== p.t) { const ex = p.x - q.x, ez = p.z - q.z, e = hyp(ex, ez) || 1; if (e < 4.5) { const f = (4.5 - e) / 4.5 * 1.5; x += ex / e * f * 0.5; z += (Math.abs(ez) < 0.25 ? (p.i % 2 ? 1 : -1) : ez / e) * f; } }
    if (p.z > W - 2) z -= 1; if (p.z < -W + 2) z += 1;
    const l = hyp(x, z) || 1; p.ax = x / l; p.az = z / l; p.asp = press > 2.5 && p.stam > 0.35;
  }

  // ---------- Ballon ----------
  separate() {
    const P = this.players;
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j]; let dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz);
      if (d < 0.72 && a.st !== ST.TRICK && b.st !== ST.TRICK && !passe(a) && !passe(b)) { if (!d) { dx = 0.01; d = 0.01; } const k = (0.72 - d) / d / 2; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; }
    }
  }
  dribble(dt) {
    const b = this.ball, p = this.players[b.owner], gk = p.s === 0, r = gk ? 0.42 : 0.58 + Math.max(0, Math.sin(this.tick * 0.24)) * 0.03 * hyp(p.vx, p.vz);
    const tx = clamp(p.x + Math.cos(p.face) * r, -L + BR, L - BR), tz = clamp(p.z + Math.sin(p.face) * r, -W + BR, W - BR), k = 1 - Math.exp(-24 * dt);
    b.vx = p.vx; b.vz = p.vz; b.vy = 0; b.x += (tx - b.x) * k + p.vx * dt * (1 - k); b.z = clamp(b.z + (tz - b.z) * k + p.vz * dt * (1 - k), -W + BR, W - BR); b.x = clamp(b.x, -L + BR, L - BR); b.y += ((gk ? 1.1 : BR) - b.y) * k;
    if (gk) return;
    for (const q of this.players) if (q.t !== p.t && q.s && q.cd <= 0 && this.free(q)) {
      const D = hyp(q.x - b.x, q.z - b.z); if (D > 0.85 || p.st === ST.TRICK || this.cast) continue;
      const rate = (q.human ? 3 * (this.bonus(q)?.d || 1) : 1.7 * this.lvl(q).steal) * (p.human ? 1 : 1.15) * (hyp(p.vx, p.vz) > 6.5 ? 1.3 : 1) * (p.lock > 0 ? 0.15 : 1) * (p.shield ? 0.25 : 1);
      if (this.rnd() < rate * dt) { b.owner = -1; p.cd = 0.7; this.take(q); q.lock = 0.5; this.ev('steal', { i: q.i }); this.addStyle(q, 'Récupération', 35); return; }
    }
  }
  ballFree(dt) {
    const b = this.ball, n = Math.max(1, Math.ceil(hyp(b.vx, b.vz) * dt / 0.14)), h = dt / n; b.shotT -= dt;
    for (let s = 0; s < n && b.owner < 0; s++) {
      b.vy -= G * h; const ox = b.x; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
      const ground = b.y <= BR + 0.01;
      if (b.y < BR) { b.y = BR; if (b.vy < -1.2) { this.ev('bounce', { v: Math.min(1, -b.vy / 9) }); b.vy *= -0.56; b.vx *= 0.9; b.vz *= 0.9; } else b.vy = 0; }
      const f = Math.exp(-(ground ? 0.82 : 0.1) * h); b.vx *= f; b.vz *= f;
      if (ground) { const v = hyp(b.vx, b.vz); if (v > 0) { const k = Math.max(0, v - 0.9 * h) / v; b.vx *= k; b.vz *= k; } }
      if (Math.abs(b.z) > W - BR && Math.abs(b.x) < L) { b.z = Math.sign(b.z) * (W - BR); b.vz *= -0.72; b.vx *= 0.92; this.ev('wall', { x: b.x, z: b.z, y: b.y, v: Math.min(1, Math.abs(b.vz) / 12) }); b.to = -1; if (b.shotT > 0) b.shotT = 0; }
      const ax = Math.abs(b.x), sx = Math.sign(b.x), inMouth = Math.abs(b.z) < GW - 0.05 && b.y < GH - 0.05;
      if (ax > L - BR && Math.abs(ox) <= L - BR && !inMouth) {
        const post = Math.abs(Math.abs(b.z) - GW) < 0.2 && b.y < GH + 0.1 || Math.abs(b.y - GH) < 0.2 && Math.abs(b.z) < GW + 0.1;
        b.x = sx * (L - BR); b.vx *= post ? -0.66 : -0.6; b.vz *= 0.85; if (post) b.vz += (this.rnd() - 0.5) * 5;
        this.ev(post ? 'post' : 'wall', { x: b.x, z: b.z, y: b.y, v: Math.min(1, Math.abs(b.vx) / 12) }); b.shotT = 0; b.to = -1; b.type = 0;
      } else if (ax > L) { // dans le but
        if (ax > L + GD - BR) { b.x = sx * (L + GD - BR); b.vx *= -0.02; b.vz *= 0.3; b.vy *= 0.5; if (this.phase === PH.PLAY) this.ev('net', {}); }
        if (Math.abs(b.z) > GW - BR) { b.z = Math.sign(b.z) * (GW - BR); b.vz *= -0.2; } if (b.y > GH - BR) { b.y = GH - BR; b.vy = -Math.abs(b.vy) * 0.2; }
        if (ax > L + BR && this.phase === PH.PLAY) return this.goal(b.x > 0 ? 0 : 1);
      }
      if (this.phase === PH.PLAY && this.contact()) return;
    }
  }
  contact() { // gardiens et corps sur la trajectoire
    const b = this.ball, v = hyp(b.vx, b.vz);
    for (const p of this.players) {
      if (p.i === b.kicker && p.cd > 0 || p.st === ST.STUN) continue;
      if (p.s === 0 && Math.abs(p.x) > L - 7) {
        const dive = p.st === ST.DIVE, dz = b.z - p.z, rz = dive ? 0.95 : 0.55, top = dive ? p.diveY + 0.75 : 2.15, low = dive ? p.diveY - 0.95 : 0;
        if (Math.abs(b.x - p.x) < 0.42 && Math.abs(dz) < rz && b.y < top && b.y > low - 0.1 && p.cd <= 0) {
          if (this.players[Math.max(0, b.last)].t === p.t && b.to !== p.i && v > 9) continue;
          const shot = b.shotT > 0 && this.players[b.last].t !== p.t;
          if (shot) { this.stats[p.t].saves++; this.ev('save', { i: p.i, x: b.x, y: b.y, z: b.z }); }
          const front=this.dir(p.t); b.x=front*Math.max(b.x*front,-L+BR+.01);
          if (v < 21 * this.lvl(p).gk || this.rnd() < 0.3) { this.take(p); b.vx=b.vy=b.vz=0; }
          else { const s = this.dir(p.t); this.release(p, s * (4 + this.rnd() * 4), 2.5 + this.rnd() * 2, (Math.sign(dz) || 1) * (4 + this.rnd() * 5)); p.cd = 0.5; }
          return true;
        } continue;
      }
      if (b.type >= 4 && v > 24) { const q = this.players[b.last]; if (p.t !== q.t && p.s && hyp(p.x - b.x, p.z - b.z) < 0.6 && b.y < 1.9) { this.set(p, ST.STUN, 1.1); p.vx = b.vx * 0.2; p.vz = b.vz * 0.2; this.ev('blast', { i: p.i }); } continue; }
      if (v > 17 && b.to !== p.i && b.y < 1.8 && hyp(p.x - b.x, p.z - b.z) < 0.36 && this.players[Math.max(0, b.last)].t !== p.t) {
        this.release(p, -b.vx * 0.22 + (this.rnd() - 0.5) * 5, 2.2, b.vz * 0.3 + (this.rnd() - 0.5) * 7); p.cd = 0.15; this.ev('block', { i: p.i }); return true;
      }
    } return false;
  }
  capture() {
    const b = this.ball, v = hyp(b.vx, b.vz); if (Math.abs(b.x) > L) return; if (b.safe && b.to < 0) b.safe = false; let best = null, bd = 9;
    for (const p of this.players) {
      if (p.cd > 0 || !this.free(p) || (p.charge >= 0 && b.y > 0.5) || (b.safe && b.to !== p.i) || b.y > (p.s ? 1.25 : 2.2)) continue;
      const mine = b.to === p.i, d = hyp(p.x - b.x, p.z - b.z), last = this.players[Math.max(0, b.last)];
      if (v > (mine ? 99 : last.t === p.t ? 20 : 16.5)) continue;
      if (d < (mine ? 1.15 : p.human ? 0.9 : 0.72) && d < bd) { bd = d; best = p; }
    }
    if (best) this.take(best);
  }
  take(p) {
    const b = this.ball, from = b.passFrom >= 0 ? this.players[b.passFrom] : null;
    if (from && from !== p && from.t === p.t) { this.stats[p.t].passes++; this.addStyle(from, 'Passe', 15); p.assist = from.i; p.assistT = this.time; }
    Object.assign(b, { owner: p.i, last: p.i, to: -1, passFrom: -1, type: 0, shotT: 0, kicker: -1, safe: false }); this.style.forEach((s, i) => { if (s.pend && this.players[i].t !== p.t) { s.pend = 0; s.t = 0; s.mul = 1; this.ev('lost', { i }); } }); p.think = Math.min(p.think, 0.12); p.lock = Math.max(p.lock, 0.3); p.hold = 0;
    if (p.st === ST.KICK) p.st = ST.RUN; this.ev('take', { i: p.i });
    this.followTeam(p);
    // La récupération d'un bot ne modifie jamais l'identité du joueur humain.
  }
  goal(t) {
    const b = this.ball; this.score[t]++; this.lastGoal = t; let s = this.players[b.last]; const own = s.t !== t;
    if (own) s = this.players.find(q => q.t === t && q.i === b.lastShot) || s; this.scorer = s.i; this.phase = PH.GOAL; this.phT = 4.2;
    const as = !own && s.assist !== undefined && s.assistT - this.time < 6 ? s.assist : -1;
    for (const p of this.players) { p.charge = -1; p.aura = 0; if (!p.off) this.set(p, p.t === t ? ST.CHEER : ST.SAD, 0); }
    const combo = this.style[s.i].t > 0; this.cast = null; if (!own) { this.addStyle(s, b.type >= 4 ? 'But de style' : 'But', 200); if (combo) this.gain(s, 0.2); } this.players.forEach((p, i) => this.bank(i, !own && i === s.i && combo ? 2 : 1));
    this.goals.push({ t, i: s.i, own, at: Math.round(this.clock), km: b.km || 0 });
    this.ev('goal', { t, i: s.i, own, as, km: b.km || 0, type: b.type, x: b.x, y: b.y, z: b.z, score: [...this.score] });
  }

  // ---------- État envoyé aux invités ----------
  pack() {
    const b = this.ball, P = this.players, a = new Int16Array(18 + P.length * 13); let k = 0;
    a[k++] = this.tick & 0x7fff; a[k++] = this.phase; a[k++] = this.phT * 100; a[k++] = this.golden ? -1 : Math.ceil(Math.max(0, this.time)); a[k++] = this.score[0]; a[k++] = this.score[1]; a[k++] = b.owner; a[k++] = b.type;
    a[k++] = b.x * 1000; a[k++] = b.y * 1000; a[k++] = b.z * 1000; a[k++] = b.vx * 200; a[k++] = b.vy * 200; a[k++] = b.vz * 200; a[k++] = b.to; a[k++] = this.size; a[k++] = b.last; a[k++] = this.cast ? 100 + Math.min(900, this.cast.t / this.cast.T * 900) : 0;
    for (const p of P) { a[k++] = p.x * 1000; a[k++] = p.z * 1000; a[k++] = p.vx * 500; a[k++] = p.vz * 500; a[k++] = p.face * 5000; a[k++] = p.st | (p.volK || 0) << 5 | (p.diveD > 0 ? 128 : 0) | (p.hook ? 256 : 0) | (p.tour || 0) << 9; a[k++] = p.stT * 1000; a[k++] = p.stam * 1000; a[k++] = p.pow * 1000; a[k++] = Math.max(0, p.aura) * 1000; a[k++] = p.charge * 1000; a[k++] = p.dash > 0 ? 1 : 0; a[k++] = (p.diveY || 0) * 1000; }
    return a;
  }
}
export function unpack(a) {
  let k = 0; const s = { tick: a[k++], phase: a[k++], phT: a[k++] / 100, time: a[k++], score: [a[k++], a[k++]], ball: {}, players: [] }; s.golden = s.time < 0;
  const b = s.ball; b.owner = a[k++]; b.type = a[k++]; b.x = a[k++] / 1000; b.y = a[k++] / 1000; b.z = a[k++] / 1000; b.vx = a[k++] / 200; b.vy = a[k++] / 200; b.vz = a[k++] / 200; b.to = a[k++]; s.size = a[k++]; b.last = a[k++]; s.cast = a[k++];
  for (let i = 0; i < s.size * 2; i++) { const p = { i, t: i < s.size ? 0 : 1, s: i % s.size, ch: i % s.size, x: a[k++] / 1000, z: a[k++] / 1000, vx: a[k++] / 500, vz: a[k++] / 500, face: a[k++] / 5000 }; const q = a[k++]; p.st = q & 31; p.volK = q >> 5 & 3; p.diveD = q & 128 ? 1 : -1; p.hook = q & 256; p.tour = q >> 9 & 7; p.stT = a[k++] / 1000; p.stam = a[k++] / 1000; p.pow = a[k++] / 1000; p.aura = a[k++] / 1000; p.charge = a[k++] / 1000; p.dash = a[k++]; p.diveY = a[k++] / 1000; s.players.push(p); }
  return s;
}
