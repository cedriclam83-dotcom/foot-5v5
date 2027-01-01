import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { writeFile, unlink } from 'node:fs/promises'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { pathToFileURL } from 'node:url';
// Headless structural QA; mock only Canvas rasterisation & JPEG decoding, not Three.js rig or mixer.
const grad={addColorStop(){}};
const ctx=new Proxy({}, {get(t,k){if(k==='createImageData') return (w,h)=>({data:new Uint8ClampedArray(w*h*4)});if(k==='createRadialGradient'||k==='createLinearGradient')return ()=>grad;if(k==='measureText')return ()=>({width:100});return ()=>{};}});
class Img{
 constructor(){this.ev={};this.width=1024;this.height=1024;}
 addEventListener(k,f){this.ev[k]=f;}removeEventListener(k){delete this.ev[k];}
 set src(u){this.url=u;queueMicrotask(()=>this.ev.load?.());}
}
globalThis.document={createElement(type){return type==='canvas'?{width:0,height:0,getContext:()=>ctx}:new Img()},createElementNS(ns,type){return this.createElement(type);}};
globalThis.self=globalThis;
let path=join(tmpdir(),'foot-classic-smoke-'+process.pid+'.mjs');
const result=await build({entryPoints:['src/classic-player.js'],bundle:true,format:'esm',write:false,platform:'node',loader:{'.jpg':'dataurl'}});
await writeFile(path,result.outputFiles[0].text);
try {
 const {createClassic,classicStatus}=await import(pathToFileURL(path).href);
 for(let i=0;i<100&&classicStatus()==='loading';i++) await new Promise(r=>setTimeout(r,25));
 assert.equal(classicStatus(),'ready');
 const names=['gardien','magma','granit','volt','nova'];
 for(let team=0;team<2;team++) for(let i=0;i<5;i++){
 const c=createClassic(i,team);assert.equal(c.g.name,'classic-original:'+names[i]);
 let bones=[],skinned=[];c.g.traverse(x=>{if(x.isBone)bones.push(x);if(x.isSkinnedMesh)skinned.push(x)});
 assert.ok(bones.length>20);assert.ok(skinned.length>=6);
 const p={i,ch:i,st:0,stT:0,vx:0,vz:0,x:0,z:0,face:0,aura:0,diveY:1,diveD:1,volK:2,hook:0};
 for(let st=0;st<=10;st++){p.st=st;p.stT=.6;p.vx=st===0?8:0;const before=bones.map(x=>x.quaternion.toArray());for(let n=0;n<12;n++){c.pose(p,1/60);c.g.updateMatrixWorld(true);}assert.ok(bones.some((x,j)=>x.quaternion.toArray().some((v,k)=>Math.abs(v-before[j][k])>.0001)),'pas de mouvement '+names[i]+' ST'+st);assert.ok(bones.every(x=>x.matrixWorld.elements.every(Number.isFinite)));}
 console.log(team,names[i],bones.length,'bones',skinned.length,'skin meshes, 11 visual states animated');c.dispose();
 }
} finally {await unlink(path)}
