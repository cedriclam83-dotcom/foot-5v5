import assert from 'node:assert/strict'; import {Match,PH,ST,B,DT} from '../src/sim.js';
for(const team of [0,1]) for(const size of [2,3,4,5]) for(const controlMode of ['team','individual']){
 const m=new Match({size, humans:[{pid:'h',team,slot:1}], controlMode, rnd:()=>0.5}); m.phase=PH.PLAY;
 const a=m.players[team*size+1], b=m.players[team*size+(size>2?2:1)], enemy=m.players[(1-team)*size+1];
 m.take(a); assert.equal(m.ctrl.get('h'),a.i);
 m.take(enemy); assert.equal(m.ctrl.get('h'),a.i);
 m.take(b); assert.equal(m.ctrl.get('h'),controlMode==='team'?b.i:a.i);
 assert.equal(m.players.filter(p=>p.human==='h').length,1);
 if(size>2){ m.take(a); a.x=0;a.z=0;b.x=6;b.z=1; m.ball.x=0;m.ball.z=0; m.pass(a,b,false); assert.equal(m.ctrl.get('h'),controlMode==='team'?b.i:a.i); m.switchTo('h',a.i);assert.equal(m.ctrl.get('h'),a.i);}
 const keeper=m.players[team*size];m.take(keeper);assert.equal(m.ctrl.get('h'),controlMode==='team'?keeper.i:a.i);
}
const online=new Match({size:5,humans:[{pid:'h',team:0,slot:1},{pid:'g',team:0,slot:2}],allowSwitch:false,controlMode:'team'});online.take(online.players[3]);assert.equal(online.ctrl.get('h'),1);assert.equal(online.ctrl.get('g'),2);
console.log('17 control-mode regressions passed');