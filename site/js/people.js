// People: one instanced mesh, posed entirely in the vertex shader.
import * as T from '../three.module.min.js';
import { lit } from './light.js';
import { patchPat } from './clothes.js';      // cloth patterns 8-15: denim, knit, down, tartan, stripes, lab coat, jersey, hoodie
export const HAIR = 1, LONG = 2, BAG = 4, CAP = 8, HELMET = 16, VEST = 32, RIFLE = 64, PISTOL = 128, SHIELD = 256, HOOD = 512, STRAW = 1024, SKIRT = 2048, APRON = 4096, SUIT = 8192, GLASSES = 16384, VISOR = 32768, PHONE = 131072, PONY = 1 << 18, BUN = 1 << 19, PERM = 1 << 20, HANFU = 1 << 21, BOWL = 1 << 22, TOWEL = 1 << 23, PEAK = 1 << 24, MEGA = 1 << 25, POLE = 1 << 26, FAN = 1 << 27;
export const POSE = { walk: 0, panic: 1, aim: 2, phone: 3, wave: 4, head: 5, talk: 6, hips: 7, still: 8, ride: 9, dance: 10, taichi: 11, carry: 12, sit: 13, attention: 14, cheer: 15, jabR: 16, jabL: 17, fight: 18, up: 19, gun: 20, flinch: 21, leap: 22, kick: 23, swing: 24, fork: 25, fist: 26, hold: 27, case: 28 };

const VERT = m => `
attribute vec3 aE, aL;          // region, along, outfit bit | limb, weights
attribute vec4 iP, iA, iB, iQ, iM; uniform sampler2D uPal;
#define aOpt aE.z
#define iS iM.y
varying vec3 vCol, vAlt, vOb; varying float vAl, vCut, vReg;
vec3 rx(vec3 p, vec3 o, float a) { float c = cos(a), s = sin(a); p -= o; return o + vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
vec3 rz(vec3 p, vec3 o, float a) { float c = cos(a), s = sin(a); p -= o; return o + vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
vec3 ry(vec3 p, vec3 o, float a) { float c = cos(a), s = sin(a); p -= o; return o + vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
vec3 pqr(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void person(inout vec3 p, inout vec3 n) {
  if (aE.x > .5 && aE.x < 1.5 && p.y > 1.64 && ((int(iM.x + .5) & 1048) != 0 || (int(iM.w + .5) & 64) != 0)) { p.xz *= 1. - .12 * smoothstep(1.64, 1.71, p.y); p.y = min(1.64 + (p.y - 1.64) * .86, 1.76); }      // hair lies flat under a hat
  float ph = iA.x, am = clamp(iA.y, 0., 1.), rn = clamp(iA.y - 1., 0., 1.), md = floor(iA.z + .5), mw = iA.w, cr = iB.x, L = aL.x, w1 = aL.y, w2 = aL.z, s = sin(ph), c = cos(ph), t = iB.w;
  float sd = (L == 1. || L == 3.) ? 1. : -1.; vec3 q = p + n * .01; float H = 0.;
  if (L >= 3. && L < 4.5) {        // legs
    float sw = s * sd, up = max(0., c * sd), hip = -sw * (.46 + .42 * rn) * am - up * (.10 + .45 * rn) * am - cr * 1.15, kn = (up * (.75 + .75 * rn) + .06) * am + cr * 1.95;
    if (md == 9. || md == 13.) { hip = mix(hip, md == 9. ? -1.22 - .30 * s * sd * am : -1.45, mw); kn = mix(kn, md == 9. ? 1.25 + .36 * c * sd * am : 1.50, mw); } if (md == 10.) { float d = sin(t * 3.4); hip = mix(hip, -.42 * max(0., d * sd), mw); kn = mix(kn, .8 * max(0., d * sd), mw); } if (md == 11.) { hip = mix(hip, -.55 - .2 * sd * sin(t * .5), mw); kn = mix(kn, .85 + .2 * sin(t * .5), mw); }
    if (md == 22.) { hip = mix(hip, -.30 - .62 * sd, mw); kn = mix(kn, .95 - .45 * sd, mw); } if (md == 23. && sd < 0.) { hip = mix(hip, -1.42, mw); kn = mix(kn, .10, mw); }
    vec3 K = vec3(${m.kn[0].toFixed(3)} * sd, ${m.kn[1].toFixed(3)}, ${m.kn[2].toFixed(3)}), O = vec3(${m.hp[0].toFixed(3)} * sd, ${m.hp[1].toFixed(3)}, 0.);
    if (cr > .001) { vec3 F = vec3(p.x, .08, 0.); float f = -.80 * cr * (1. - smoothstep(.07, .13, position.y)); p = rx(p, F, f); q = rx(q, F, f); }      // soles stay flat in a crouch
    p = rx(p, K, kn * w2); q = rx(q, K, kn * w2); p = rx(p, O, hip * w1); q = rx(q, O, hip * w1);
  } else {
    if (L == 1. || L == 2.) {      // arms
      float sw = s * sd, a = sw * (.42 + .45 * rn) * am - .03, e = -.18 - (.25 + 1.15 * rn) * am, z = -sd * (.20 - .06 * am), y = 0.;
      vec4 g = vec4(a, e, z, y);
      if (md == 1.) g = mix(g, vec4(-2.75 + .35 * sin(t * 13. + sd), -.35 - .3 * sin(t * 11. + sd * 2.), sd * (.30 + .25 * sin(t * 12. + sd)), 0.), mw);
      if (md == 2.) g = mix(g, sd > 0. ? vec4(-1.30, -.55, -.42, .62) : vec4(-1.52, .0, .355, 0.), mw);
      if (md == 3. && sd < 0.) g = mix(g, vec4(-.62, -1.35, .30, .35), mw);
      if (md == 4. && sd < 0.) g = mix(g, vec4(-2.6, -.35, -.35 + .30 * sin(t * 9.), 0.), mw);
      if (md == 5.) g = mix(g, vec4(-2.45, -1.95, sd * .22, -sd * .35), mw);
      if (md == 6.) g = mix(g, vec4(-.55 - .20 * sin(t * 3.1 + sd * 1.3), -1.05 - .35 * sin(t * 4.3 + sd), -sd * .12, -sd * .25), mw);
      if (md == 7.) g = mix(g, vec4(.35, -1.25, sd * .52, sd * .95), mw);
      if (md == 9.) g = mix(g, vec4(-.95, -.55, -sd * .06, -sd * .12), mw);
      if (md == 10.) g = mix(g, vec4(-1.6 + 1.0 * sin(t * 3.4 + (sd > 0. ? 0. : 1.6)), -.5 - .3 * sin(t * 6.8), sd * (.55 + .35 * sin(t * 1.7)), 0.), mw);
      if (md == 11.) g = mix(g, vec4(-1.15 + .55 * sin(t * .5 + sd), -.55 - .4 * cos(t * .5 + sd), sd * (.25 + .3 * sin(t * .5)), 0.), mw);
      if (md == 12. && sd < 0.) g = mix(g, vec4(-1.15, -2.0, -.10, .20), mw);
      if (md == 13.) g = mix(g, vec4(-.55, -.75, -sd * .10, -sd * .1), mw);
      if (md == 14.) g = mix(g, vec4(.02, -.05, -sd * .15, 0.), mw);
      if (md == 15.) g = mix(g, vec4(-2.75 + .30 * sin(t * 9. + sd), -.25, sd * .22, 0.), mw);
      if (md > 15.5) {
        vec4 gd = vec4(-.95, -1.95, sd * .04, -sd * .30), st = vec4(-1.52, -.04, -sd * .20, 0.);      // fists up; arm straight out
        if (md == 27.) g = mix(g, vec4(-.52, -.62, -sd * .45, -sd * .10), mw);      // both hands under something in front of the belly
        if (md == 28. && sd < 0.) g = mix(g, vec4(.02, -.06, .10, 0.), mw);         // a case hangs from the right hand
        if (md == 16.) g = sd < 0. ? mix(gd, st, mw) : gd;
        if (md == 17.) g = sd > 0. ? mix(gd, st, mw) : gd;
        if (md == 18.) g = mix(g, gd, mw);
        if (md == 19.) g = mix(g, vec4(-2.62 + .05 * sin(t * 15. + sd), -.62, sd * .30, 0.), mw);
        if (md == 20.) g = mix(g, vec4(-1.50 + iB.z, -.06, -sd * .30, 0.), mw);
        if (md == 21.) g = mix(g, vec4(-1.20, -1.45, sd * .16, -sd * .25), mw);
        if (md == 22.) g = mix(g, vec4(-1.05 + .45 * sd, -.55, sd * 1.05, 0.), mw);
        if (md == 23.) g = mix(g, vec4(-.55, -1.60, sd * .30, -sd * .20), mw);
        if (md == 24.) g = vec4(mix(-2.75, -.75, mw), -.45, -sd * .26, 0.);
        if (md == 25.) g = mix(g, sd > 0. ? vec4(-.513, -.636, -.711, .298) : mix(vec4(.582, -1.633, .406, -.045), vec4(-.235, -1.151, .649, -.179), clamp(iB.z, 0., 1.)), mw);      // both hands on a pole that runs forward past the right hip
        if (md == 26.) g = mix(g, sd < 0. ? vec4(-1.95 + .30 * sin(t * 12.), -1.15, .10, 0.) : vec4(.35, -1.25, .52, .95), mw);
      }
      vec3 K = vec3(${m.el[0].toFixed(3)} * sd, ${m.el[1].toFixed(3)}, ${m.el[2].toFixed(3)}), O = vec3(${m.sh[0].toFixed(3)} * sd, ${m.sh[1].toFixed(3)}, ${m.sh[2].toFixed(3)});
      p = rx(p, K, g.y * w2); q = rx(q, K, g.y * w2); p = ry(p, O, -g.w * w1); q = ry(q, O, -g.w * w1); p = rz(p, O, g.z * w1); q = rz(q, O, g.z * w1); p = rx(p, O, g.x * w1); q = rx(q, O, g.x * w1);
    }
    if (L == 5.) { float ny = iB.y * w1, nx = iB.z * w1; if (md == 25.) { ny += .53 * mw * w1; nx = 0.; } vec3 O = vec3(0., 1.49, 0.); p = ry(p, O, ny); q = ry(q, O, ny); p = rx(p, O, nx); q = rx(q, O, nx); }
    float up = smoothstep(.93, 1.25, position.y), le = (.03 + .20 * rn) * am * up + cr * .75 * up, tw = -s * (.10 + .10 * rn) * am * up; if (md == 16.) tw += (.10 + .42 * mw) * up; if (md == 17.) tw -= (.10 + .34 * mw) * up; if (md == 21.) le -= .22 * mw * up; if (md == 23.) le -= .26 * mw * up; if (md == 24.) le += (.42 * mw - .10) * up; vec3 O = vec3(0., .97, 0.); p = ry(p, O, tw); q = ry(q, O, tw); p = rx(p, O, le); q = rx(q, O, le); if (md == 25.) { tw = -.558 * mw * (L > .5 ? 1. : smoothstep(.93, 1.25, position.y)); p = ry(p, O, tw); q = ry(q, O, tw); }
  }
  H = -.425 * (1. - cos(1.15 * cr)) - .41 * (1. - cos(.80 * cr)) + (abs(c) * (.030 + .045 * rn) - .02) * am; if (md == 9.) H = -.40 * mw; if (md == 13.) H = -.44 * mw; if (md == 10.) H = abs(sin(t * 3.4)) * .05 * mw; if (md == 11.) H = -.10 * mw; if (md == 15.) H = abs(sin(t * 8.)) * .16 * mw; p.y += H; q.y += H; n = q - p;
  vec3 mid = vec3(0., .9, 0.); if (abs(iQ.w) < .9999) { p = pqr(iQ, p - mid) + mid * mix(.13, 1., abs(1. - 2. * (iQ.x * iQ.x + iQ.z * iQ.z))); n = pqr(iQ, n); }      // somebody lying down lies on the ground
 
  float cy = cos(iP.w), sy = sin(iP.w); n = normalize(vec3(cy * n.x + sy * n.z, n.y, -sy * n.x + cy * n.z)); p = vec3(cy * p.x + sy * p.z, p.y, -sy * p.x + cy * p.z) * iS + iP.xyz;
}
bool shown() { if (aOpt > 200.) return true; int o = int(aOpt + .5); return (((o < 18 ? int(iM.x + .5) : int(iM.w + .5)) >> (o < 18 ? o : o - 18)) & 1) == 1; }`;

// cloth patterns: 1 digital camouflage, 2 school tracksuit, 3 flowered blouse, 4 checked shirt, 5 sleeve covers, 6 high visibility vest, 7 hanfu
const PAT = `
float hh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
vec3 pattern(vec3 c){ if(vPt<.5)return c; bool cl=vReg>1.5&&vReg<3.5; vec3 o=vOb;
 if(vPt<1.5){ if(!(cl||(vReg>4.5&&vReg<5.5)))return c; vec3 q=floor(o*34.); float n=hh(floor(q/4.))*.55+hh(floor(q/2.)+9.)*.30+hh(q+3.)*.15; return n<.38?c*.62:n<.52?c*vec3(.92,.80,.66):n<.66?c:c*1.28; }
 if(vPt<2.5){ if(!cl)return c; float s=abs(o.x); if(vReg<2.5) return o.y>1.30||vAl>.05&&vAl<.95&&abs(fract(vAl*1.01)-.5)<.0?vG:c; return s>.150&&s<.172?vec3(.93):c; }
 if(vPt<3.5){ if(vReg<1.5||vReg>2.5)return c; vec3 q=o*vec3(15.,15.,15.); vec2 u=vec2(q.x+q.z*.7,q.y); vec2 i=floor(u),f=fract(u)-.5; float h=hh(vec3(i,1.)); f+=vec2(h-.5,fract(h*7.)-.5)*.4; float a=atan(f.y,f.x),r=length(f),p=.26+.08*cos(a*5.+h*6.); return r<.08?vec3(.95,.80,.25):r<p?mix(vec3(.94,.90,.86),vec3(.93,.52,.60),step(.5,fract(h*5.))):r<p+.10&&h>.4?vec3(.20,.46,.28):c; }
 if(vPt<4.5){ if(vReg<1.5||vReg>2.5)return c; vec2 u=vec2(o.x+o.z,o.y)*18.; vec2 f=vec2(bar(u.x,.5,24.),bar(u.y,.5,18.)); vec2 g=vec2(bar(u.x+.33,.08,24.),bar(u.y+.33,.08,18.)); return c*(1.-.30*f.x-.30*f.y)+.22*max(g.x,g.y); }
 if(vPt<5.5)return c;
 if(vPt<6.5){ if(vReg<1.5||vReg>2.5||vAl>.04)return c; float b=step(.03,abs(o.y-1.12))*step(.03,abs(o.y-1.24)); return mix(vec3(.90,.92,.90),vec3(.72,.95,.10),b); }
 if(vPt<7.5){ if(vReg>1.5&&vReg<2.5){ float x=o.x*(1.)+ (o.y-1.24)*.42; return o.z>0.&&o.y>1.2&&abs(x)<.022?vG:c; } if(vReg>2.5&&vReg<3.5&&o.y<.16)return vG; return c; }
 return c; }`;

export class People {
  /** lod: 0 fine, 1 near crowd, 2 far crowd; keep: outfit bits this group may wear */
  constructor(scene, j, buf, lod, max, shadow = true, keep = -1) {
    const d = j.lod[lod], g = this.g = new T.InstancedBufferGeometry(), n = d.nv, P = new Int16Array(buf, d.off.pos, n * 3), E = new Uint8Array(buf, d.off.ext, n * 6), pos = new Float32Array(n * 3), aE = new Float32Array(n * 3), aL = new Float32Array(n * 3), dummy = 0;
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) pos[i * 3 + k] = P[i * 3 + k] * j.scale; aE[i * 3] = E[i * 6]; aE[i * 3 + 1] = E[i * 6 + 5] / 255; aE[i * 3 + 2] = E[i * 6 + 1]; aL[i * 3] = E[i * 6 + 2]; aL[i * 3 + 1] = E[i * 6 + 3] / 255; aL[i * 3 + 2] = E[i * 6 + 4] / 255; }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(buf, d.off.nor, n * 3), 3, true)); g.setAttribute('aE', new T.BufferAttribute(aE, 3)); g.setAttribute('aL', new T.BufferAttribute(aL, 3)); const X = new Uint16Array(buf, d.off.idx, d.nf * 3), Y = []; for (let i = 0; i < X.length; i += 3) { const o = aE[X[i] * 3 + 2]; if (o > 200 || (keep >> o) & 1) Y.push(X[i], X[i + 1], X[i + 2]); } g.setIndex(new T.BufferAttribute(new Uint16Array(Y), 1)); this.tris = Y.length / 3;
    this.max = max; this.n = 0; const A = (name, s, u8) => { const a = new T.InstancedBufferAttribute(u8 ? new Uint8Array(max * s) : new Float32Array(max * s), s, !!u8); a.setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    this.iP = A('iP', 4); this.iA = A('iA', 4); this.iB = A('iB', 4); this.iQ = A('iQ', 4); this.iM = A('iM', 4); this.pal = new T.DataTexture(new Uint8Array(5 * max * 4).fill(255), 5, max); this.pal.needsUpdate = true;
    const V = VERT(j), pal = { value: this.pal };
    const m = this.m = new T.MeshStandardMaterial({ roughness: .82, envMapIntensity: .8 });
    m.onBeforeCompile = s => {
      s.uniforms.uPal = pal;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nflat varying float vPt, vTk; varying vec3 vG, vWq;\n' + V)
        .replace('#include <beginnormal_vertex>', 'vec3 pp = position, objectNormal = normal; person(pp, objectNormal);')
        .replace('#include <begin_vertex>', `vec3 transformed = shown() ? pp : vec3(0., -90., 0.); vWq = transformed; float r = aE.x; vReg = r; int gi = gl_InstanceID; vec3 cT = texelFetch(uPal, ivec2(0, gi), 0).rgb, cP = texelFetch(uPal, ivec2(1, gi), 0).rgb, cH = texelFetch(uPal, ivec2(2, gi), 0).rgb, cK = texelFetch(uPal, ivec2(3, gi), 0).rgb, cG = texelFetch(uPal, ivec2(4, gi), 0).rgb; vAl = aE.y; vOb = position; float md_ = floor(iA.z + .5); vTk = md_ == 6. || md_ == 26. ? .45 + .55 * sin(iB.w * 13.) * sin(iB.w * 7.3) : md_ == 1. || md_ == 5. || md_ == 15. || md_ == 19. || md_ == 21. || md_ == 22. ? .9 : 0.; vPt = floor(texelFetch(uPal, ivec2(0, gi), 0).a * 25.5 + .5); vec3 sk = cK, wh = vec3(.93, .92, .88); float sl = floor(iM.z * .001) * .01, lg = mod(iM.z, 1000.) * .01;
          if (r < .5 && aL.x > 4.5) { vec3 f = vec3(abs(position.x), position.yz) - vec3(.056, 1.575, .088); sk = mix(sk, sk * vec3(1.04, .74, .70), .55 * exp(-dot(f, f) * 2600.)); }
          if (r < .5 && aL.x > 4.5 && ((int(iM.x + .5) & 3) != 0 || (int(iM.w + .5) & 7) != 0)) sk = mix(sk, cH, max(step(1.70, position.y), step(1.655, position.y) * step(position.z, .03)));      // the scalp has the colour of the hair on it, so that no light dots show between the locks
          vCol = r < .5 ? sk : r < 1.5 ? cH : r < 2.5 ? cT : r < 3.5 ? cP : r < 4.5 ? vec3(.86, .85, .84) * (cP.r + cP.g + cP.b < .42 ? vec3(.2) : vec3(1.)) : r < 5.5 ? cG : r < 6.5 ? vec3(.055, .05, .05) : r < 7.5 ? wh : r < 8.5 ? vec3(.42, .62, .16) : r < 9.5 ? vec3(.42, .16, .38) : r < 10.5 ? vec3(.66, .27, .25) : r < 11.5 ? vec3(.84, .70, .40) : r < 12.5 ? vec3(.50, .33, .19) : vec3(.80, .10, .10);
          vAlt = vPt == 5. ? cG : sk; vCut = r > 1.5 && r < 2.5 && aL.x > .5 && aL.x < 2.5 ? sl : r > 2.5 && r < 3.5 ? lg : 2.; if (vPt == 7. && r > 1.5 && r < 2.5) vCol = mix(cT, cG, step(.80, vAl) * step(.5, aL.x)); vG = cG; if (vPt == 13. && aOpt == 11.) { vCol = cT; vReg = 2.; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol, vAlt, vOb; varying float vAl, vCut, vReg; flat varying float vPt, vTk; varying vec3 vG, vWq;' + patchPat(PAT)).replace('#include <color_fragment>', 'gW = length(fwidth(vOb)) * .6; vec3 pc = vAl > vCut ? vAlt : vCol; if (vAl <= vCut) pc = pattern(pc); if (vReg < .5 && vOb.y > 1.54 && vOb.y < 1.60 && vOb.z > .05) { float x = abs(vOb.x) / .0225, op = max(0., vTk), c = 1.5700 + .0060 * x * x * (1. - op * .6), h = (.0026 + .0085 * op) * (1. - .55 * x * x), d = abs(vOb.y - c) - h, w = fwidth(vOb.y) * .7 + .0006; float a = (1. - smoothstep(-w, w, d)) * step(x, 1.); pc = mix(pc, op > .15 ? vec3(.34, .08, .09) : vec3(.62, .25, .23), a * .92); } diffuseColor.rgb = pow(pc, vec3(2.2));'); lit(s, 'vWq');
    };
    const o = this.o = new T.Mesh(g, m); o.frustumCulled = false; o.castShadow = shadow; o.receiveShadow = true; const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); dm.onBeforeCompile = s => { s.uniforms.uPal = pal; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + V).replace('#include <begin_vertex>', 'vec3 transformed = position, nn = vec3(0., 1., 0.); person(transformed, nn); if (!shown()) transformed = vec3(0., -90., 0.);'); }; o.customDepthMaterial = dm; g.instanceCount = 0; scene.add(o); this.t = 0;
  }
  begin() { this.n = 0; }
  /** a: {x,y,z,yaw,ph,amp,mode,mw,cr,hy,hx,q:[4]|null,look:{mask,s,top,pants,hair,skin,gear,sleeve,leg}} */
  put(a) {
    const i = this.n; if (i >= this.max) return; this.n++; const o = i * 4, l = a.look, q = a.q; let A = this.iP.array; A[o] = a.x; A[o + 1] = a.y + (a.gh || 0); A[o + 2] = a.z; A[o + 3] = a.yaw; A = this.iA.array; A[o] = a.ph; A[o + 1] = a.amp; A[o + 2] = a.mode || 0; A[o + 3] = a.mw || 0; A = this.iB.array; A[o] = a.cr || 0; A[o + 1] = a.hy || 0; A[o + 2] = a.hx || 0; A[o + 3] = this.t + (a.seed || 0); A = this.iQ.array; if (q) { A[o] = q[0]; A[o + 1] = q[1]; A[o + 2] = q[2]; A[o + 3] = q[3]; } else { A[o] = A[o + 1] = A[o + 2] = 0; A[o + 3] = 1; }
    A = this.iM.array; const mk = (l.mask | (a.add || 0)) & ~(a.less || 0); A[o] = mk & 0x3ffff; A[o + 1] = l.s; A[o + 2] = Math.round(l.sleeve * 100) * 1000 + Math.round(l.leg * 100); A[o + 3] = mk >>> 18; const B = this.pal.image.data; for (let j = 0, k = i * 20; j < 5; j++, k += 4) { const C = l.c[j]; const p = j ? 255 : (l.pat || 0) * 10; if (B[k + 3] !== p) { B[k + 3] = p; this.pd = true; } if (B[k] !== C[0] || B[k + 1] !== C[1] || B[k + 2] !== C[2]) { B[k] = C[0]; B[k + 1] = C[1]; B[k + 2] = C[2]; this.pd = true; } }
  }
  end() { this.g.instanceCount = this.n; const n = this.n; for (const a of [this.iP, this.iA, this.iB, this.iQ, this.iM]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } this.o.visible = n > 0; if (this.pd) { this.pal.needsUpdate = true; this.pd = false; } }
}
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], pick = (L, r = Math.random) => L[r() * L.length | 0], K = (...a) => a.map(hex);
const TOPS = K('#f2f0ea', '#f2f0ea', '#2c3442', '#c9d6e4', '#e7c9c4', '#7d8f6b', '#d9a441', '#96b7d6', '#1f2126', '#b9473f', '#ece2c6', '#5b6f8f', '#a99cc4', '#d8dde0', '#48655c', '#f0e8da'), PANTS = K('#2b3140', '#4a5a74', '#1d1f24', '#7c8593', '#b8a98c', '#3b4a3f', '#6b7f9c', '#8a8a86'), HAIRS = K('#0f0d0c', '#15110f', '#1c1512', '#2c1c14'), SKINS = K('#ecc6a4', '#e3b48f', '#d8a47e', '#c98f6c', '#f0d0b2'), BAGS = K('#c8542e', '#23262b', '#3e5b7a', '#6f7a52', '#a58a5a', '#7a3f6e');
const N = 2;      // no cut: sleeves and legs keep their full length
/** somebody you would meet on a campus in Wuhan */
export const student = (r = Math.random) => {
  const f = r() < .5, k = r(), sk = f && r() < .32, sh = !sk && r() < .42, hair = f ? pick([LONG, LONG, PONY, PONY, BUN], r) : HAIR, base = { s: (f ? .945 : 1.01) + r() * .07 - .035, sleeve: r() < .8 ? .36 : N, leg: sk ? .42 : sh ? .46 : N, pat: 0 }, c = [pick(TOPS, r), pick(PANTS, r), pick(HAIRS, r), pick(SKINS, r), pick(BAGS, r)];
  if (f && k < .07) return { ...base, mask: pick([BUN, LONG], r) | HANFU, sleeve: N, leg: N, pat: 7, c: [pick(K('#f4ede0', '#e6d3da', '#d5e2dd'), r), pick(K('#b8433c', '#4f7f8c', '#d58aa0', '#5f7f5a'), r), c[2], c[3], pick(K('#c39a3f', '#7d2f35', '#2f5563'), r)] };      // hanfu club
  if (!f && k < .16) return { ...base, mask: HAIR | BAG | GLASSES, sleeve: N, leg: N, pat: 4, c: [pick(K('#b9443c', '#4668a0', '#5c7c5a'), r), c[1], c[2], c[3], hex('#23262b')] };      // the checked shirt of every engineering faculty
  if (k > .90) return { ...base, mask: hair, sleeve: N, leg: N, pat: 2, c: K('#f3f3f0', '#2a4a8c', '#15110f', '#e3b48f', '#2a4a8c') };      // tracksuit
  return { ...base, mask: hair | (r() < .55 ? BAG : 0) | (sk ? SKIRT : 0) | (r() < .34 ? GLASSES : 0) | (r() < .06 ? CAP : 0), c };
};
export const LOOK = {
  hero: { mask: HOOD | BAG | HAIR, s: 1, sleeve: N, leg: N, c: K('#f1e9da', '#2b3140', '#15110f', '#ecc6a4', '#c8542e') },
  uncle: { mask: STRAW | HAIR | TOWEL, s: .96, sleeve: .55, leg: .72, c: K('#5f6f7c', '#3d3a35', '#a9a59c', '#b57d55', '#5c4a35') },
  auntie: { mask: BUN | APRON | CAP, s: .94, sleeve: .5, leg: N, pat: 5, c: K('#c0433b', '#2e3138', '#1c1512', '#e3b48f', '#f7f5ef') },
  boss: { mask: HAIR | SUIT | GLASSES, s: 1.03, sleeve: N, leg: N, c: K('#eef6f2', '#1f8f7a', '#15110f', '#f0d0b2', '#1f8f7a') },
  tutor: { mask: HAIR | GLASSES, s: 1, sleeve: .36, leg: N, pat: 0, c: K('#cdd8e2', '#3b4050', '#5a5550', '#e3b48f', '#23262b') },
  granny: { mask: PERM, s: .92, sleeve: .55, leg: N, pat: 3, c: K('#c23a44', '#23262b', '#2c1c14', '#e3b48f', '#c23a44') },
  taichi: { mask: HAIR, s: .97, sleeve: N, leg: N, c: K('#f4f2ec', '#f0eee8', '#b9b5ac', '#d8a47e', '#23262b') },
  cadet: { mask: HAIR | CAP, s: 1, sleeve: N, leg: N, pat: 1, c: K('#7d8a5c', '#7d8a5c', '#15110f', '#c98f6c', '#7d8a5c') },
  cadetF: { mask: PONY | CAP, s: .95, sleeve: N, leg: N, pat: 1, c: K('#7d8a5c', '#7d8a5c', '#15110f', '#d8a47e', '#7d8a5c') },
  rider: { mask: HAIR | HELMET, s: 1, sleeve: N, leg: N, c: K('#f2b71d', '#23262b', '#15110f', '#d8a47e', '#f2b71d') },
  riderB: { mask: HAIR | HELMET, s: 1, sleeve: N, leg: N, c: K('#2a7fd4', '#23262b', '#15110f', '#c98f6c', '#2a7fd4') },
  courier: { mask: HAIR | CAP | VEST, s: 1, sleeve: .36, leg: N, c: K('#33363d', '#23262b', '#15110f', '#c98f6c', '#c5402f') },
  police: { mask: HAIR | PEAK, s: 1.02, sleeve: .36, leg: N, c: K('#a9c4e2', '#1b2434', '#15110f', '#d8a47e', '#1c2740') },
  traffic: { mask: HAIR | PEAK, s: 1.02, sleeve: .36, leg: N, pat: 6, c: K('#a9c4e2', '#1b2434', '#15110f', '#d8a47e', '#f4f4f2') },
  chief: { mask: HAIR | PEAK, s: 1.05, sleeve: N, leg: N, c: K('#1f2b45', '#1b2434', '#3a342e', '#d8a47e', '#1c2740') },
  swat: { mask: HAIR | HELMET | VEST | VISOR, s: 1.05, sleeve: N, leg: N, c: K('#1d232d', '#1a1f27', '#15110f', '#c98f6c', '#12161c') },
  soldier: { mask: HAIR | HELMET | VEST, s: 1.04, sleeve: N, leg: N, pat: 1, c: K('#75805a', '#6e7954', '#15110f', '#c98f6c', '#6a7550') },
  guard: { mask: HAIR | PEAK, s: 1, sleeve: N, leg: N, c: K('#5a6a80', '#2b3140', '#2c1c14', '#c98f6c', '#2b3140') },
};
