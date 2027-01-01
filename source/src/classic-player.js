// Original character artwork and motions from Cédric's archived browser game.
import * as T from 'three';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ST } from './sim.js';
import { CORPS } from './classic-assets/corps.js';
import { HUM } from './classic-assets/humains.js';
import { MOUV } from './classic-assets/mouvements.js';
import peau_gardien from './classic-assets/peau-gardien.jpg';
import peau_granit from './classic-assets/peau-granit.jpg';
import peau_magma from './classic-assets/peau-magma.jpg';
import peau_nova from './classic-assets/peau-nova.jpg';
import peau_volt from './classic-assets/peau-volt.jpg';
import pouvoir_gardien from './classic-assets/pouvoir-gardien.jpg';
import pouvoir_granit from './classic-assets/pouvoir-granit.jpg';
import pouvoir_magma from './classic-assets/pouvoir-magma.jpg';
import pouvoir_nova from './classic-assets/pouvoir-nova.jpg';
import pouvoir_volt from './classic-assets/pouvoir-volt.jpg';
import relief_granit from './classic-assets/relief-granit.jpg';
import relief_magma from './classic-assets/relief-magma.jpg';
const rnd=(a,b)=>a+Math.random()*(b-a),lerp=(a,b,k)=>a+(b-a)*k,cl=(v,a,b)=>Math.min(b,Math.max(a,v)),C=c=>new T.Color(c);

const V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI;
const P=[
 {n:'Granit',r:'Défenseur',s:'Séisme',cross:1,c:'#e0a868',c2:'#7dffb0',w:1.1,h:1.1},
 {n:'Nova',r:'Milieu',s:'Comète',cross:1,c:'#b48cff',c2:'#e8f4ff',w:.96,h:.97},
 {n:'Volt',r:'Ailier',s:'Foudre',c:'#ffd52e',c2:'#58e6ff',w:.98,h:1},
 {n:'Magma',r:'Buteur',s:'Éruption',c:'#ff6a1f',c2:'#4aa8ff',w:1.04,h:1.06}];
const cv=(w,h,f,rx,ry,lin)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(!lin)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rx){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry)}return t};
const N=256,g0=[...Array(4)].map(()=>Float32Array.from({length:4096},Math.random));
function noise(x,y,f,o){x=x/N*f;y=y/N*f;const i=Math.floor(x),j=Math.floor(y),s=t=>t*t*(3-2*t),u=s(x-i),v=s(y-j),q=(a,b)=>g0[o][((a%f+f)%f)*64+((b%f+f)%f)];return lerp(lerp(q(i,j),q(i+1,j),u),lerp(q(i,j+1),q(i+1,j+1),u),v)}
const pix=(f,lin,r=1)=>cv(N,N,g=>{const d=g.createImageData(N,N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const c=f(x,y),k=(y*N+x)*4;d.data[k]=c[0];d.data[k+1]=c[1];d.data[k+2]=c[2];d.data[k+3]=255}g.putImageData(d,0,0)},r,r,lin);
const fb=(x,y)=>noise(x,y,8,0)*.5+noise(x,y,16,1)*.27+noise(x,y,32,2)*.15+noise(x,y,64,3)*.08;
const seeds=[...Array(34)].map(()=>[rnd(0,N),rnd(0,N)]);
function crack(x,y){x+=(noise(x,y,16,1)-.5)*22;y+=(noise(x,y,16,2)-.5)*22;let a=1e9,b=1e9;for(const s of seeds){let dx=Math.abs(x-s[0])%N,dy=Math.abs(y-s[1])%N;dx=Math.min(dx,N-dx);dy=Math.min(dy,N-dy);const d=Math.hypot(dx,dy);if(d<a){b=a;a=d}else if(d<b)b=d}return b-a}
const CR=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++)CR[y*N+x]=crack(x,y);
const g1=v=>[v,v,v],bumpN=pix((x,y)=>g1(fb(x,y)*255),1,3),
 bumpR=pix((x,y)=>g1(cl(CR[y*N+x]*22,0,140)+fb(x,y)*115),1,2.4);

const M=(c,o)=>new T.MeshStandardMaterial({color:C(c),roughness:.7,envMapIntensity:.8,...o}),B=(c,o)=>new T.MeshBasicMaterial({color:C(c),...o});
const mesh=(g,m,x=0,y=0,z=0,p,sh=1)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!!sh;if(p)p.add(o);return o};

function geo(pos,uv,idx){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
/* tubes effilés fusionnés : [points, r0, r1] */
function tubes(list,rad=7,seg=9){const p=[],u=[],ix=[];for(const[pts,r0,r1]of list){const c=new T.CatmullRomCurve3(pts),f=c.computeFrenetFrames(seg),o=p.length/3;for(let i=0;i<=seg;i++){const q=c.getPoint(i/seg),r=lerp(r0,r1,i/seg);for(let j=0;j<=rad;j++){const a=j/rad*2*PI,n=f.normals[i],b=f.binormals[i];p.push(q.x+r*(Math.cos(a)*n.x+Math.sin(a)*b.x),q.y+r*(Math.cos(a)*n.y+Math.sin(a)*b.y),q.z+r*(Math.cos(a)*n.z+Math.sin(a)*b.z));u.push(j/rad,i/seg*2)}}
 const W=rad+1;for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=o+i*W+j;ix.push(a,a+1,a+W,a+1,a+W+1,a+W)}}return geo(p,u,ix)}
/* ---- joueurs ---- */
let SRC,ANI;
function prep(gl){SRC=gl.scene;ANI=gl.animations;const ms=[];SRC.traverse(m=>m.isSkinnedMesh&&ms.push(m));const pos=[],nor=[],uv=[],si=[],sw=[],parts={skin:[],sock:[],boot:[]};
 for(const m of ms){const g=m.geometry,a=g.attributes,o=pos.length/3,dom=[];for(let v=0;v<a.position.count;v++){const x=a.position.getX(v),y=a.position.getY(v),z=a.position.getZ(v);pos.push(x,y,z);nor.push(a.normal.getX(v),a.normal.getY(v),a.normal.getZ(v));if(y>1.2&&Math.abs(x)>.12)uv.push(Math.abs(x)/.28,Math.atan2(z+.05,y-1.44)*.05/.28);else uv.push(Math.atan2(x-Math.sign(x)*.088,z)*.06/.28,y/.28);
   let b=0,mx=-1;for(const f of['getX','getY','getZ','getW']){const q=a.skinWeight[f](v),j=a.skinIndex[f](v);si.push(j);sw.push(q);if(q>mx){mx=q;b=j}}dom.push(m.skeleton.bones[b].name)}
  for(let i=0;i<g.index.count;i+=3){const v=g.index.getX(i),n=dom[v],y=a.position.getY(v);if(/Head|Eye|Spine|Hips|Shoulder/.test(n)||/(Left|Right)Arm$/.test(n)&&Math.abs(a.position.getX(v))<.27||/UpLeg/.test(n)&&y>.68)continue;
   const t=/Foot|Toe/.test(n)?'boot':/LeftLeg|RightLeg/.test(n)&&y<.46?'sock':'skin';parts[t].push(o+v,o+g.index.getX(i+1),o+g.index.getX(i+2))}}
 const at={position:new T.Float32BufferAttribute(pos,3),normal:new T.Float32BufferAttribute(nor,3),uv:new T.Float32BufferAttribute(uv,2),skinIndex:new T.Uint16BufferAttribute(si,4),skinWeight:new T.Float32BufferAttribute(sw,4)};
 const out={};for(const k in parts){const g=new T.BufferGeometry();for(const n in at)g.setAttribute(n,at[n]);g.setIndex(parts[k]);out[k]=g}
 /* maillot et short : tissu ample, suit le squelette */
 const bn=ms[0].skeleton.bones.map(b=>b.name),bi=n=>bn.findIndex(b=>b.endsWith(n));
 function cloth(rings){const p=[],u=[],ix=[],I=[],W=[];for(const r of rings){const o=p.length/3,n=r.length,A=40;r.forEach((q,i)=>{for(let j=0;j<=A;j++){const a=j/A*2*PI,v=q.f(a,i);p.push(v.x,v.y,v.z);u.push(...q.uv(j/A));const w=q.w;I.push(w[0],w[1],0,0);W.push(1-w[2],w[2],0,0)}});for(let i=0;i<n-1;i++)for(let j=0;j<A;j++){const a=o+i*(A+1)+j;ix.push(a,a+A+1,a+1,a+1,a+A+1,a+A+2)}}
  const g=geo(p,u,ix);g.setAttribute('skinIndex',new T.Uint16BufferAttribute(I,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(W,4));return g}
 const sp=[['Hips',1.02],['Spine',1.12],['Spine1',1.22],['Spine2',1.33]].map(a=>[bi(a[0]),a[1]]);
 const wy=y=>{for(let i=0;i<3;i++)if(y<sp[i+1][1])return y<sp[i][1]?[sp[i][0],sp[i][0],0]:[sp[i][0],sp[i+1][0],(y-sp[i][1])/(sp[i+1][1]-sp[i][1])];return[sp[3][0],sp[3][0],0]};
 const se=(a,w,d)=>{const c=Math.cos(a),s=Math.sin(a),e=.86;return[Math.sign(s)*Math.abs(s)**e*w,Math.sign(c)*Math.abs(c)**e*d]};
 const prof=[[.88,.2,.156,.008],[.94,.19,.148,.008],[1.03,.174,.132,.008],[1.1,.16,.118,.008],[1.17,.16,.118,.012],[1.24,.168,.124,.016],[1.31,.178,.13,.012],[1.37,.184,.128,.002],[1.42,.178,.112,-.012],[1.455,.155,.102,-.018],[1.485,.115,.094,-.018],[1.508,.085,.084,-.016],[1.526,.079,.08,-.013]];
 const torso=prof.map(([y,w,d,z])=>({w:wy(y),uv:t=>[t,(y-.88)/.65],f:a=>{const fo=1+.022*Math.sin(a*7+y*24)*cl((1.35-y)*4,0,1)+.012*Math.sin(a*13-y*40),[x,q]=se(a,w*fo,d*fo);return V(x,y,q+z)}}));
 const sleeve=s=>[.1,.14,.18,.22,.27,.32,.35].map((x,i)=>({w:[bi('Spine2'),bi((s>0?'Left':'Right')+'Arm'),cl((x-.09)/.09,0,1)],uv:t=>[.02+t*.02,.5+i*.05],f:a=>{const r=[.06,.085,.09,.088,.085,.086,.088][i]*(1+.05*Math.sin(a*5+i));return V(s*x,1.44+Math.cos(a*-s)*r-(i<2?.012:.004),-.045+Math.sin(a*-s)*r*1.05)}}));
 out.shirt=cloth([torso,sleeve(1),sleeve(-1)]);
 const pel=[1.02,.98,.94,.9,.86].map((y,i)=>({w:[bi('Hips'),bi('Hips'),0],uv:t=>[t,.9],f:a=>{const[x,z]=se(a,.148+i*.007,.11+i*.004);return V(x,y,z+.006)}}));
 const leg=s=>[.97,.92,.86,.8,.73,.66,.6].map((y,i)=>({w:[bi('Hips'),bi((s>0?'Left':'Right')+'UpLeg'),cl(.35+i*.22,0,1)],uv:t=>[t,1-i/6.5],f:a=>{const r=[.06,.078,.094,.103,.109,.115,.12][i]*(1+.035*Math.sin(a*6+y*20));return V(s*(.088+i*.0035)+Math.sin(a)*r*.92,y,Math.cos(a)*r*1.12+.004)}}));
 out.shorts=cloth([pel,leg(1),leg(-1)]);out.bones=bn;return out}
/* mouvements de foot (Google Research Football, Apache 2.0) adaptés à notre squelette */
const Q=T.Quaternion,qa=(x,y,z,w)=>new Q(x,z,-y,w).normalize();
function samp(keys,f,w){let i=0;while(i<keys.length-2&&keys[i+1][0]<=f)i++;const a=keys[i],b=keys[Math.min(i+1,keys.length-1)],t=b[0]>a[0]?cl((f-a[0])/(b[0]-a[0]),0,1):0;return w?qa(a[1],a[2],a[3],a[4]).slerp(qa(b[1],b[2],b[3],b[4]),t):V(lerp(a[1],b[1],t),lerp(a[3],b[3],t),-lerp(a[2],b[2],t))}
function motions(){SRC.updateMatrixWorld(true);const bones={},rest={};SRC.traverse(b=>{if(b.isBone){const n=b.name.replace(/mixamorig:?/,'');bones[n]=b;rest[n]=b.getWorldQuaternion(new Q())}});const pr0=bones.Hips.parent.getWorldQuaternion(new Q()),hip=bones.Hips.position.clone(),I=new Q();
 const dn={L:new Q().setFromAxisAngle(V(0,0,1),-PI/2),R:new Q().setFromAxisAngle(V(0,0,1),PI/2)},hand=ANI.find(a=>a.name=='idle').tracks.filter(t=>/Hand.+\d\.quaternion/.test(t.name)),out={};
 const order=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot'],par={Spine:'Hips',Spine1:'Spine',Spine2:'Spine1',Neck:'Spine2',Head:'Neck',LeftShoulder:'Spine2',LeftArm:'LeftShoulder',LeftForeArm:'LeftArm',LeftHand:'LeftForeArm',RightShoulder:'Spine2',RightArm:'RightShoulder',RightForeArm:'RightArm',RightHand:'RightForeArm',LeftUpLeg:'Hips',LeftLeg:'LeftUpLeg',LeftFoot:'LeftLeg',RightUpLeg:'Hips',RightLeg:'RightUpLeg',RightFoot:'RightLeg'};
 const LST=Object.keys(MOUV).map(n=>[n,n,0]);for(const n of['plonge','plongehaut','plongebas'])LST.push([n+'_m',n,1]);
 for(const[name,src,mirr]of LST){const m=MOUV[src],loop=/drib|jog|sprint/.test(name),n=loop?m.n*2:m.n,st=2,F=[];
  const at=f=>{const mir=mirr||loop&&f>=m.n;if(mir&&!mirr)f-=m.n;const j=i=>samp(m.k[i],f,1),J=[0,1,2,3,4,5,6,7,8,9,10,11,12,13].map(i=>i?j(i):samp(m.k[0],f));if(!mir)return J;
   const mq=q=>new Q(q.x,-q.y,-q.z,q.w),K=J.map((q,i)=>i?mq(q):V(-q.x,q.y,q.z));return[K[0],K[1],K[2],K[3],K[6],K[7],K[4],K[5],K[11],K[12],K[13],K[8],K[9],K[10]]};
  const cnt=Math.round(n/st);for(let i=0;i<=cnt;i++)F.push(at(loop&&i==cnt?0:Math.min(n,i*st)));
  /* lissage : évite les à-coups entre les poses clés */
  const sm=F.map((fr,i)=>fr.map((q,k)=>{const g=o=>{let a=i+o;if(loop)a=(a+cnt)%cnt;return F[cl(a,0,F.length-1)][k]};if(!k)return g(0).clone().multiplyScalar(2).add(g(-1)).add(g(1)).multiplyScalar(.25);return q.clone().slerp(g(-1).clone().slerp(g(1),.5),.4)}));
  const tm=[],tr={};order.forEach(b=>tr[b]=[]);const hp=[];
  sm.forEach((J,i)=>{tm.push(i*st/100);const[p,bo,mi,ne,ls,le,rs,re,lt,lk,la,rt,rk,ra]=J,mul=(...q)=>q.reduce((a,b)=>a.multiply(b),new Q()),G={};
   G.Hips=bo.clone();G.Spine=mul(bo,I.clone().slerp(mi,.34));G.Spine1=mul(bo,I.clone().slerp(mi,.67));G.Spine2=mul(bo,mi);G.Neck=mul(G.Spine2,I.clone().slerp(ne,.4));G.Head=mul(G.Spine2,ne);
   G.LeftShoulder=G.RightShoulder=G.Spine2;const L=mul(G.Spine2,ls),R=mul(G.Spine2,rs),L2=mul(L,le),R2=mul(R,re);G.LeftArm=mul(L,dn.L);G.LeftForeArm=G.LeftHand=mul(L2,dn.L);G.RightArm=mul(R,dn.R);G.RightForeArm=G.RightHand=mul(R2,dn.R);
   G.LeftUpLeg=mul(bo,lt);G.LeftLeg=mul(G.LeftUpLeg,lk);G.LeftFoot=mul(G.LeftLeg,la);G.RightUpLeg=mul(bo,rt);G.RightLeg=mul(G.RightUpLeg,rk);G.RightFoot=mul(G.RightLeg,ra);
   const Wd={};for(const b of order){Wd[b]=mul(G[b],rest[b]);const pw=par[b]?Wd[par[b]]:pr0,q=pw.clone().invert().multiply(Wd[b]),t=tr[b];if(t.length&&q.x*t[t.length-4]+q.y*t[t.length-3]+q.z*t[t.length-2]+q.w*t[t.length-1]<0)q.set(-q.x,-q.y,-q.z,-q.w);t.push(q.x,q.y,q.z,q.w)}
   const d=V(0,p.y*100,0).applyQuaternion(pr0.clone().invert());hp.push(hip.x+d.x,hip.y+d.y,hip.z+d.z)});
  const tk=order.map(b=>new T.QuaternionKeyframeTrack(bones[b].name+'.quaternion',tm,tr[b]));tk.push(new T.VectorKeyframeTrack(bones.Hips.name+'.position',tm,hp));hand.forEach(h=>tk.push(new T.QuaternionKeyframeTrack(h.name,[0],[...h.values.slice(0,4)])));
  out[name]=new T.AnimationClip(name,n/100,tk)}return out}
let MO;const NUM=[4,8,7,9,1];let GEO;
function kitT(team,k){return cv(1024,512,(g,w,h)=>{const gk=k==4,a=gk?(team?'#17a673':'#f2b705'):team?'#b3121f':'#1238c4',b=gk?(team?'#128a5f':'#dba400'):team?'#8d0c18':'#0c2a9c';g.fillStyle=a;g.fillRect(0,0,w,h);g.fillStyle=b;for(let i=0;i<16;i+=2)g.fillRect(i*w/16,0,w/16,h);
 g.fillStyle='#f3f5fa';g.fillRect(0,h-14,w,14);g.fillRect(0,0,w,26);g.textAlign='center';g.font='700 210px Rubik,Arial';g.fillText(NUM[k],w/2,h*.62);g.font='700 44px Rubik,Arial';g.fillText(PG[k].n.toUpperCase(),w/2,h*.24);g.font='700 74px Rubik,Arial';g.fillText(NUM[k],70,h*.42);g.fillText(NUM[k],w+70,h*.42)})}
const SH=[{b:'#3b4046',a:'#37e08a',s:'#15181b',l:'#d8ffe9'},{b:'#5a2fb0',a:'#7fe9ff',s:'#f2f5ff',l:'#ffffff'},{b:'#f7cf1d',a:'#101318',s:'#101318',l:'#101318'},{b:'#17120f',a:'#ff5a12',s:'#ff5a12',l:'#ffb27a'},{b:'#f4f6f8',a:'#ff5a36',s:'#22262e',l:'#22262e'}];
const shT=SH.map(c=>cv(512,256,(g,w,h)=>{g.fillStyle=c.b;g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=i%2?'rgba(255,255,255,.05)':'rgba(0,0,0,.07)';g.fillRect(rnd(0,w),rnd(0,h),rnd(2,7),2)}
 g.strokeStyle=c.a;g.lineWidth=20;for(let i=0;i<3;i++){g.beginPath();g.moveTo(w*(.40+i*.10),h*.78);g.lineTo(w*(.32+i*.10),h*.30);g.stroke()}
 g.fillStyle=c.a;g.fillRect(0,h*.30,w*.10,h*.46);g.fillStyle='rgba(0,0,0,.28)';g.fillRect(w*.72,h*.42,4,h*.4);g.fillStyle=c.s;g.fillRect(0,h*.80,w,h*.20);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(0,h*.80,w,4);g.fillStyle=c.a;g.fillRect(0,0,w,h*.10)}));
let bootG,bootTop;function bootGeo(){if(bootG)return bootG;const s=GEO.boot,p=s.attributes.position,n=s.attributes.normal,id=s.index.array,g=new T.BufferGeometry(),mp=new Map(),P1=[],N1=[],U=[],SI=[],SW=[],I1=[];for(const v of id){if(!mp.has(v)){mp.set(v,mp.size);const x=p.getX(v),y=p.getY(v),z=p.getZ(v),e=.0055;P1.push(x+n.getX(v)*e,Math.max(-.012,y+n.getY(v)*e),z+n.getZ(v)*e);N1.push(n.getX(v),n.getY(v),n.getZ(v));U.push(cl((z+.085)/.285,0,1),cl((y+.012)/.125,0,1));for(const q of['getX','getY','getZ','getW']){SI.push(s.attributes.skinIndex[q](v));SW.push(s.attributes.skinWeight[q](v))}}I1.push(mp.get(v))}
 g.setAttribute('position',new T.Float32BufferAttribute(P1,3));g.setAttribute('normal',new T.Float32BufferAttribute(N1,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(SI,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(SW,4));g.setIndex(I1);
 bootTop=z=>{let m=0;for(let i=0;i<P1.length;i+=3)if(Math.abs(P1[i]-.085)<.018&&Math.abs(P1[i+2]-z)<.014)m=Math.max(m,P1[i+1]);return m||.05};return bootG=g}
function shoes(q,sk,k){const c=SH[k],lm=M(c.l,{roughness:.8}),sm=M(c.s,{roughness:.45}),am=M(c.a,{roughness:.5});for(const[n,x]of[['Left',.08],['Right',-.08]]){const grp=b=>{const g=new T.Group();g.matrixAutoUpdate=false;g.matrix.copy(sk.boneInverses[sk.bones.indexOf(b)]);b.add(g);return g},F0=grp(q[n+'Foot']),T0=grp(q[n+'ToeBase']);
  for(let i=0;i<4;i++){const z=.022+i*.019,y=bootTop(z)+.001,e=mesh(new T.CylinderGeometry(.0026,.0026,.036-i*.003,6),lm,x,y,z,F0,0);e.rotation.z=PI/2+(i%2?.16:-.16)}
  for(const s of[-1,1]){const e=mesh(new T.TorusGeometry(.011,.0021,5,12),lm,x+s*.010,bootTop(.022)+.005,.016,F0,0);e.rotation.set(1.2,s*.5,0)}
  const cu=mesh(new T.TorusGeometry(.043,.0085,8,22),am,x,.092,-.02,F0);cu.rotation.x=PI/2-.12;cu.scale.set(.95,1.16,1);
  for(const[a,z,t]of[[-.02,-.055,0],[.02,-.055,0],[-.022,.075,1],[.022,.075,1],[-.02,.115,1],[.02,.115,1],[0,.145,1]])mesh(new T.CylinderGeometry(.0075,.005,.012,7),sm,x+a,-.012,z,t?T0:F0,0)}}
const PG=[...P,{n:'Gardien',w:1.02,h:1.08}];
/* ---- humains : corps MakeHuman (CC0), peaux et cheveux faits pour le jeu ---- */
const HN=['granit','nova','volt','magma','gardien'],hbuf=Uint8Array.from(atob(HUM.bin),c=>c.charCodeAt(0)).buffer,HT={i2:Int16Array,i1:Int8Array,u2:Uint16Array,u1:Uint8Array},hv=a=>new HT[a[2]](hbuf,a[0],a[1]);HUM.bin='';
const TL=new T.TextureLoader(),ltex=(u,srgb)=>new Promise((ok,reject)=>{const t=TL.load(u,()=>ok(t),undefined,()=>reject(new Error('Texture originale indisponible')));if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8});let HTX;
const loadHum=()=>Promise.all([ltex(peau_granit,1),ltex(pouvoir_granit,1),ltex(peau_nova,1),ltex(pouvoir_nova,1),ltex(peau_volt,1),ltex(pouvoir_volt,1),ltex(peau_magma,1),ltex(pouvoir_magma,1),ltex(peau_gardien,1),ltex(pouvoir_gardien,1),ltex(relief_granit),ltex(relief_magma)]).then(a=>HTX=a);
const hsh={};function hgeo(k,g){const id=k+g;if(hsh[id])return hsh[id];const q=new T.BufferGeometry(),c=HUM.c[HN[k]][g],m=HUM[g];q.setAttribute('position',new T.BufferAttribute(Float32Array.from(hv(c[0]),x=>x/16383.5),3));q.setAttribute('normal',new T.BufferAttribute(Float32Array.from(hv(c[1]),x=>x/127),3));
 if(m.uv){q.setAttribute('uv',new T.BufferAttribute(Float32Array.from(hv(m.uv),x=>x/65535),2));q.setAttribute('skinIndex',new T.BufferAttribute(Uint16Array.from(hv(m.si)),4));q.setAttribute('skinWeight',new T.BufferAttribute(Float32Array.from(hv(m.sw),x=>x/255),4))}
 else{const p=q.attributes.position,u=new Float32Array(p.count*2),E=HUM.c[HN[k]].E;for(let i=0;i<p.count;i++){u[i*2]=Math.atan2(p.getX(i),p.getZ(i)-E[2]+.08)*2.2;u[i*2+1]=(p.getY(i)-E[1])*5}q.setAttribute('uv',new T.BufferAttribute(u,2))}q.setIndex(new T.BufferAttribute(hv(m.ix),1));return hsh[id]=q}
const hairT=cv(512,512,(g,w,h)=>{g.fillStyle='#b8b8b8';g.fillRect(0,0,w,h);for(let i=0;i<5200;i++){const x=rnd(0,w),y=rnd(-60,h),v=Math.floor(rnd(70,255));g.strokeStyle=`rgba(${v},${v},${v},.5)`;g.lineWidth=rnd(.6,1.8);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+rnd(-7,7),y+40,x+rnd(-9,9),y+rnd(50,110));g.stroke()}},2,1),
 irisT=['#3fdc8a','#8fe8ff','#ffd83a','#ff7a1e','#5b4630'].map(c=>cv(128,128,g=>{g.fillStyle='#e9e4df';g.fillRect(0,0,128,128);const a=g.createRadialGradient(64,64,4,64,64,64);a.addColorStop(0,'#000');a.addColorStop(.36,'#050505');a.addColorStop(.41,c);a.addColorStop(.8,c);a.addColorStop(.95,'#15110e');a.addColorStop(1,'#15110e');g.fillStyle=a;g.beginPath();g.arc(64,64,64,0,7);g.fill();g.globalAlpha=.35;for(let i=0;i<70;i++){const t=rnd(0,6.28);g.strokeStyle=i%2?'#000':'#fff';g.lineWidth=.8;g.beginPath();g.moveTo(64+Math.cos(t)*27,64+Math.sin(t)*27);g.lineTo(64+Math.cos(t)*56,64+Math.sin(t)*56);g.stroke()}}));
function perso(k,team){const gk=k==4,d=PG[k],g=new T.Group(),b=new T.Group(),inn=cloneSkeleton(SRC);g.add(b);b.add(inn);const sc=1.62*d.h;inn.scale.multiply(V(d.w*sc/d.h,sc,d.w*sc/d.h));inn.rotation.y=PI/2;b.position.y=1.5;inn.position.y=-1.5;
 const o={g,b,inn,k,x:0,z:0,y:0,a:0,run:0,kick:0,arm:0};let old=[];inn.traverse(m=>m.isSkinnedMesh&&old.push(m));const sk=old[0].skeleton,par=old[0].parent,q=o.q={};sk.bones.forEach(z=>q[z.name.replace(/mixamorig:?/,'')]=z);old.forEach(m=>m.parent.remove(m));
 const add=(ge,mt)=>{const s=new T.SkinnedMesh(ge,mt);s.castShadow=s.receiveShadow=true;s.frustumCulled=false;par.add(s);s.bind(sk,s.matrixWorld);s.bindMatrix.identity();s.bindMatrixInverse.identity();return s};
 const H1=HUM.c[HN[k]],kc=gk?(team?'#0f7d55':'#d99a00'):team?'#b3121f':'#1238c4';
 o.sk=M(gk&&!team?'#c08f78':'#ffffff',{map:HTX[k*2],roughness:[.93,.36,.46,.82,.52][k],envMapIntensity:.65,bumpMap:k==0?HTX[10]:k==3?HTX[11]:null,bumpScale:k==0?.026:.026,emissive:C('#ffffff'),emissiveMap:HTX[k*2+1],emissiveIntensity:[.6,1.7,2,1.5,0][k]});add(hgeo(k,'skin'),o.sk);
 add(hgeo(k,'sock'),M(kc,{bumpMap:bumpN,bumpScale:.01,roughness:.9}));add(hgeo(k,'lash'),M('#0c0806',{side:T.DoubleSide,roughness:1})).castShadow=false;
 add(bootGeo(),M('#ffffff',{map:shT[k],roughness:.34,envMapIntensity:1}));shoes(q,sk,k);
 add(GEO.shirt,M('#ffffff',{map:kitT(team,k),bumpMap:bumpN,bumpScale:.012,roughness:.72,side:T.DoubleSide}));add(GEO.shorts,M(gk?'#15181f':team?'#f0eeee':'#f2f4fa',{bumpMap:bumpN,bumpScale:.012,roughness:.8,side:T.DoubleSide}));
 /* yeux et cheveux : fixés à la tête */
 const hb=sk.boneInverses[sk.bones.indexOf(q.Head)],hd=new T.Group();hd.matrixAutoUpdate=false;hd.matrix.copy(hb);q.Head.add(hd);const hm=(ge,m,x=0,y=0,z=0)=>{const e=mesh(ge,m,x,y,z,hd);e.receiveShadow=true;e.castShadow=false;return e};
 for(const e of H1.eyes){hm(new T.SphereGeometry(H1.er*.985,20,16),M('#ece6e0',{roughness:.22}),...e).castShadow=false;const ir=hm(new T.SphereGeometry(H1.er*1.0,20,12,0,2*PI,0,.47),M('#ffffff',{map:irisT[k],roughness:.06,emissive:C('#ffffff'),emissiveMap:irisT[k],emissiveIntensity:gk?0:.55}),...e);ir.castShadow=false;const u=ir.geometry.attributes.uv,p=ir.geometry.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,.5+p.getX(i)/H1.er/.92,.5+p.getZ(i)/H1.er/.92);ir.rotation.x=PI/2}
 const hc=['#5c5a57','#1c6f86','#e0b22a','#160c0a',team?'#38241a':'#120d0a'][k],hM=M(hc,{emissive:C(['#000','#0a4a66','#7a4a00','#2a0800','#000'][k]),emissiveIntensity:.5,map:hairT,bumpMap:hairT,bumpScale:.004,roughness:.62,envMapIntensity:.6});if(k)hm(hgeo(k,'hair'),hM);
 const pt=H1.pts,L=[],L2=[],E=H1.E,hs=H1.hs,tuft=(n,f)=>{for(let i=0;i<Math.min(n,pt.length);i++){const a=pt[i],p=V(a[0],a[1],a[2]),m=V(a[3],a[4],a[5]);f(p,m,i)}};
 if(k==2)tuft(260,(p,m)=>{const l=rnd(.012,.024)*hs*(p.y>E[1]+.06*hs?1.2:.5),e=m.clone().multiplyScalar(.42).add(V(rnd(-.3,.3)+.35,.12,.5)).normalize();L.push([[p.clone().addScaledVector(m,-.004),p.clone().addScaledVector(e,l*.6),p.clone().addScaledVector(e,l).add(V(rnd(-.004,.004),-.002,.004))],.0062*hs,.0010])});
 if(k==3)tuft(210,(p,m)=>{const l=rnd(.012,.021)*hs*(p.y>E[1]+.06*hs?1.2:.5),e=m.clone().add(V(rnd(-.3,.3),.25,rnd(-.2,.3))).normalize(),t=p.clone().addScaledVector(e,l);L.push([[p.clone().addScaledVector(m,-.004),p.clone().addScaledVector(e,l*.5).add(V(rnd(-.002,.002),0,rnd(-.002,.002))),t],.0046*hs,.0034*hs]);if(p.y>E[1]+.075*hs&&Math.random()<.85)L2.push([[t.clone().addScaledVector(e,-.004),t.clone().addScaledVector(e,.002),t.clone().addScaledVector(e,.006)],.0038*hs,.0018*hs])});
 if(gk)tuft(240,(p,m)=>{const l=rnd(.008,.015)*hs*(p.y>E[1]+.06*hs?1.3:.5),e=m.clone().multiplyScalar(.36).add(V(.55*(team?1:-1)+rnd(-.2,.2),.1,.35)).normalize();L.push([[p.clone().addScaledVector(m,-.004),p.clone().addScaledVector(e,l*.6),p.clone().addScaledVector(e,l).add(V(0,-.003,0))],.005*hs,.0012])});
 if(k==1){const A0=V(0,E[1]+.055*hs,E[2]-.185*hs);hm(new T.TorusGeometry(.017*hs,.006*hs,8,18),M('#bfeaff',{emissive:C('#58c8ff'),emissiveIntensity:.35}),A0.x,A0.y,A0.z+.004).rotation.x=.5;for(let i=0;i<54;i++){const a=rnd(0,6.28),R0=Math.sqrt(Math.random())*.014*hs,dx=Math.cos(a)*R0,dy=Math.sin(a)*R0,l=rnd(.2,.29),P1=[A0.clone().add(V(dx,dy,.012)),A0.clone().add(V(dx*1.5,dy+.004,-.03)),A0.clone().add(V(dx*2.2,-.07+dy,-.052)),A0.clone().add(V(dx*2.4+rnd(-.008,.008),-l*.62,-.045)),A0.clone().add(V(dx*1.6+rnd(-.01,.01),-l,-.03))];L.push([P1,.0062*hs,.0022]);if(i<18)L2.push([P1.map(v=>v.clone().add(V(dx*.25,0,-.003))),.004*hs,.0016])}}
 if(L.length)hm(tubes(L,5,k==1?14:4),M(hc,{roughness:.5,envMapIntensity:.7,emissive:C(['#000','#0b5f86','#a86400','#200600','#000'][k]),emissiveIntensity:.55}));if(L2.length)hm(tubes(L2,5,k==1?14:3),k==1?M('#6fd3e8',{roughness:.4,emissive:C('#1a7fa8'),emissiveIntensity:.35}):o.tip=M('#ff7a1e',{roughness:.6,emissive:C('#ff5a00'),emissiveIntensity:1.4}));
 if(k==3)o.fire=1;
 /* Granit : crête de pierre et éclats de roche */
 if(k==0){const rk=(pa,x,y,z,s,sy=.7)=>{const ge=new T.DodecahedronGeometry(s,1),a=ge.attributes.position;for(let i=0;i<a.count;i++){const n=1+.16*Math.sin(a.getX(i)/s*4+a.getY(i)/s*5+x*90)+.1*Math.sin(a.getZ(i)/s*7);a.setXYZ(i,a.getX(i)*n,a.getY(i)*n*sy,a.getZ(i)*n)}ge.computeVertexNormals();const e=mesh(ge,rm,x,y,z,pa);e.rotation.set(x*40,y*30,z*50);e.receiveShadow=true;return e},rm=M('#7d7a75',{map:bumpR,bumpMap:bumpR,bumpScale:.004,roughness:.96}),rm2=rm;for(let i=0;i<9;i++){const t=i/8,a=lerp(.5,2.5,t);rk(hd,Math.sin(i*2.3)*.007,E[1]+.012*hs+Math.sin(a)*.106*hs,E[2]-.085*hs+Math.cos(a)*.098*hs,lerp(.011,.019,Math.sin(t*PI))*hs)}pt.slice(0,16).forEach(a=>rk(hd,a[0],a[1],a[2],rnd(.007,.012)*hs,.6));
  for(const[n,s]of[['Left',1],['Right',-1]]){for(let i=0;i<5;i++)rk(q[n+'ForeArm'],s*(5+i*4.2),3.1-i*.22,-1.2+(i%2)*2,2.7-i*.28,.55);for(let i=0;i<3;i++)rk(q[n+'Hand'],s*(7+i*1.2),1.7,-2.6+i*2.5,1.05,.6)}}
 if(gk){  const jm=M(team?'#17a673':'#f2b705',{bumpMap:bumpN,bumpScale:.012,roughness:.72}),gm1=M('#f7f7f7',{roughness:.6}),gm2=M(team?'#ff5a36':'#1f6bff',{roughness:.6});for(const[n,s]of[['Left',1],['Right',-1]]){const c1=mesh(new T.CylinderGeometry(4.3,5.6,25,16),jm,s*12.5,0,0,q[n+'ForeArm']);c1.rotation.z=-s*PI/2;const u=mesh(new T.CylinderGeometry(5.7,6.6,17,16),jm,s*19.5,0,0,q[n+'Arm']);u.rotation.z=-s*PI/2;const e=mesh(new T.SphereGeometry(5.6,18,14),jm,0,0,0,q[n+'ForeArm']);
   const g1=mesh(new T.SphereGeometry(6,18,14),gm1,s*9,0,.6,q[n+'Hand']);g1.scale.set(1.55,.6,1.12);const g2=mesh(new T.CylinderGeometry(4.6,4.9,5,16),gm2,s*.5,0,0,q[n+'Hand']);g2.rotation.z=PI/2;for(let i=0;i<4;i++){const d=mesh(new T.CylinderGeometry(1.5,1.3,8,10),gm1,s*18.5,0,-3.6+i*2.7,q[n+'Hand']);d.rotation.z=PI/2}const th=mesh(new T.CylinderGeometry(1.6,1.4,7,10),gm1,s*8,0,7.4,q[n+'Hand']);th.rotation.set(1.1,0,s*-.8)}}
 o.mx=new T.AnimationMixer(inn);o.ac={};const cp=n=>ANI.find(c=>c.name==n);for(const[n,c]of[['idle',cp('idle')],['walk',cp('walk')],...Object.entries(MO)]){const a=o.ac[n]=o.mx.clipAction(c);a.setEffectiveWeight(0);if(BASE.includes(n))a.play();else{a.setLoop(T.LoopOnce);a.clampWhenFinished=true}}
 const ph0=rnd(0,.4);for(const n of['drib','jog','sprint'])o.ac[n].time=ph0;o.vx=o.vz=0;o.one=null;o.ow=0;o.busy=0;
 o.add=['RightUpLeg','RightLeg','LeftUpLeg','LeftLeg','LeftArm','RightArm','Spine1','LeftForeArm','RightForeArm'].map(n=>q[n]);o.svq=o.add.map(z=>z.quaternion.clone());return o}


const BASE=['idle','walk','drib','jog','sprint'],SP=[0,2.4,5.67,8.5,11.3];
let status='loading';
const ready=Promise.all([loadHum(),new GLTFLoader().parseAsync(Uint8Array.from(atob(CORPS),c=>c.charCodeAt(0)).buffer,'')]).then(([,gl])=>{
 GEO=prep(gl); MO=motions(); status='ready';
}).catch(e=>{status='error';console.warn('Personnages originaux indisponibles, modèles de secours conservés.',e);});
export const classicStatus=()=>status;
const K=[4,3,0,2,1];
export function createClassic(ch,team) {
 if(status!=='ready')return null;
 const o=perso(K[ch],team);o.g.scale.setScalar(.68);o.g.name='classic-original:'+HN[o.k];
 o.ac.idle.setEffectiveWeight(1);o.mx.update(.001);
 let state=null,clip=null,prevCharge=-1;
 const shared=new Set([...Object.values(hsh),...Object.values(GEO),bootG]);
 const ownedGeo=new Set(),mats=new Set();o.g.traverse(x=>{if(x.isMesh){if(!shared.has(x.geometry))ownedGeo.add(x.geometry);mats.add(x.material);}});
 function actionFor(p){
  switch(p.st){
   case ST.KICK:return 'tir';
   case ST.SLIDE:return 'glisse';
   case ST.STUN:return 'chute';
   case ST.DIVE:{const root=p.diveY>1.3?'plongehaut':p.diveY<.5?'plongebas':'plonge';const right=p.diveD*(Math.cos(p.face)>0?1:-1)>0;return root+((root==='plongebas')===right?'_m':'');}
   case ST.CHEER:return p.i%2?'joie':'joie2';
   case ST.SAD:return 'chute';
   case ST.TRICK:return p.hook?'talon':'roulette';
   case ST.VOLLEY:return p.volK===2?'retourne':p.volK===1?'tete':'tir';
   case ST.HOLD:return 'capte';
   case ST.CAST:return 'controle';
   default:return null;
  }
 }
 return {g:o.g,pose(p,dt){o.g.position.set(p.x,0,p.z);o.g.rotation.y=-p.face;
  const n=actionFor(p),sig=p.st+':'+n;
  // State transitions drive recorded motions, never physics nor input.
  if(sig!==state){state=sig;if(clip){clip.fadeOut(.10);clip=null;}
   if(n&&o.ac[n]){clip=o.ac[n];clip.reset().setEffectiveWeight(1).setEffectiveTimeScale(Math.max(.35,Math.min(3,clip.getClip().duration/Math.max(.35,p.stT||1)))).fadeIn(.08).play();}}
  const v=Math.hypot(p.vx,p.vz),w=[0,0,0,0,0];let i=0;while(i<3&&v>SP[i+1])i++;const t=cl((v-SP[i])/(SP[i+1]-SP[i]),0,1);w[i]=1-t;w[i+1]=t;
  const aim=clip?1:0;o.ow=lerp(o.ow,aim,Math.min(1,dt*12));
  BASE.forEach((name,j)=>{o.ac[name].setEffectiveWeight(w[j]*(1-o.ow)+(j===0?1e-4:0));o.ac[name].setEffectiveTimeScale(j===0?1:cl(v/(SP[j]||1),.7,1.4));});
  o.mx.update(dt);o.sk.emissiveIntensity=lerp(o.sk.emissiveIntensity,o.k===4?0:[.6,1.7,2,1.5][o.k]*(p.aura>0||p.st===ST.CAST?2.5:1),Math.min(1,dt*6));
 },dispose(){o.mx.stopAllAction();o.mx.uncacheRoot(o.inn);ownedGeo.forEach(g=>g.dispose());mats.forEach(m=>{if(m.map?.isCanvasTexture&&m.map!==hairT&&!irisT.includes(m.map)&&!shT.includes(m.map)&&m.map!==bumpR&&m.map!==bumpN)m.map.dispose();m.dispose();});}};
}
