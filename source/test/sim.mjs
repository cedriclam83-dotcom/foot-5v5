import { Match, unpack, PH, L, W, ST } from '../src/sim.js';
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const size of [2, 3, 4, 5]) for (const level of [0, 1, 2]) {
  let g = 0, sh = 0, sv = 0, pa = 0, tk = 0, gold = 0, pw = 0, tot = {}, N = 8, T = 0, type = {};
  for (let n = 0; n < N; n++) {
    const m = new Match({ size, level, duration: 180, rnd }); let c = 0;
    while (m.phase !== PH.END && c++ < 60 * 900) {
      m.step(); for (const e of m.events) { tot[e.k] = (tot[e.k] || 0) + 1; if (e.k === 'goal') type[e.type] = (type[e.type] || 0) + 1; } m.events.length = 0;
      const b = m.ball; if (!isFinite(b.x + b.y + b.z) || Math.abs(b.z) > W || Math.abs(b.x) > L + 2) throw Error('ballon ' + JSON.stringify(b));
      for (const p of m.players) if (!isFinite(p.x + p.z + p.face) || Math.abs(p.face) > 6.5) throw Error('joueur ' + JSON.stringify(p));
    }
    if (m.phase !== PH.END) throw Error('match sans fin'); T += c; g += m.score[0] + m.score[1]; for (const s of m.stats) { sh += s.shots; sv += s.saves; pa += s.passes; } gold += m.golden;
    const u = unpack(m.pack()); if (Math.abs(u.players[1].x - m.players[1].x) > .01 || u.players[3]?.st !== m.players[3]?.st) throw Error('pack');
  }
  const f = x => (x / N).toFixed(1); console.log(`${size}v${size} niv${level} buts ${f(g)} tirs ${f(sh)} arrêts ${f(sv)} passes ${f(pa)} tacles ${f(tot.tackle || 0)} vols ${f(tot.steal || 0)} pouvoirs ${f(tot.power || 0)} poteaux ${f(tot.post || 0)} contres ${f(tot.block || 0)} or ${gold}/${N} types`, JSON.stringify(type));
}
