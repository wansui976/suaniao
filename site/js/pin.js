// the small signs in the world: a thin ring on the ground, a hair-thin line above it and a little diamond on top.
// Line and diamond keep the same size on the screen near or far, so nothing ever stands in the picture as a slab of light.
import * as T from '../three.module.min.js';
import { U } from './ruin.js';
export const LUM = { value: 1 };      // darker signs after sunset
const geo = (() => { const g = new T.BufferGeometry(), p = [], k = [], i = []; for (let n = 0; n < 3; n++) { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x, y, 0); k.push(n); } const a = n * 4; i.push(a, a + 1, a + 2, a, a + 2, a + 3); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('k', new T.Float32BufferAttribute(k, 1)); g.setIndex(i); return g; })();
const VS = 'attribute float k;uniform float r,h,s,t;varying vec2 q;varying float K,D;void main(){q=position.xy;K=k;vec4 v;if(k<.5)v=modelViewMatrix*vec4(q.x*r,.0,-q.y*r,1.);else if(k<1.5){v=modelViewMatrix*vec4(0.,(q.y*.5+.5)*h,0.,1.);v.x+=q.x*clamp(-v.z*.0016,.006*s,.30*s);}else{v=modelViewMatrix*vec4(0.,h+.05*s*sin(t*2.2),0.,1.);v.xy+=q*clamp(-v.z*.0110,.105*s,1.4*s);}D=-v.z;gl_Position=projectionMatrix*v;}';
const FS = `uniform vec3 c;uniform float t,a,near,lum;varying vec2 q;varying float K,D;void main(){float A=0.;vec3 o=c;
if(K<.5){float l=length(q),w=fwidth(l)+.004;if(l>1.)discard;float line=smoothstep(.058+w,.018,abs(l-.86)),g=.55+.45*sin(atan(q.y,q.x)*3.+t*.9);A=line*mix(.42,.92,smoothstep(.2,.8,g))+.11*smoothstep(.15,.86,l)*step(l,.86);}
else{float far=smoothstep(near,near*1.8+.01,D);if(K<1.5){float u=q.y*.5+.5;A=.50*far*smoothstep(0.,.25,u)*(1.-.45*u)*smoothstep(1.,.35,abs(q.x));}
else{float d=abs(q.x)*1.25+abs(q.y),w=fwidth(d);A=far*smoothstep(.98+w*.5,.98-w,d);o=mix(c*(q.y>q.x*.0?1.12:.72),vec3(.05,.03,.06),smoothstep(.70-w,.70+w,d));}}
if(A*a<.004)discard;gl_FragColor=vec4(o*lum,A*a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
/** r: ring radius, h: height of the diamond, s: size of diamond and line, near: closer than this only the ring shows */
export function pin(c, { r = .45, h = 2, s = 1, near = 0, a = 1 } = {}) {
  const m = new T.Mesh(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { c: { value: new T.Color(c) }, r: { value: r }, h: { value: h }, s: { value: s }, a: { value: a }, near: { value: near }, t: U.uTime, lum: LUM }, vertexShader: VS, fragmentShader: FS }));
  m.frustumCulled = false; m.renderOrder = 3; return m;
}
