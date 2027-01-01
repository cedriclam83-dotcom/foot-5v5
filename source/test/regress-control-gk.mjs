import assert from 'node:assert/strict';
import { Match, PH, ST, B, DT, unpack } from '../src/sim.js';
const setup = (size = 5, team = 0, allowSwitch = true) => new Match({size, duration:180, level:1, rnd:()=>0.5, humans:[{pid:'h',team,slot:1}], allowSwitch});
for (const team of [0,1]) for (const size of [2,3,4,5]) {
  const m=setup(size,team), p=m.players[team*size], q=m.players[team*size+1], d=m.dir(team);
  m.phase=PH.PLAY;
  p.x=-20*d; p.z=0; p.face=d>0?0:Math.PI;
  for (const r of m.players) if (r!==p) {
    r.x=r.t===team?-19.58*d:4*d; r.z=r.t===team?0:6; r.vx=r.vz=0;
    if (r.s && r!==q) {r.st=ST.STUN;r.stT=2;}
  }
  Object.assign(m.ball,{owner:p.i,last:p.i,x:q.x,y:1.1,z:q.z});p.hold=1.1;
  m.keeper(p,DT);
  assert.equal(m.ball.owner,-1,'release must free ball');
  assert.ok(m.ball.vx*d>=4,'release directed away from own goal');
  assert.ok(Math.hypot(m.ball.vx,m.ball.vz)>=7,'release must travel');
  assert.ok(p.cd>=.6,'prevent immediate self recapture');
  let x=m.ball.x; m.ballFree(DT); assert.ok((m.ball.x-x)*d>0,'ball physically leaves');
  assert.equal(unpack(m.pack()).ball.owner,-1,'guest pack reports released ball');
  assert.equal(m.ctrl.get('h'),q.i);
  console.log('GK close/blocked',size,team,'OK');
}
for (const team of [0,1]) {
  const m=setup(5,team); const p=m.players[team*5],q=m.players[team*5+1],d=m.dir(team);
  m.phase=PH.PLAY;p.x=-20*d;p.z=0;p.face=d>0?0:Math.PI;
  q.x=-11*d;q.z=1;q.call=1.2;
  for(const r of m.players) if(r!==p&&r!==q){r.x=15*d;r.z=10;r.st=ST.STUN;r.stT=2;}
  Object.assign(m.ball,{owner:p.i,last:p.i,x:-19.58*d,y:1.1,z:0});p.hold=1.1;
  m.keeper(p,DT);
  assert.equal(m.ball.to,q.i,'valid called human should receive pass');
  assert.ok(m.ball.vx*d>4);assert.equal(m.ctrl.get('h'),q.i);
  console.log('GK regular target',team,'OK');
}
for (const allowSwitch of [true,false]) {
  const m=setup(5,0,allowSwitch);m.phase=PH.PLAY;const p=m.players[1], bot=m.players[2];
  m.take(bot);assert.equal(m.ctrl.get('h'),1);assert.equal(p.human,'h');assert.equal(bot.human,null);
  m.take(m.players[6]);m.ball.x=15;m.ball.z=10;p.x=-10;p.z=-10;
  m.human(p,{mx:0,mz:0,b:B.PASS,press:B.PASS,rel:0},false,DT);
  assert.equal(m.ctrl.get('h'),1,'pass off possession should not switch');
  m.switchTo('h',6);assert.equal(m.ctrl.get('h'),1,'no cross team switch');
  m.switchTo('h',2);assert.equal(m.ctrl.get('h'),allowSwitch?2:1,'solo manual switch only');
  assert.equal(m.addHuman('h',1,2),false,'duplicate pid must not overwrite');
  assert.equal(m.addHuman('x',0,5),false,'invalid slot');
  m.addHuman('guest',1,2);const guest=m.players[7];assert.equal(guest.human,'guest');
  m.take(m.players[8]);assert.equal(m.ctrl.get('guest'),7);
  m.removeHuman('guest');assert.equal(guest.human,null);assert.equal(m.ctrl.has('guest'),false);
  console.log('control ownership',allowSwitch?'solo':'online','OK');
}
// Gestes où le ballon quitte le pied : il retombe devant le joueur, qui le reprend, et le défenseur est éliminé un instant.
for (const [b, dz, dx, nom, tour] of [[B.HOOK, 0, 1.6, 'Sombrero', 1], [B.TRICK, 0, 1.6, 'Petit pont', 2], [B.TRICK, 0, -9, 'Rainbow flick', 3], [B.HOOK, 1, -9, 'Élastico', 4]]) {
  const m = setup(5, 0), p = m.players[1]; m.phase = PH.PLAY; for (const r of m.players) if (r !== p) { r.x = r.s ? -15 : r.t ? 20 : -20; r.z = r.s ? 11 : 0; } const d = m.players[6]; p.x = -6; p.z = 0; p.face = 0; d.x = p.x + dx; d.z = 0; m.take(p); m.events.length = 0;
  for (let i = 0; i < 20; i++) { m.input('h', 1, 0, B.SHIELD); m.step(); } d.x = p.x + dx; d.z = p.z; d.st = 0; p.face = 0; m.input('h', dz ? 0 : 1, dz, B.SHIELD | b); m.step(); assert.equal(p.tour, tour, nom); assert.equal(unpack(m.pack()).players[1].tour, tour, nom + ' transmis aux invités'); if (dx > 0) assert.equal(d.st, ST.STUN, nom + ' élimine le défenseur'); let h = 0, t = 0; for (; t < 150 && (t < 3 || m.ball.owner !== p.i); t++) { m.input('h', dz ? 0 : 1, dz, 0); m.step(); h = Math.max(h, m.ball.y); } assert.ok(m.ball.owner === p.i, nom + ' : ballon repris'); if (tour % 2 === 1) assert.ok(h > 1.9, nom + ' passe au-dessus : ' + h); assert.equal(m.ctrl.get('h'), 1); console.log(nom, 'OK, ballon repris après', (t / 60).toFixed(2), 's, hauteur', h.toFixed(1), 'm');
}
console.log('16 deterministic regressions passed');
