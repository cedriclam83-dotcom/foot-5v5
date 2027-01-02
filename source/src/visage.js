// Repères du visage, partagés par l'outil et le jeu. Coordonnées : x de côté (1 = oreille), y au-dessus des yeux (1 = 10 cm), z vers l'avant (1 = front).
const ss = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, mix = (a, b, u) => a + (b - a) * u;
// Racine des cheveux : positif dans les cheveux, négatif sur la peau.
export function cheveu([x, y, z]) { const X = Math.abs(x); let l = mix(-.5, -.02, ss(-.55, -.12, z)); l = mix(l, .1, ss(-.1, .05, z)); l = mix(l, .5, ss(.28, .5, z)); l = mix(l, .62, ss(.5, .85, z)); l -= .05 * ss(.35, .0, X) * ss(.6, .9, z); const o = ss(.98, 1.08, X) * ss(.45, .3, y) * ss(.45, .3, Math.abs(z + .05)); return y - l - o * 1.5; }
// La même formule pour la carte graphique.
export const GLSL = `float cheveu(vec3 q){float X=abs(q.x),z=q.z,l=mix(-.5,-.02,smoothstep(-.55,-.12,z));l=mix(l,.1,smoothstep(-.1,.05,z));l=mix(l,.5,smoothstep(.28,.5,z));l=mix(l,.62,smoothstep(.5,.85,z));l-=.05*(1.-smoothstep(0.,.35,X))*smoothstep(.6,.9,z);float o=smoothstep(.98,1.08,X)*(1.-smoothstep(.3,.45,q.y))*(1.-smoothstep(.3,.45,abs(z+.05)));return q.y-l-o*1.5;}`;
