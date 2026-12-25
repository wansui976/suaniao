// Breakable buildings. Every building is one mesh whose vertices carry the number of the cell
// (one bay x one storey) they belong to; a small float texture holds the pose of each cell.
import * as T from '../three.module.min.js';

const TW = 256;        // four texels per cell: offset+state, rotation, damage, place
import { NOISE, uNo } from './gfx.js';
import { lit } from './light.js';
export { NOISE };
// things between the camera and the player are thinned out with a fixed dot pattern
export const CUT = `
uniform vec4 uCut; varying vec3 vWp;
float bay(vec2 p){ivec2 i=ivec2(p)&3;int k=i.x+i.y*4;float m[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);return (m[k]+.5)/16.;}
void cutaway(){if(uCut.w<=0.)return;vec3 a=uCut.xyz-cameraPosition,b=vWp-cameraPosition;float t=dot(b,a)/dot(a,a);if(t>.90)return;float d=length(b-a*t)/uCut.w;float k=smoothstep(1.,.55,d)*smoothstep(.90,.78,t);if(uCut.w>5.)k=max(k,smoothstep(.46,.32,t));if(k>bay(gl_FragCoord.xy))discard;}`;
// doorways are cut out of the walls while a building is open to visitors
const DOORCUT = `uniform int uDn; uniform vec4 uDa[24],uDb[24]; bool gate(vec3 p){for(int i=0;i<24;i++){if(i>=uDn)break;vec4 a=uDa[i],c=uDb[i];vec2 q=p.xz-a.xy;if(abs(q.y*a.z-q.x*a.w)<c.x&&abs(dot(q,a.zw))<c.w&&p.y>c.y&&p.y<c.z)return true;}return false;}`;
export const U = { uCut: { value: new T.Vector4(0, 0, 0, 0) }, uTime: { value: 0 }, uNight: { value: 0 } };

const CELLV = `attribute vec4 aP; uniform highp sampler2D uCell;
vec3 rq(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}`;
const FETCH = `int ci=int(aP.w+.5)*4; ivec2 tc=ivec2(ci%${TW},ci/${TW}); vec4 cA=texelFetch(uCell,tc,0), cB=texelFetch(uCell,tc+ivec2(1,0),0);`;
const GONE = 'if(cA.w<.5||(color.a>.034&&color.a<.041&&cA.w<2.5)) transformed=vec3(0.,-60.,0.);';

function skin(b) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .9 });
  m.onBeforeCompile = s => {
    s.uniforms.uNo = uNo; s.uniforms.uIn = b.uIn; s.uniforms.uDn = b.uDn; s.uniforms.uDa = b.uDa; s.uniforms.uDb = b.uDb; s.uniforms.uCell = { value: b.tex }; s.uniforms.uCut = U.uCut; s.uniforms.uNight = U.uNight; s.uniforms.uG = { value: new T.Vector2(b.cx / 2, b.cy / 2) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + CELLV + 'varying vec3 vL; varying float vCh; varying vec3 vWp; varying vec3 vNl; flat out vec4 vC2, vC3;')
      .replace('#include <beginnormal_vertex>', FETCH + ' vC2=texelFetch(uCell,tc+ivec2(2,0),0); vC3=texelFetch(uCell,tc+ivec2(3,0),0); vNl=normal; vec3 objectNormal=rq(cB,normal);')
      .replace('#include <begin_vertex>', 'vL=position*.01; vCh=fract(cA.w); vec3 transformed=rq(cB,vL)+cA.xyz; ' + GONE + ' vWp=(modelMatrix*vec4(transformed,1.)).xyz;')
      .replace('#include <color_vertex>', 'vColor=vec4(pow(color.rgb,vec3(2.2)),color.a);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + CUT + 'varying vec3 vL; varying float vCh; varying vec3 vNl; flat in vec4 vC2, vC3; uniform vec2 uG; uniform float uNight; uniform vec4 uIn;' + DOORCUT)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        cutaway(); float mt=floor(vColor.a*255.+.5), dm=vC2.y, raw=0.; bool isg=mt>.5&&mt<1.5&&gl_FrontFacing; bool inn=uIn.x>1.5&&gl_FrontFacing&&mt<8.5&&abs(vNl.y)<.5&&roomL(vWp+vec3(vNl.x*uRa.z+vNl.z*uRa.w,0.,vNl.z*uRa.z-vNl.x*uRa.w)*.6).w>.93; if(inn)isg=false; if(uIn.x>.5&&((!gl_FrontFacing&&mt>.5&&mt<1.5)||gate(vL)||(vNl.y>.5&&abs(vL.y-uFl)<.42&&roomL(vWp).w>.5)))discard;
        float hu=abs(vNl.x)>abs(vNl.z)?vL.z:vL.x;
        if(vC2.x>.5&&mt<9.5){          // torn edge towards every missing neighbour
          int mk=int(vC2.x+.5); vec3 q=vL-vC3.xyz; float d=9.;
          if((mk&1)>0)d=min(d,uG.x-q.x); if((mk&2)>0)d=min(d,uG.x+q.x); if((mk&4)>0)d=min(d,uG.y+q.z); if((mk&8)>0)d=min(d,uG.y-q.z); if((mk&16)>0)d=min(d,vC3.w-q.y); if((mk&32)>0)d=min(d,q.y);
          float j=vn(vL.xz*.62+vL.y*.37)*.6+vn(vec2(vL.x+vL.z,vL.y)*1.45+3.1)*.28+vn(vec2(vL.x-vL.z,vL.y*1.3)*4.1)*.12; j=max(0.,j-.24)*uG.x*1.15;
          if(d<j)discard; raw=smoothstep(j+.34,j+.05,d);
        }
        if(mt>.5&&mt<1.5&&dm>.04){ vec2 pn=floor(vec2(hu*.85,vL.y*.62)); float h=h21(pn+vC3.xz*.13); if(h<dm*1.5){ vec2 f=fract(vec2(hu*.85,vL.y*.62))-.5; float r=max(abs(f.x),abs(f.y)); if(r<.40+.13*vn(f*9.+h*40.))discard; } }`)
      .replace('#include <color_fragment>', `
        vec3 bc=vColor.rgb; float n1=fb(vec2(hu*.35,vL.y*.22)+3.),n2=vn(vec2(hu*2.6,vL.y*.16));
        if(mt>9.5) bc=vec3(.20,.105,.060)*(.6+.8*n2);
        else if((inn||!gl_FrontFacing&&uIn.x>.5)&&mt!=9.){ float hy=vL.y-vC3.y; bc=vec3(.83,.81,.74); if(abs(vNl.y)<.5){ bc=mix(bc,uIn.yzw,smoothstep(1.205,1.195,hy)); bc=mix(bc,vec3(.13,.12,.11),smoothstep(.155,.15,hy)); } bc*=.94+.09*n1; }
        else if(!gl_FrontFacing||mt==9.){ bc=vec3(.235,.222,.205)*(.65+.7*fb(vL.xz*.9+vL.y*.7)); if(mt==9.) bc=vColor.rgb*(.75+.5*n1); }
        else if(!isg){ float up=step(.6,abs(vNl.y)); bc*=mix(.80+.34*n1,.72+.5*fb(vL.xz*.35),up); bc*=1.-(1.-up)*.26*smoothstep(.55,.95,n2)*smoothstep(.25,.7,n1); bc=mix(bc,bc*vec3(1.04,.98,.86),.35*n1); float eD=length(vViewPosition); if(eD<70.&&up<.5){ vec2 jq=vec2(hu/1.2,vL.y/.75),jw=fwidth(jq); vec2 jf=abs(fract(jq)-.5); float jl=max(smoothstep(.5-.012-jw.x,.5-.004,jf.x),smoothstep(.5-.018-jw.y,.5-.006,jf.y)); bc*=1.-.20*jl*smoothstep(70.,20.,eD)*min(1.,.05/max(jw.x,jw.y)); bc*=1.+.10*(vn(vec2(hu*9.,vL.y*9.))-.5); }
          if(dm>.02){ vec2 cp=vec2(hu,vL.y)+up*vL.xz; float w1=abs(vn(cp*.55+vC3.xz)-.5),w2=abs(vn(cp*1.5+7.)-.5),sp=vn(cp*.8+21.)*.7+vn(cp*3.)*.3; float ck=max(smoothstep(.012+.045*dm,.0,w1),smoothstep(.03*dm,.0,w2)*.8)*smoothstep(.02,.25,dm); raw=max(raw,smoothstep(1.02-.62*dm,1.10-.62*dm,sp)); bc*=1.-.82*ck; } }
        else bc=mix(bc,vec3(.16,.20,.245),.42)*(.8+.5*h21(floor(vL.xz*.31)+floor(vL.y*.3)));
        if(mt!=9.||raw>.5) bc=mix(bc,vec3(.40,.375,.34)*(.55+.75*vn(vL.xz*3.3+vL.y*5.1)),raw*(isg?0.:.92));
        bc=mix(bc,vec3(.022,.020,.018),vCh*.93); diffuseColor.rgb=bc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=isg?.10:.93;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=isg?.62:0.;')
      .replace('#include <emissivemap_fragment>', 'if(uNight>0.&&isg&&dm<.5&&vC2.x<.5){float rm=h21(vC3.xz*.37+vC3.y*1.7);if(rm<.55)totalEmissiveRadiance+=mix(vec3(1.,.72,.38),vec3(.72,.88,1.),step(.36,rm))*uNight*(.35+.65*fract(rm*37.))*(.75+.35*vn(vL.xz*1.3+vL.y*.9));}');
    lit(s, 'vWp', 'uIn.x<.5?0.:!gl_FrontFacing?1.:uIn.x>1.5?smoothstep(.45,.55,r_.w):0.');
  };
  m.customProgramCacheKey = () => 'cell'; return m;
}
function shade(b) { const tex = b.tex;
  const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uCell = { value: tex }; s.uniforms.uIn = b.uIn; s.uniforms.uDn = b.uDn; s.uniforms.uDa = b.uDa; s.uniforms.uDb = b.uDb;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; varying float vA; uniform vec4 uIn;' + DOORCUT).replace('#include <clipping_planes_fragment>', 'if(uIn.x>.5){float m=floor(vA*255.+.5);if((m>.5&&m<1.5)||gate(vL))discard;}');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; varying vec3 vL; varying float vA;' + CELLV).replace('#include <begin_vertex>', FETCH + ' vL=position*.01; vA=color.a; vec3 transformed=rq(cB,position*.01)+cA.xyz; ' + GONE);
  };
  m.customProgramCacheKey = () => 'cellshade'; return m;
}

const q = new T.Quaternion(), q2 = new T.Quaternion(), v = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), ax = new T.Vector3(), eu = new T.Euler();
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const SIDE = [[1, 0, 0, 1, 2], [-1, 0, 0, 2, 1], [0, 1, 0, 4, 8], [0, -1, 0, 8, 4], [0, 0, 1, 16, 32], [0, 0, -1, 32, 16]];      // step, my bit, the neighbour's bit
// cell states: 1 standing, 2 part of a falling block, 3 flying alone, 4 lying on the heap, 0 gone

export class Ruin {
  constructor(scene, fx) {
    this.scene = scene; this.fx = fx; this.B = []; this.fly = []; this.groups = []; this.topple = []; this.onBreak = this.onDown = this.onCrash = this.onFirst = this.onGroan = () => {}; this.maxFly = 260; this.total = 0; this.gone = 0; this.tick = 0; this.credit = 0; this.dustCredit = 0;
  }
  add(d, buf) {
    const n = d.nc, C = new Uint8Array(buf, d.cells, n * 4), P = new Int16Array(buf, d.pos, d.nq * 12), I = new Uint16Array(buf, d.ci, d.nq), K = new Uint8Array(buf, d.col, d.nq * 4);
    const b = { ...d, cos: Math.cos(d.yaw), sin: Math.sin(d.yaw), nz: d.zs.length, C, st: new Uint8Array(n).fill(1), ex: new Uint8Array(n), hp: new Float32Array(n), hp0: new Float32Array(n), S: new Int8Array(n), L: new Float32Array(n), Li: new Float32Array(n), cap: new Float32Array(n), alive: n, down: false, dirty: false, hurt: false, rest: 0, px: 0, pz: 0, ox: 0, oz: 0 };
    b.zt = [...d.zs.slice(1), d.zs[d.zs.length - 1] + d.fh]; b.R = Math.hypot(d.nx * d.cx, d.ny * d.cy) / 2 + 4;
    b.mx = d.x0 + d.nx * d.cx / 2; b.mz = -(d.y0 + d.ny * d.cy / 2);
    b.idx = new Int32Array(d.nx * d.ny * b.nz).fill(-1); b.pile = new Float32Array(d.nx * d.ny); b.hard = d.id === 74 ? 3 : 1;
    for (let c = 0; c < n; c++) { b.idx[this.key(b, C[c * 4], C[c * 4 + 1], C[c * 4 + 2])] = c; b.hp0[c] = (C[c * 4 + 3] ? 1 : .55) * b.hard * (C[c * 4 + 2] === 0 ? 1.25 : 1); } b.hp.set(b.hp0);
    const h = Math.max(1, Math.ceil(n * 4 / TW)); b.D = new Float32Array(TW * h * 4); for (let c = 0; c < n; c++) { const o = c * 16, k = C[c * 4 + 2]; b.D[o + 3] = 1; b.D[o + 7] = 1; b.D[o + 12] = d.x0 + d.cx * (C[c * 4] + .5); b.D[o + 13] = d.zs[k]; b.D[o + 14] = -(d.y0 + d.cy * (C[c * 4 + 1] + .5)); b.D[o + 15] = b.zt[k] - d.zs[k]; }
    b.uIn = { value: new T.Vector4() }; b.uDn = { value: 0 }; b.uDa = { value: Array.from({ length: 24 }, () => new T.Vector4()) }; b.uDb = { value: Array.from({ length: 24 }, () => new T.Vector4()) }; b.tex = new T.DataTexture(b.D, TW, h, T.RGBAFormat, T.FloatType); b.tex.needsUpdate = true;
    const g = new T.BufferGeometry(), nv = d.nq * 4, A = new Int16Array(nv * 4), N = new Int8Array(nv * 4), L = new Uint8Array(nv * 4), X = new Uint32Array(d.nq * 6); let k = 0;
    for (let i = 0; i < d.nq; i++) {
      const o = i * 12, ux = P[o + 3] - P[o], uy = P[o + 4] - P[o + 1], uz = P[o + 5] - P[o + 2], wx = P[o + 6] - P[o], wy = P[o + 7] - P[o + 1], wz = P[o + 8] - P[o + 2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = 127 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
      for (let j = 0; j < 4; j++) { const a = (i * 4 + j) * 4; A[a] = P[o + j * 3]; A[a + 1] = P[o + j * 3 + 1]; A[a + 2] = P[o + j * 3 + 2]; A[a + 3] = I[i]; N[a] = nx; N[a + 1] = ny; N[a + 2] = nz; L[a] = K[i * 4]; L[a + 1] = K[i * 4 + 1]; L[a + 2] = K[i * 4 + 2]; L[a + 3] = K[i * 4 + 3]; }
      const s = i * 4; X[k++] = s; X[k++] = s + 1; X[k++] = s + 2; if (P[o + 6] !== P[o + 9] || P[o + 7] !== P[o + 10] || P[o + 8] !== P[o + 11]) { X[k++] = s; X[k++] = s + 2; X[k++] = s + 3; }
    }
    b.col = new Float32Array(n * 3); const cn = new Uint16Array(n), gl = b.gl = new Uint8Array(n); for (let i = 0; i < d.nq; i++) { const c = I[i]; if (K[i * 4 + 3] !== 1) { b.col[c * 3] += K[i * 4]; b.col[c * 3 + 1] += K[i * 4 + 1]; b.col[c * 3 + 2] += K[i * 4 + 2]; cn[c]++; } else gl[c] = 1; }
    for (let c = 0; c < n; c++) for (let j = 0; j < 3; j++) b.col[c * 3 + j] = cn[c] ? Math.pow(b.col[c * 3 + j] / cn[c] / 255, 2.2) : .25;
    this.geo(g, A, N, L, X.slice(0, k)); b.mesh = this.mesh(b, g); this.B.push(b); this.total += n;
    // what every storey was built to carry
    this.support(b); this.loads(b); for (let c = 0; c < n; c++) b.cap[c] = b.L[c] * (b.hard > 1 ? 2.15 : 1.85) + 2.2; return b;
  }
  geo(g, A, N, L, X) { const a = new T.BufferAttribute(A, 4); g.setAttribute('position', a); g.setAttribute('aP', a); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('color', new T.BufferAttribute(L, 4, true)); g.setIndex(new T.BufferAttribute(X, 1)); }
  mesh(b, g) {
    b.mat ||= skin(b); b.dep ||= shade(b); const m = new T.Mesh(g, b.mat); m.customDepthMaterial = b.dep; m.position.set(b.x, 0, b.z); m.rotation.y = b.yaw; m.castShadow = m.receiveShadow = true;
    g.boundingSphere = new T.Sphere(new T.Vector3(b.mx, b.h * .4, b.mz), Math.hypot(b.R, b.h * .6) + 12); m.updateMatrixWorld(); m.matrixAutoUpdate = false; this.scene.add(m); return m;
  }
  /** leave out faces that would hang about in the rooms while visitors are in (and bring them back) */
  strip(b, on, sill) { const q = b.rec?.q; if (!q) return; const g = b.mesh.geometry; b.ixA ||= g.index; if (on && !b.ixB) { const B = atob(q), X = b.ixA.array, Y = new Uint32Array(X.length); let n = 0, last = -1, skip = false; for (let i = 0; i < X.length; i += 3) { const k = X[i] >> 2; if (k !== last) { last = k; skip = !!(B.charCodeAt(k >> 3) >> (7 - (k & 7)) & 1) || !!sill?.(k); } if (skip) continue; Y[n++] = X[i]; Y[n++] = X[i + 1]; Y[n++] = X[i + 2]; } b.ixB = new T.BufferAttribute(Y.slice(0, n), 1); } g.setIndex(on && !b.hurt ? b.ixB : b.ixA); }
  key(b, x, y, z) { return (z * b.ny + y) * b.nx + x; }
  at(b, x, y, z) { return x < 0 || y < 0 || z < 0 || x >= b.nx || y >= b.ny || z >= b.nz ? -1 : b.idx[(z * b.ny + y) * b.nx + x]; }
  mid(b, c, o) { const k = c * 16, D = b.D; return o.set(D[k + 12], D[k + 13] + D[k + 15] / 2, D[k + 14]); }
  toWorld(b, p, o = p) { const x = p.x, z = p.z; o.x = b.x + x * b.cos + z * b.sin; o.y = p.y; o.z = b.z - x * b.sin + z * b.cos; return o; }
  toLocal(b, x, z) { const dx = x - b.x, dz = z - b.z; return [dx * b.cos - dz * b.sin, dx * b.sin + dz * b.cos]; }

  // how far the real outer wall lets the rooms of each cell reach: [x0, x1, z0, z1]
  skinBox(b) {
    const g = b.mesh.geometry, A = g.attributes.position.array, N = g.attributes.normal.array, nq = A.length / 16, W = Array.from({ length: b.nc }, () => [[], [], [], []]), K = new Array(b.nc);
    for (let i = 0; i < nq; i++) { const o = i * 16, nx = N[o] / 127, nz = N[o + 2] / 127; if (Math.abs(nx) < .6 && Math.abs(nz) < .6) continue; const s = Math.abs(nx) >= Math.abs(nz) ? (nx > 0 ? 1 : 0) : (nz > 0 ? 3 : 2), a = Math.hypot(A[o + 4] - A[o], A[o + 5] - A[o + 1], A[o + 6] - A[o + 2]) * Math.hypot(A[o + 8] - A[o + 4], A[o + 9] - A[o + 5], A[o + 10] - A[o + 6]) / 1e4; let m = 0; for (let j = 0; j < 4; j++) m += A[o + j * 4 + (s < 2 ? 0 : 2)] / 400; W[A[o + 3]][s].push([m, a]); }
    for (let c = 0; c < b.nc; c++) { const C = b.C, i = C[c * 4], j = C[c * 4 + 1], k = C[c * 4 + 2], x = b.x0 + b.cx * i, z = -(b.y0 + b.cy * (j + 1)), out = [x, x + b.cx, z, z + b.cy]; [[-1, 0], [1, 0], [0, 1], [0, -1]].forEach(([ex, ey], s) => { const o = this.at(b, i + ex, j + ey, k); if (o >= 0 && C[o * 4 + 3]) return; const L = W[c][s], sg = s & 1 ? 1 : -1; if (!L.length) { out[s] -= sg * .4; return; } L.sort((p, q) => (p[0] - q[0]) * sg); let t = 0, h = 0; for (const e of L) t += e[1]; for (const e of L) { h += e[1]; if (h >= t * .18) { out[s] = sg > 0 ? Math.min(out[s], e[0] - .25) : Math.max(out[s], e[0] + .25); break; } } }); K[c] = out; }
    return K;
  }
  // floors, columns, partitions, furniture and bare reinforcement: made the first time a building is hurt
  inside(b) {
    if (b.inner) return; const Q = [], X2 = [], r = (() => { let s = b.id * 77 + 5; return () => (s = (s * 16807 + 11) % 2147483647) / 2147483647; })();
    const lib = b.id === 74, C = b.C, K = this.skinBox(b);
    for (let c = 0; c < b.nc; c++) {
      if (!C[c * 4 + 3]) continue; const ix = C[c * 4], iy = C[c * 4 + 1], iz = C[c * 4 + 2], x = b.x0 + b.cx * ix, z = -(b.y0 + b.cy * (iy + 1)), y = b.zs[iz], yt = b.zt[iz], w = b.cx, d = b.cy;
      const [e0, e1, e2, e3] = K[c], x_ = X0 => Math.min(e1, Math.max(e0, X0)), z_ = X0 => Math.min(e3, Math.max(e2, X0)), box = (c, x0, x1, y0, y1, z0, z1, col, all) => { x0 = x_(x0); x1 = x_(x1); z0 = z_(z0); z1 = z_(z1); if (x1 - x0 > .05 && z1 - z0 > .04) Q.push([c, x0, x1, y0, y1, z0, z1, col, all]); };
      if (iz) { box(c, x + .02, x + w - .02, y - .32, y, z + .02, z + d - .02, [118, 112, 104], 1); for (let k = 0; k < 3; k++) { const a = z_(z + d * (.18 + .3 * k + r() * .1)), u = x_(x + w * (.18 + .3 * k + r() * .1)), s = r() * .5; X2.push([c, x_(x), x_(x + w), y - .16, y - .16 - s * .3, a, a + s * .4, 0]); X2.push([c, u, u + s * .4, y - .16, y - .16 - s * .3, z_(z), z_(z + d), 1]); } }
      box(c, x + .1, x + .7, y, yt - .32, z + .1, z + .7, [138, 132, 124]); X2.push([c, x_(x + .25), x_(x + .25), y - .4, yt + .4, z_(z + .3), z_(z + .3), 2]); X2.push([c, x_(x + .52), x_(x + .52), y - .4, yt + .4, z_(z + .5), z_(z + .5), 2]);
      if (r() < .5) { const u = r() < .5; u ? box(c, x + .7, x + w, y, yt - .34, z + .3, z + .45, [196, 190, 178]) : box(c, x + .3, x + .45, y, yt - .34, z + .7, z + d, [196, 190, 178]); }
      if (lib && iz > 1) for (let k = 0; k < 3; k++) { const X = x + 1.3 + k * 1.7; const pal = [[104, 78, 58], [92, 74, 60], [116, 92, 70]][k]; box(c, X, X + .5, y, y + 2.1, z + 1, z + d - .9, pal); for (let e = 0; e < 3; e++) box(c, X - .03, X + .53, y + .25 + e * .62, y + .62 + e * .62, z + 1.1, z + 1.1 + (d - 2.2) * (.5 + r() * .5), [[128, 84, 76], [84, 98, 116], [176, 164, 132], [92, 108, 94]][r() * 4 | 0]); }
      else for (let k = 0; k < 3; k++) if (r() < .75) { const X = x + 1 + r() * (w - 2.4), Z = z + 1 + r() * (d - 2.2); box(c, X, X + 1.3, y + .65, y + .75, Z, Z + .65, [176, 132, 84]); box(c, X + .1, X + .2, y, y + .65, Z + .1, Z + .55, [90, 90, 92]); box(c, X + .5, X + .9, y + .75, y + 1.1, Z + .2, Z + .26, [40, 42, 46]); }
    }
    let nq = X2.length * 2; for (const e of Q) nq += e[8] ? 6 : 5; const A = new Int16Array(nq * 16), N = new Int8Array(nq * 16), L = new Uint8Array(nq * 16), X = new Uint32Array(nq * 6); let i = 0, k = 0;
    const F = [[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1], 0, 0, 1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0], 0, 0, -1], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1], 1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0], -1, 0, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0], 0, 1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], 0, -1, 0]], tri = () => { const s = i * 4; X[k++] = s; X[k++] = s + 1; X[k++] = s + 2; X[k++] = s; X[k++] = s + 2; X[k++] = s + 3; i++; };
    for (const [c, x0, x1, y0, y1, z0, z1, col, all] of Q) for (let f = 0; f < (all ? 6 : 5); f++) { const G = F[f]; for (let j = 0; j < 4; j++) { const a = (i * 4 + j) * 4; A[a] = 100 * (G[j][0] ? x1 : x0); A[a + 1] = 100 * (G[j][1] ? y1 : y0); A[a + 2] = 100 * (G[j][2] ? z1 : z0); A[a + 3] = c; N[a] = G[4] * 127; N[a + 1] = G[5] * 127; N[a + 2] = G[6] * 127; L[a] = col[0]; L[a + 1] = col[1]; L[a + 2] = col[2]; L[a + 3] = 9; } tri(); }
    for (const [c, x0, x1, y0, y1, z0, z1, dir] of X2) for (let f = 0; f < 2; f++) { const t = .035, ox = dir === 0 ? 0 : f ? 0 : t, oy = dir === 2 ? 0 : f ? t : 0, oz = dir === 1 ? 0 : dir === 0 ? (f ? 0 : t) : f ? t : 0, V = [[x0 - ox, y0 - oy, z0 - oz], [x1 - ox, y1 - oy, z1 - oz], [x1 + ox, y1 + oy, z1 + oz], [x0 + ox, y0 + oy, z0 + oz]]; for (let j = 0; j < 4; j++) { const a = (i * 4 + j) * 4; A[a] = V[j][0] * 100; A[a + 1] = V[j][1] * 100; A[a + 2] = V[j][2] * 100; A[a + 3] = c; N[a + 1] = 110; N[a] = f ? 60 : 0; N[a + 2] = f ? 0 : 60; L[a] = 90; L[a + 1] = 50; L[a + 2] = 36; L[a + 3] = 10; } tri(); }
    const g = new T.BufferGeometry(); this.geo(g, A, N, L, X); b.inner = this.mesh(b, g); b.inner.visible = false;
    // rubble mound: a sheet that rises as storeys are crushed and spills over the old outline
    const pd = b.pd = 2, W = (b.nx + pd * 2) * 2, H = (b.ny + pd * 2) * 2, mg = new T.PlaneGeometry(W * b.cx / 2, H * b.cy / 2, W, H); mg.rotateX(-Math.PI / 2); mg.translate(b.mx, -.6, b.mz); b.mound = new T.Mesh(mg, Ruin.moundMat); b.mound.position.copy(b.mesh.position); b.mound.rotation.y = b.yaw; b.mound.receiveShadow = b.mound.castShadow = true; b.mound.visible = false; this.scene.add(b.mound);
    b.jag = Float32Array.from({ length: (W + 1) * (H + 1) }, () => rnd(.55, 1.4));
  }
  pose(b, c, px, py, pz, qx, qy, qz, qw, char) { const o = c * 16, D = b.D; D[o] = px; D[o + 1] = py; D[o + 2] = pz; D[o + 3] = (b.ex[c] ? 3 : 1) + Math.min(.98, char ?? D[o + 3] % 1); D[o + 4] = qx; D[o + 5] = qy; D[o + 6] = qz; D[o + 7] = qw; b.up = true; }
  // rooms are only drawn next to a break, so an untouched facade never changes
  expose(b, c) { if (c < 0 || b.ex[c]) return; b.ex[c] = 1; if (b.D[c * 16 + 3] >= 1) { b.D[c * 16 + 3] += 2; b.up = true; } }
  around(b, c, f) { const C = b.C, x = C[c * 4], y = C[c * 4 + 1], z = C[c * 4 + 2]; for (const s of SIDE) { const o = this.at(b, x + s[0], y + s[1], z + s[2]); if (o >= 0) f(o, s[3], s[4]); } }
  tear(b, c, bit) { const o = c * 16 + 8; b.D[o] = (b.D[o] | bit); b.up = true; }
  hide(b, c) { b.D[c * 16 + 3] = 0; b.up = true; }
  harm(b, c, d) { const o = c * 16 + 9; if (d > b.D[o]) { b.D[o] = Math.min(1, d); b.up = true; } }

  count(b, c) { this.expose(b, c); this.around(b, c, (o, m, n) => { this.expose(b, o); this.tear(b, o, n); if (b.st[o] === 1) this.harm(b, o, rnd(.15, .55)); }); b.alive--; this.gone++; this.onBreak(b, c); if (!b.down && b.alive < b.nc * .30) { b.down = true; this.onDown(b); } }
  crumble(b, c, wp, vel, big = 1) {
    if (b.st[c] === 1 || b.st[c] === 2) this.count(b, c); b.st[c] = 0; this.hide(b, c); const R = b.col[c * 3], G = b.col[c * 3 + 1], Bl = b.col[c * 3 + 2], s = b.C[c * 4 + 3];
    if (this.credit > 0) { const n = s ? 4 : 1; this.credit -= n; this.fx.rubble(wp, n, R, G, Bl, vel, b.cx * .4); } if (this.dustCredit > 0 && Math.random() < (s ? .85 : .4) * big) { this.dustCredit--; this.fx.dust(wp, b.cx * rnd(.9, 1.7), vel, .42 + R * .5); } if (b.gl[c] && Math.random() < .5) this.fx.glass?.(wp, 3, b.cx * .4);
  }
  loose(b, c, vx, vy, vz) {      // send one bay flying (velocity in building axes)
    if (this.fly.length > this.maxFly) { this.toWorld(b, this.mid(b, c, v)); this.crumble(b, c, v, null); return; }
    if (b.st[c] === 1 || b.st[c] === 2) this.count(b, c); const o = c * 16; q.set(b.D[o + 4], b.D[o + 5], b.D[o + 6], b.D[o + 7]); const m = this.mid(b, c, new T.Vector3()), p = m.clone().applyQuaternion(q); p.x += b.D[o]; p.y += b.D[o + 1]; p.z += b.D[o + 2]; b.st[c] = 3; this.tear(b, c, 63);
    this.fly.push({ b, c, m, p, vx, vy, vz, q: q.clone(), wx: rnd(-1.6, 1.6), wy: rnd(-1, 1), wz: rnd(-1.6, 1.6), t: 0 });
  }

  /** damage inside a ball. imp: world velocity given to what breaks; o.char blackens */
  hit(p, r, pow, imp, o = {}) {
    let n = 0;
    for (const b of this.B) {
      if (!b.alive || b === o.not) continue; const [lx, lz] = this.toLocal(b, p.x, p.z); if ((lx - b.mx) ** 2 + (lz - b.mz) ** 2 > (b.R + r) ** 2 || p.y - r > b.h + 3) continue;
      const i0 = Math.max(0, Math.floor((lx - r - b.x0) / b.cx)), i1 = Math.min(b.nx - 1, Math.floor((lx + r - b.x0) / b.cx)), j0 = Math.max(0, Math.floor((-lz - r - b.y0) / b.cy)), j1 = Math.min(b.ny - 1, Math.floor((-lz + r - b.y0) / b.cy)); if (i0 > i1 || j0 > j1) continue;
      const ivx = imp ? imp.x * b.cos - imp.z * b.sin : 0, ivz = imp ? imp.x * b.sin + imp.z * b.cos : 0, ivy = imp ? imp.y : 0; let hurt = false;
      for (let k = 0; k < b.nz; k++) {
        if (b.zs[k] > p.y + r || b.zt[k] < p.y - r) continue;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const c = b.idx[(k * b.ny + j) * b.nx + i]; if (c < 0 || b.st[c] !== 1) continue; const m = this.mid(b, c, v), d = Math.hypot(m.x - lx, m.y - p.y, m.z - lz); if (d > r + b.cx * .35) continue; if (!hurt) this.wake(b);
          const f = pow * (1.15 - .75 * Math.min(1, d / r)); b.hp[c] -= f; hurt = true; this.harm(b, c, .25 + .75 * (1 - Math.max(0, b.hp[c]) / b.hp0[c]));
          if (o.char) b.D[c * 16 + 3] = (b.ex[c] ? 3 : 1) + Math.min(.98, b.D[c * 16 + 3] % 1 + o.char), b.up = true;
          if (b.hp[c] <= 0) { n++; b.ox = m.x; b.oz = m.z; const s = rnd(.5, 1.1), e = o.burst ?? 7; if (Math.random() < (o.fly ?? .5)) this.loose(b, c, ivx * s + (m.x - lx) / (d + 1) * e, ivy * s + rnd(1, 7), ivz * s + (m.z - lz) / (d + 1) * e); else { this.toWorld(b, m, v2); this.crumble(b, c, v2, imp); } }
        }
      }
      if (hurt) { b.dirty = true; const l = Math.hypot(ivx, ivz); if (l > 1) { b.px = ivx / l; b.pz = ivz / l; } else { const l2 = Math.hypot(b.mx - lx, b.mz - lz) || 1; b.px = (b.mx - lx) / l2; b.pz = (b.mz - lz) / l2; } }
    }
    return n;
  }
  wake(b) { this.inside(b); b.inner.visible = true; if (!b.hurt) { b.hurt = true; this.onHurt0?.(b); this.onFirst(b); } }
  /** shock wave: windows go, walls stay */
  shatter(p, r, k = .5) { let n = 0; for (const b of this.B) { if (!b.alive) continue; const [lx, lz] = this.toLocal(b, p.x, p.z); if ((lx - b.mx) ** 2 + (lz - b.mz) ** 2 > (b.R + r) ** 2) continue; for (let c = 0; c < b.nc; c++) { if (!b.gl[c] || b.st[c] !== 1) continue; const m = this.mid(b, c, v), d = Math.hypot(m.x - lx, m.y - p.y, m.z - lz); if (d > r || b.D[c * 16 + 9] > .3) continue; const e = k * (1.1 - d / r) * rnd(.4, 1.3); if (e < .06) continue; this.harm(b, c, e); if (n++ < 26) this.fx.glass?.(this.toWorld(b, m, v2), 3, b.cx * .4); } } return n; }
  solid(x, z, r, y0, y1, only) {
    let n = 0;
    for (const b of this.B) {
      if (!b.alive || (only && !only(b))) continue; const [lx, lz] = this.toLocal(b, x, z); if ((lx - b.mx) ** 2 + (lz - b.mz) ** 2 > (b.R + r) ** 2) continue;
      const i0 = Math.max(0, Math.floor((lx - r - b.x0) / b.cx)), i1 = Math.min(b.nx - 1, Math.floor((lx + r - b.x0) / b.cx)), j0 = Math.max(0, Math.floor((-lz - r - b.y0) / b.cy)), j1 = Math.min(b.ny - 1, Math.floor((-lz + r - b.y0) / b.cy));
      for (let k = 0; k < b.nz && b.zs[k] < y1; k++) { if (b.zt[k] < y0) continue; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = b.idx[(k * b.ny + j) * b.nx + i]; if (c >= 0 && b.st[c] === 1 && b.C[c * 4 + 3]) n++; } }
    }
    return n;
  }
  ray(o, d, max, step = 3) { for (let t = 0; t < max; t += step) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y < 0) return t; if (this.solidPoint(x, y, z)) return t; } return -1; }
  solidPoint(x, y, z, not) {
    for (const b of this.B) {
      if (!b.alive || y > b.h + 2 || b === not) continue; const dx = x - b.x, dz = z - b.z; if (dx * dx + dz * dz > (b.R + 60) ** 2) continue; const lx = dx * b.cos - dz * b.sin, lz = dx * b.sin + dz * b.cos, i = Math.floor((lx - b.x0) / b.cx), j = Math.floor((-lz - b.y0) / b.cy); if (i < 0 || j < 0 || i >= b.nx || j >= b.ny) continue;
      let k = b.nz - 1; while (k > 0 && b.zs[k] > y) k--; const c = b.idx[(k * b.ny + j) * b.nx + i]; if (c >= 0 && b.st[c] === 1) return b;
    }
    return null;
  }

  // ---- statics.  S: how well a bay is held (3 = columns straight down to the ground, 2 and 1 = hanging off a neighbour, 0 = nothing)
  support(b) {
    const { nx, ny, nz, st, idx, S } = b, lay = nx * ny; S.fill(0);
    for (let k = 0; k < nz; k++) {
      let any = false;
      for (let e = 0; e < lay; e++) { const c = idx[k * lay + e]; if (c < 0 || st[c] !== 1) continue; if (k === 0) S[c] = 3; else { const u = idx[(k - 1) * lay + e]; if (u >= 0 && st[u] === 1) S[c] = S[u]; } if (S[c]) any = true; }
      if (any) for (let it = 0; it < 2; it++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
        const c = idx[(k * ny + y) * nx + x]; if (c < 0 || st[c] !== 1 || S[c] === 3) continue; let m = S[c]; for (let s = 0; s < 4; s++) { const o = this.at(b, x + SIDE[s][0], y + SIDE[s][1], k); if (o >= 0 && st[o] === 1 && S[o] - 1 > m) m = S[o] - 1; } S[c] = m;
      }
    }
  }
  // weight runs down the columns; a bay without a column hands its load to the neighbour that holds it
  loads(b) {
    const { nx, ny, nz, st, idx, S, L, Li, C } = b, lay = nx * ny; Li.fill(0); L.fill(0);
    for (let k = nz - 1; k >= 0; k--) for (let s = 1; s < 4; s++) for (let e = 0; e < lay; e++) {
      const c = idx[k * lay + e]; if (c < 0 || st[c] !== 1 || S[c] !== s) continue; const w = L[c] = Li[c] + (C[c * 4 + 3] ? 1 : .25); if (k === 0) continue; const u = idx[(k - 1) * lay + e];
      if (u >= 0 && st[u] === 1) { Li[u] += w; continue; } const x = e % nx, y = e / nx | 0; let to = -1, m = s; for (let i = 0; i < 4; i++) { const o = this.at(b, x + SIDE[i][0], y + SIDE[i][1], k); if (o >= 0 && st[o] === 1 && S[o] > m) { m = S[o]; to = o; } } if (to >= 0) Li[to] += w;
    }
  }
  settle(b, dt) {
    b.dirty = false; const { nx, ny, nz, C, st, idx, S, L, cap, hp, hp0 } = b, lay = nx * ny; this.support(b); this.loads(b); let crush = nz, unrest = false;
    for (let k = 0; k < nz - 1 && k < crush; k++) { let have = 0, above = 0; for (let e = 0; e < lay; e++) { const c = idx[k * lay + e]; if (c >= 0 && st[c] === 1 && S[c] === 3 && C[c * 4 + 3]) have += .3 + .7 * hp[c] / hp0[c]; const a = idx[(k + 1) * lay + e]; if (a >= 0 && st[a] === 1 && C[a * 4 + 3]) above++; } if (above > 3 && have < above * (b.hard > 1 ? .24 : .30)) crush = k + 1; }
    // overloaded columns crack, then burst; their share moves on to the next ones
    for (let c = 0; c < b.nc; c++) {
      if (st[c] !== 1 || !S[c]) continue; const r = L[c] / (cap[c] * (.35 + .65 * Math.max(0, hp[c]) / hp0[c])); if (r < 1) continue; unrest = true; hp[c] -= Math.min(1.6, (r - 1) * 1.5 + .12) * dt * hp0[c] * 2.2; this.harm(b, c, 1 - .75 * Math.max(0, hp[c]) / hp0[c]);
      if (Math.random() < dt * 3) { this.mid(b, c, v); this.toWorld(b, v); this.fx.dust(v, rnd(2, 4), null, .5); }
      if (hp[c] <= 0) { this.mid(b, c, v); b.ox = v.x; b.oz = v.z; this.jet(b, c, 1); this.toWorld(b, v, v2); this.crumble(b, c, v2, null); b.dirty = true; }
    }
    if (unrest && b.rest <= 0) this.onGroan(b); b.rest = unrest ? .8 : Math.max(0, b.rest - dt); if (unrest) b.dirty = true;
    const seen = b.seen ||= new Uint8Array(b.nc); seen.fill(0); const bad = c => c >= 0 && st[c] === 1 && !seen[c] && (S[c] <= 0 || C[c * 4 + 2] >= crush);
    for (let c = 0; c < b.nc; c++) if (bad(c)) {
      const G = [c]; seen[c] = 1; for (let i = 0; i < G.length; i++) { const e = G[i], x = C[e * 4], y = C[e * 4 + 1], z = C[e * 4 + 2]; for (const s of SIDE) { const o = this.at(b, x + s[0], y + s[1], z + s[2]); if (bad(o)) { seen[o] = 1; G.push(o); } } }
      if (G.length < 5) { for (const e of G) this.loose(b, e, rnd(-2, 2), 0, rnd(-2, 2)); continue; } this.release(b, G, crush < nz);
    }
  }
  release(b, G, whole) {
    const { nx, ny, C, st, S } = b, cols = new Map(); let mx = 0, mz = 0, k0 = 99, k1 = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const e of G) { st[e] = 2; const u = C[e * 4] + C[e * 4 + 1] * nx; let k = cols.get(u); if (!k) cols.set(u, k = { u, x: C[e * 4], y: C[e * 4 + 1], l: [], Y: 0, v: 0, w: 0 }); k.l.push(e); this.mid(b, e, v); mx += v.x; mz += v.z; k0 = Math.min(k0, C[e * 4 + 2]); k1 = Math.max(k1, C[e * 4 + 2]); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); }
    mx /= G.length; mz /= G.length; for (const e of G) this.around(b, e, (o, m, n) => { if (st[o] !== 2) { this.expose(b, e); this.expose(b, o); this.tear(b, e, m); this.tear(b, o, n); } }); for (const k of cols.values()) k.l.sort((a, d) => C[a * 4 + 2] - C[d * 4 + 2]);
    let sx = 0, sz = 0, sn = 0; for (let e = 0; e < b.nc; e++) if (st[e] === 1 && S[e] === 3 && C[e * 4 + 2] === Math.max(0, k0 - 1)) { this.mid(b, e, v); sx += v.x; sz += v.z; sn++; }
    let fx = sn ? mx - sx / sn : b.px, fz = sn ? mz - sz / sn : b.pz; const off = Math.hypot(fx, fz) || 1; fx /= off; fz /= off; const H = b.zt[k1] - b.zs[k0], wide = Math.abs(fx) * (x1 - x0 + b.cx) + Math.abs(fz) * (z1 - z0 + b.cy);
    this.toWorld(b, v2.set(mx, b.zs[k0] + 3, mz));
    if (H > wide * 1.12 && H > 17 && k0 < 4 && (off > wide * .10 || !sn)) {      // a slender block goes over like a felled tree
      const reach = Math.max(...[[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => (x - mx) * fx + (z - mz) * fz)) * .62; this.topple.push({ b, G, th: .015, w: .06, fx, fz, hx: mx + fx * reach, hz: mz + fz * reach, hy: b.zs[k0], H, t: 0, n: G.length }); this.onCrash(b, G.length, v2, false, 1); return;
    }
    const wave = whole ? 46 : 60; for (const k of cols.values()) { const x = b.x0 + b.cx * (k.x + .5), z = -(b.y0 + b.cy * (k.y + .5)); k.w = Math.min(1.5, Math.hypot(x - b.ox, z - b.oz) / wave) * rnd(.85, 1.15); }
    let wm = 9; for (const k of cols.values()) wm = Math.min(wm, k.w); for (const k of cols.values()) k.w += .22 - wm;
    const list = [...cols.values()]; for (const k of list) k.nb = [cols.get(k.u + 1), cols.get(k.u - 1), cols.get(k.u + nx), cols.get(k.u - nx)].map((o, i) => o && (i > 1 || o.y === k.y) ? o : null);
    this.groups.push({ b, cols: list, n: G.length, n0: G.length, t: 0, k0, boom: 0, bx: 0, bz: 0, px: mx, pz: mz }); this.onCrash(b, G.length, v2);
  }
  // air pressed out of a storey that is being crushed
  jet(b, c, k) { const x = b.C[c * 4], y = b.C[c * 4 + 1], z = b.C[c * 4 + 2]; if (this.dustCredit < 1) return; for (let i = 0; i < 4; i++) { const s = SIDE[i], o = this.at(b, x + s[0], y + s[1], z); if (o >= 0 && b.st[o] && b.st[o] < 3) continue; const dx = s[0] * b.cx * .55, dz = -s[1] * b.cy * .55; v3.set(b.D[c * 16 + 12] + dx, 0, b.D[c * 16 + 14] + dz); this.toWorld(b, v3); v3.y = Math.max(1.5, b.D[c * 16 + 13] + b.D[c * 16 + 1] + 1.5); const wx = dx * b.cos + dz * b.sin, wz = -dx * b.sin + dz * b.cos, l = Math.hypot(wx, wz) || 1; this.dustCredit--; this.fx.jet?.(v3, wx / l, wz / l, k); } }
  fall(g, dt) {
    const b = g.b, { C, st, idx, nx } = b, lay = nx * b.ny; g.t += dt; let hits = 0;
    for (const k of g.cols) {
      if (!k.l.length) continue; if (g.t < k.w) { const e = g.t / k.w; k.Y = Math.max(k.Y, .30 * e * e); } else { k.v = Math.min(k.v + 9.4 * dt, 40); }
      let a = 0, m = 0; for (const o of k.nb) if (o && o.l.length && Math.abs(o.Y - k.Y) < 5.5) { a += o.Y - k.Y; m++; } if (m) k.v += a / m * 7 * dt; if (k.v < 0) k.v = 0; k.Y += k.v * dt;
      while (k.l.length) {
        const c = k.l[0], z = C[c * 4 + 2], bot = b.zs[z] - k.Y, h = b.zt[z] - b.zs[z]; let s = b.pile[k.u] * .6, under = -1; for (let i = z - 1; i >= 0; i--) { const e = idx[i * lay + k.u]; if (e >= 0 && st[e] === 1) { s = b.zt[i]; under = e; break; } }
        if (bot > s - h * .5) break; k.l.shift(); g.n--; hits++; const m = this.mid(b, c, v); m.y = Math.max(s + 1, bot + h / 2); g.bx += m.x; g.bz += m.z; this.toWorld(b, m, v2); if (Math.random() < .5) this.jet(b, c, 1.2);
        if (!k.l.length && Math.random() < .6 && C[c * 4 + 3]) { this.rest(b, c, k.u); this.fx.dust(v2, b.cx * 1.6, null, .5); } else if (Math.random() < .07) { const dx = m.x - g.px, dz = m.z - g.pz, l = Math.hypot(dx, dz) || 1, f = rnd(4, 13); this.loose(b, c, dx / l * f, rnd(1, 8), dz / l * f); } else this.crumble(b, c, v2, null, .6);
        b.pile[k.u] = Math.min(8, b.pile[k.u] + h * .125); b.mdirty = true; k.v = Math.max(5, k.v * .74);
        if (under >= 0) { b.hp[under] -= .55 + Math.min(1.4, k.v * .07); this.harm(b, under, .9); if (b.hp[under] <= 0) { this.mid(b, under, v); this.toWorld(b, v, v2); this.jet(b, under, 1); this.crumble(b, under, v2, null, .5); } else k.v *= .8; b.dirty = true; }
      }
    }
    if (hits) g.boom += hits;
    for (const k of g.cols) {
      if (!k.l.length) continue; const [r, l, f, n] = k.nb, y = o => o && o.l.length ? o.Y : k.Y, lim = .42; let gx = clamp((y(r) - y(l)) / (2 * b.cx), -lim, lim), gz = clamp((y(f) - y(n)) / (2 * b.cy), -lim, lim); k.gx = (k.gx || 0) + (gx - (k.gx || 0)) * Math.min(1, dt * 7); k.gz = (k.gz || 0) + (gz - (k.gz || 0)) * Math.min(1, dt * 7);
      const jt = Math.min(1, k.Y / 14) * .035; let base = -1;
      for (const c of k.l) { const o = c * 16, D = b.D, my = D[o + 13] + D[o + 15] / 2; if (base < 0) base = my; const h = Math.min(30, my - base), w = (c * 7919 % 13 - 6) / 6 * jt; q.setFromEuler(eu.set(-Math.atan(k.gz) + w, w * .6, -Math.atan(k.gx) - w)); v.set(D[o + 12], my, D[o + 14]).applyQuaternion(q); this.pose(b, c, D[o + 12] + k.gx * h * .55 - v.x, my - k.Y - v.y, D[o + 14] - k.gz * h * .55 - v.z, q.x, q.y, q.z, q.w); }
    }
    if (g.boom > 14 || (g.boom && g.n <= 0)) { this.toWorld(b, v2.set(g.bx / g.boom, 3, g.bz / g.boom)); this.onCrash(b, g.boom, v2, true); g.boom = g.bx = g.bz = 0; } return g.n > 0;
  }
  tip(g, dt) {
    const b = g.b, C = b.C; g.t += dt; g.w += 14.2 / g.H * Math.sin(g.th + .02) * dt; g.th = Math.min(1.62, g.th + g.w * dt); q.setFromAxisAngle(ax.set(-g.fz, 0, g.fx).normalize().multiplyScalar(-1), g.th); let hits = 0, hx = 0, hz = 0; const brk = g.th > .55 ? dt * (g.th - .4) * .9 : 0, vv = g.w;
    for (let i = g.G.length - 1; i >= 0; i--) {
      const c = g.G[i], m = this.mid(b, c, v); v2.set(m.x - g.hx, m.y - g.hy, m.z - g.hz).applyQuaternion(q); const px = v2.x + g.hx, py = v2.y + g.hy, pz = v2.z + g.hz, low = m.y - g.hy; let out = 0;
      const u = Math.floor((px - b.x0) / b.cx), w = Math.floor((-pz - b.y0) / b.cy), pl = u >= 0 && w >= 0 && u < b.nx && w < b.ny ? b.pile[w * b.nx + u] * .5 : 0; if (py < 1.4 + pl) out = 1; else if (low < 6 && Math.random() < dt * (.6 + g.th * 3)) out = 1; else if (brk && Math.random() < brk) out = 2; else if (g.th > .12 && Math.random() < .06) { this.toWorld(b, v3.set(px, py, pz)); const o = this.solidPoint(v3.x, v3.y, v3.z, b); if (o) { this.hit(v3, 7, 1.2 + vv * low * .07, v2.set(g.fx * b.cos + g.fz * b.sin, -.3, -g.fx * b.sin + g.fz * b.cos).multiplyScalar(vv * low * .5), { not: b, fly: .4 }); out = 1; } }
      if (!out) { v3.copy(m).applyQuaternion(q); this.pose(b, c, px - v3.x, py - v3.y, pz - v3.z, q.x, q.y, q.z, q.w); continue; }
      g.G[i] = g.G[g.G.length - 1]; g.G.pop(); const sp = vv * low; if (out === 2) this.loose(b, c, g.fx * sp * Math.cos(g.th) + rnd(-3, 3), -sp * Math.sin(g.th) + rnd(0, 4), g.fz * sp * Math.cos(g.th) + rnd(-3, 3)); else { hits++; this.toWorld(b, v3.set(px, Math.max(1.5, py), pz)); hx += v3.x; hz += v3.z; if (low > 8 && Math.random() < .3) { this.pose(b, c, px - m.x, 0, pz - m.z, 0, 0, 0, 1); this.lay(b, c, px, pz, .6); } else this.crumble(b, c, v3, null, .8); if (u >= 0 && w >= 0 && u < b.nx && w < b.ny) { b.pile[w * b.nx + u] = Math.min(6, b.pile[w * b.nx + u] + .5); b.mdirty = true; } }
    }
    if (hits) { g.boom = (g.boom || 0) + hits; g.bx = hx / hits; g.bz = hz / hits; } if (g.boom > 9 || (g.boom && !g.G.length)) { this.onCrash(b, g.boom * 1.6, v2.set(g.bx, 3, g.bz), true, 1); g.boom = 0; } if (g.th > 1.6) for (const c of g.G.splice(0)) { this.toWorld(b, this.mid(b, c, v)); this.crumble(b, c, v, null, .3); } return g.G.length > 0;
  }
  lay(b, c, x, z, y) { if (b.st[c] === 1 || b.st[c] === 2) this.count(b, c); b.st[c] = 4; this.tear(b, c, 63); const m = this.mid(b, c, v); q.setFromEuler(eu.set(rnd(-.6, .6), rnd(-.5, .5), rnd(-.6, .6))); v2.copy(m).applyQuaternion(q); this.pose(b, c, x + rnd(-1.5, 1.5) - v2.x, y + rnd(-.8, .9) - v2.y, z + rnd(-1.5, 1.5) - v2.z, q.x, q.y, q.z, q.w); }
  rest(b, c, u) { this.mid(b, c, v); this.lay(b, c, v.x, v.z, b.pile[u] * .55); }
  update(dt) {
    this.credit = Math.min(90, this.credit + dt * 2600); this.dustCredit = Math.min(9, this.dustCredit + dt * 95); this.tick += dt; const go = this.tick > .07;
    if (go) { for (const b of this.B) if (b.dirty) this.settle(b, this.tick); this.tick = 0; }
    for (let i = this.groups.length - 1; i >= 0; i--) if (!this.fall(this.groups[i], dt)) this.groups.splice(i, 1);
    for (let i = this.topple.length - 1; i >= 0; i--) if (!this.tip(this.topple[i], dt)) this.topple.splice(i, 1);
    for (let i = this.fly.length - 1; i >= 0; i--) {
      const f = this.fly[i], b = f.b; f.t += dt; f.vy -= 9.8 * dt; f.p.x += f.vx * dt; f.p.y += f.vy * dt; f.p.z += f.vz * dt; q2.set(f.wx * dt * .5, f.wy * dt * .5, f.wz * dt * .5, 0).multiply(f.q); f.q.set(f.q.x + q2.x, f.q.y + q2.y, f.q.z + q2.z, f.q.w + q2.w).normalize();
      const ix = Math.floor((f.p.x - b.x0) / b.cx), iy = Math.floor((-f.p.z - b.y0) / b.cy), gy = (ix >= 0 && iy >= 0 && ix < b.nx && iy < b.ny ? b.pile[iy * b.nx + ix] * .7 : 0) + 1.5, sp = Math.hypot(f.vx, f.vy, f.vz);
      if (sp > 13 && f.t > .25 && (i + (f.t * 60 | 0)) % 4 === 0) { this.toWorld(b, v.copy(f.p)); if (this.solidPoint(v.x, v.y, v.z, b)) { this.hit(v, 4.5, .7, null, { not: b, fly: .15 }); this.crumble(b, f.c, v, null); this.fly.splice(i, 1); this.fx.thud?.(v, sp); continue; } }
      if (f.p.y < gy && f.vy < 0) {
        this.toWorld(b, v.copy(f.p)); if (sp > 14 && Math.random() < .6) { this.crumble(b, f.c, v, null); this.fly.splice(i, 1); this.fx.thud?.(v, sp); continue; }
        f.p.y = gy; f.vy *= -.22; f.vx *= .5; f.vz *= .5; f.wx *= .45; f.wy *= .4; f.wz *= .45; if (sp > 6) this.fx.dust(v, 5, null, .55); if (sp < 3.2) { b.st[f.c] = 4; this.fly.splice(i, 1); }
      }
      if (sp > 6 && this.dustCredit > 5 && Math.random() < dt * 3) { this.dustCredit--; this.fx.dust(this.toWorld(b, v.copy(f.p)), 3.4, null, .5); }
      v.copy(f.m).applyQuaternion(f.q); this.pose(b, f.c, f.p.x - v.x, f.p.y - v.y, f.p.z - v.z, f.q.x, f.q.y, f.q.z, f.q.w);
    }
    for (const b of this.B) { if (b.up) { b.tex.needsUpdate = true; b.up = false; } if (b.mdirty && go) this.heap(b); }
  }
  heap(b) {
    b.mdirty = false; b.mound.visible = true; const p = b.pd, w = b.nx + p * 2, h = b.ny + p * 2, A = b.ha ||= new Float32Array(w * h), B = b.hb ||= new Float32Array(w * h); A.fill(0); for (let j = 0; j < b.ny; j++) for (let i = 0; i < b.nx; i++) A[(j + p) * w + i + p] = b.pile[j * b.nx + i];
    for (let it = 0; it < 2; it++) { const S = it ? B : A, D = it ? A : B; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = S[j * w + i] * 4, n = 4; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = i + x, Y = j + y; if (X >= 0 && Y >= 0 && X < w && Y < h) s += S[Y * w + X]; n++; } D[j * w + i] = s / n; } }
    const P = b.mound.geometry.attributes.position, W = w * 2 + 1, H = h * 2 + 1, at = (i, j) => i < 0 || j < 0 || i >= w || j >= h ? 0 : A[j * w + i]; for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { const x = c / 2 - .5, y = h - r / 2 - .5, i = Math.floor(x), j = Math.floor(y), u = x - i, t = y - j, e = (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - t) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * t; P.setY(r * W + c, e < .12 ? -.6 : e * b.jag[r * W + c] - .35); }
    P.needsUpdate = true; b.mound.geometry.computeVertexNormals();
  }
  reset() {
    this.fly.length = this.groups.length = this.topple.length = 0; this.gone = 0;
    for (const b of this.B) if (b.hurt || b.alive < b.nc || b.D.some((x, i) => i % 16 === 9 && x > 0)) { b.st.fill(1); b.ex.fill(0); b.alive = b.nc; b.down = b.dirty = b.hurt = false; b.rest = 0; b.pile.fill(0); if (b.mound) b.mound.visible = b.inner.visible = false; b.hp.set(b.hp0); for (let c = 0; c < b.nc; c++) { b.D[c * 16 + 8] = b.D[c * 16 + 9] = 0; this.pose(b, c, 0, 0, 0, 0, 0, 0, 1, 0); } }
  }
}
Ruin.moundMat = new T.MeshStandardMaterial({ color: 0x8a8177, roughness: 1 });
Ruin.moundMat.onBeforeCompile = s => { s.uniforms.uNo = uNo; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;' + NOISE).replace('#include <color_fragment>', 'float a=fb(vQ.xz*.8),c=vn(vQ.xz*3.1),e=vn(vQ.xz*vec2(1.7,5.3)+vQ.y),br=step(.70,vn(vQ.xz*1.9+40.)); diffuseColor.rgb*=.35+.75*a+.35*step(.62,c)-.25*step(c,.28); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.12,.085)*(.5+e),br*.55); if(vQ.y<-.12) discard;').replace('#include <normal_fragment_maps>', 'vec3 dn=vec3(vn(vQ.xz*2.7)-.5,0.,vn(vQ.zx*2.7+9.)-.5)+.6*vec3(vn(vQ.xz*7.)-.5,0.,vn(vQ.zx*7.+5.)-.5);normal=normalize(normal+(viewMatrix*vec4(dn,0.)).xyz*1.7);'); };
