// Image finale du niveau « Réaliste » : ombres de contact lues dans la profondeur, halo des projecteurs, puis étalonnage façon télévision.
import * as T from 'three'; import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'; import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'; import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'; import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'; import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', PROF = 'uniform sampler2D tD;uniform vec2 uZ;uniform vec2 uF;float zl(vec2 c){float d=texture2D(tD,c).r;return uZ.x*uZ.y/(uZ.y-d*(uZ.y-uZ.x));}vec3 pos(vec2 c){float z=zl(c);return vec3((c*2.-1.)*uF*z,-z);}';
class Contact extends Pass {
  constructor(cam) {
    super(); this.cam = cam; this.needsSwap = true; this.rt = new T.WebGLRenderTarget(4, 4, { format: T.RedFormat, depthBuffer: false }); this.rt2 = this.rt.clone(); const un = () => ({ tD: { value: null }, uZ: { value: new T.Vector2() }, uF: { value: new T.Vector2() }, uP: { value: new T.Vector2() } });
    this.a = new T.ShaderMaterial({ uniforms: un(), vertexShader: V, fragmentShader: `varying vec2 u;uniform vec2 uP;${PROF}
void main(){float z=zl(u);if(z>45.){gl_FragColor=vec4(1.);return;}vec3 p=pos(u),a=pos(u+vec2(uP.x,0.))-p,b=p-pos(u-vec2(uP.x,0.)),c=pos(u+vec2(0.,uP.y))-p,d=p-pos(u-vec2(0.,uP.y));vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d,n=normalize(cross(dx,dy));
float R=.42,r=min(R/(z*uF.y)*.5,.16),t=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831,o=0.;
for(int i=0;i<12;i++){float k=(float(i)+.5)/12.,g=t+float(i)*2.39996;vec2 q=u+vec2(cos(g)*uF.y/uF.x,sin(g))*r*k;vec3 w=pos(q)-p;float l=length(w);o+=max(0.,dot(w,n)/(l+.001)-.08-.0012*z)*smoothstep(R*1.6,R*.3,l);}
gl_FragColor=vec4(clamp(1.-o/12.*2.1,0.,1.));}` });
    this.b = new T.ShaderMaterial({ uniforms: { tA: { value: null }, tC: { value: null }, ...un() }, vertexShader: V, fragmentShader: `varying vec2 u;uniform sampler2D tA,tC;uniform vec2 uP;${PROF}
void main(){float z=zl(u),s=0.,w=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 q=u+(vec2(float(i),float(j))+.5)*uP*2.;float e=exp(-abs(zl(q)-z)*6./(1.+z*.08));s+=texture2D(tA,q).r*e;w+=e;}float o=w>.01?s/w:1.;vec4 c=texture2D(tC,u);float l=dot(c.rgb,vec3(.3,.6,.1));o=mix(o,1.,smoothstep(1.,3.,l));gl_FragColor=vec4(c.rgb*mix(vec3(o),vec3(1.),.06),1.);}` }); this.q = new FullScreenQuad(this.a);
  }
  setSize(w, h) { this.w = w; this.h = h; this.rt.setSize(w >> 1, h >> 1); }
  render(r, ecrit, lit) { const c = this.cam, fy = Math.tan(c.fov * Math.PI / 360); for (const m of [this.a, this.b]) { const k = m.uniforms; k.tD.value = lit.depthTexture; k.uZ.value.set(c.near, c.far); k.uF.value.set(fy * c.aspect, fy); k.uP.value.set(1 / this.w, 1 / this.h); } this.q.material = this.a; r.setRenderTarget(this.rt); this.q.render(r); this.b.uniforms.tA.value = this.rt.texture; this.b.uniforms.tC.value = lit.texture; this.q.material = this.b; r.setRenderTarget(this.renderToScreen ? null : ecrit); this.q.render(r); }
  dispose() { this.rt.dispose(); this.rt2.dispose(); this.a.dispose(); this.b.dispose(); this.q.dispose(); }
}
// Étalonnage : contraste doux, couleurs naturelles, bords un peu plus sombres, netteté légère.
const Ton = { uniforms: { tDiffuse: { value: null }, uP: { value: new T.Vector2() } }, vertexShader: V, fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform vec2 uP;void main(){vec3 c=texture2D(tDiffuse,u).rgb,b=(texture2D(tDiffuse,u+vec2(uP.x,0.)).rgb+texture2D(tDiffuse,u-vec2(uP.x,0.)).rgb+texture2D(tDiffuse,u+vec2(0.,uP.y)).rgb+texture2D(tDiffuse,u-vec2(0.,uP.y)).rgb)*.25;c+=clamp((c-b)*.35,-.05,.05);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.06);c=mix(c,c*c*(3.-2.*c),.32);c*=mix(vec3(.985,.995,1.03),vec3(1.015,1.,.975),l);vec2 v=u-.5;c*=1.-.26*smoothstep(.16,.66,dot(v,v)*1.35);gl_FragColor=vec4(c,1.);}` };
export function compose(r, s, cam, q) {
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: q === 3 ? 4 : 2, ...(q === 3 ? { depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) } : {}) }), c = new EffectComposer(r, rt); c.addPass(new RenderPass(s, cam)); if (q === 3) c.addPass(new Contact(cam)); c.addPass(new UnrealBloomPass(new T.Vector2(256, 256), .22, .55, 1.35)); c.addPass(new OutputPass()); const t = new ShaderPass(Ton); c.addPass(t); const z = c.setSize.bind(c); c.setSize = (w, h) => { z(w, h); const p = r.getPixelRatio(); t.uniforms.uP.value.set(1 / (w * p), 1 / (h * p)); }; return c;
}
