// light indoors, shared by walls, furniture, people and the inside of the facade
import * as T from '../three.module.min.js';
const nil = new T.DataTexture(new Uint8Array(4), 1, 1); nil.needsUpdate = true;
export const RM = { uLm: { value: nil }, uRa: { value: new T.Vector4(0, 0, 1, 0) }, uRb: { value: new T.Vector4() }, uRc: { value: new T.Vector4() }, uFl: { value: 0 }, uLamp: { value: new T.Vector3(1.55, 1.5, 1.38) } };
export const ROOM = `
uniform sampler2D uLm; uniform vec4 uRa,uRb,uRc; uniform vec3 uLamp; uniform float uFl;
vec4 roomL(vec3 p){ if(uRc.z<.5||p.y<uRc.x||p.y>uRc.y)return vec4(0.); vec2 d=p.xz-uRa.xy; vec2 u=(vec2(d.x*uRa.z-d.y*uRa.w,d.x*uRa.w+d.y*uRa.z)-uRb.xy)*uRb.zw; if(min(min(u.x,u.y),min(1.-u.x,1.-u.y))<0.)return vec4(0.); return texture2D(uLm,u); }
void indoors(vec4 r,float k,vec3 wn,vec3 dc,inout vec3 id,inout vec3 is){ float up=.80+.20*wn.y; id=mix(id,id*(r.x*r.x*.62+.035)+dc*uLamp*(r.y*uRc.w+r.x*.10)*up*(.72+.28*r.z),k); is*=mix(1.,.05+.35*r.x,k); }`;
/** let a standard material take its ambient light from the room it is in. wp: name of the varying with the world position */
export const lit = (s, wp, k = 'smoothstep(.45,.55,r_.w)') => { Object.assign(s.uniforms, RM); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + ROOM).replace('#include <aomap_fragment>', `{ vec3 wn_=inverseTransformDirection(normal,viewMatrix); vec4 r_=roomL(${wp}+wn_*.3); indoors(r_,${k},wn_,diffuseColor.rgb,reflectedLight.indirectDiffuse,reflectedLight.indirectSpecular); }`); };

