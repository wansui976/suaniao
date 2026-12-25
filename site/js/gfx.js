// picture pipeline: noise texture, two shadow maps, ambient occlusion, bloom, tone curve
import * as T from '../three.module.min.js';

// ---- value noise baked into a texture with its own mip levels: cheaper than computing it, and it fades out instead of shimmering
export const uNo = { value: (() => {
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, C = 128, K = 4, N = C * K, G = Float32Array.from({ length: C * C }, r), h = T.DataUtils.toHalfFloat, w = [0, 1, 2, 3].map(i => { const f = i / K; return f * f * (3 - 2 * f); }); let D = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = x / K | 0, j = y / K | 0, u = w[x % K], v = w[y % K], i1 = (i + 1) % C, j1 = (j + 1) % C; D[y * N + x] = (G[j * C + i] * (1 - u) + G[j * C + i1] * u) * (1 - v) + (G[j1 * C + i] * (1 - u) + G[j1 * C + i1] * u) * v; }
  const mips = []; for (let n = N; n >= 1; n >>= 1) { mips.push({ data: Uint16Array.from(D, h), width: n, height: n }); if (n > 1) { const m = n >> 1, E = new Float32Array(m * m); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) E[y * m + x] = (D[2 * y * n + 2 * x] + D[2 * y * n + 2 * x + 1] + D[(2 * y + 1) * n + 2 * x] + D[(2 * y + 1) * n + 2 * x + 1]) / 4; D = E; } }
  const t = new T.DataTexture(mips[0].data, N, N, T.RedFormat, T.HalfFloatType); t.mipmaps = mips; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
})() };
export const NOISE = `
uniform sampler2D uNo;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){return texture2D(uNo,(p+.125)*.0078125).r;}
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3+1.3)*.08;}
vec3 pave(vec3 k,vec2 p,float D){float a=1.-smoothstep(14.,62.,D);if(a<=0.)return k;vec2 q=p/vec2(.9,.6);q.x+=.5*mod(floor(q.y),2.);vec2 c=floor(q),f=abs(fract(q)-.5),w=vec2(.012,.018)+fwidth(p)/vec2(.9,.6)*.7;float j=max(smoothstep(.5-w.x*2.,.5-w.x*.6,f.x),smoothstep(.5-w.y*2.,.5-w.y*.6,f.y))*min(1.,.03/max(w.x,w.y)*1.6);return k*(1.-.38*j*a)*(1.+a*.17*(h21(c)-.5))*(1.+a*.16*(vn(p*23.)-.5));}`;

// ---- tone curve: AgX with a little more contrast and colour
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('color = AgXOutsetMatrix * color;', 'color = pow(max(vec3(0.), color), vec3(1.26)); color = max(vec3(0.), mix(vec3(dot(color, vec3(.2126, .7152, .0722))), color, 1.30)); color = AgXOutsetMatrix * color;');

// ---- one sun, two shadow maps: a sharp one around the player, a wide one behind it
{
  const L = T.ShaderChunk.lights_fragment_begin, a = L.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = L.indexOf('#if ( NUM_RECT_AREA_LIGHTS');
  if (a < 0 || b < a) throw Error('light chunk');
  T.ShaderChunk.lights_fragment_begin = L.slice(0, a) + `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight = directionalLights[ 0 ];
	getDirectionalLightInfo( directionalLight, directLight );
	#if defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 1 )
	if ( receiveShadow ) {
		vec2 e_ = abs( vDirectionalShadowCoord[ 0 ].xy - .5 ); float k_ = smoothstep( .495, .43, max( e_.x, e_.y ) ), n_ = 1., f_ = 1.;
		if ( k_ > 0. ) n_ = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowIntensity, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
		if ( k_ < 1. ) f_ = getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowIntensity, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] );
		directLight.color *= mix( f_, n_, k_ );
	}
	#endif
	RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
` + L.slice(b);
}

// ---- post
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fs = (uniforms, f) => new T.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false });
const DEPTH = 'uniform sampler2D dp;uniform vec4 pr;uniform vec2 nf;vec2 tc(vec2 u){vec2 s=vec2(textureSize(dp,0));return (floor(u*s+.01)+.5)/s;}float vz(vec2 u){float d=texture2D(dp,tc(u)).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}vec3 vp(vec2 u){u=tc(u);float z=vz(u);return vec3((u*2.-1.)*pr.xy*z,-z);}';
// ---- a broken pixel (0/0 in a surface normal) must not spread through the blur
T.ShaderChunk.opaque_fragment = T.ShaderChunk.opaque_fragment.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'if(!(dot(outgoingLight,vec3(1.))>=0.&&dot(outgoingLight,vec3(1.))<4000.))outgoingLight=vec3(.32,.33,.34);\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );');
export class Post {
  constructor(R) {
    this.R = R; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.q); this.ao = true; this.on = !!(R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float')); this.samples = 4; this.black = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.black.needsUpdate = true;
    const v = x => ({ value: x }), px = v(new T.Vector2()), pr = v(new T.Vector4()), nf = v(new T.Vector2());
    this.U = { px, pr, nf }; const D = { dp: v(null), pr, nf, px };
    this.mAO = fs({ ...D, rad: v(1) }, DEPTH + `uniform vec2 px;uniform float rad;varying vec2 u;void main(){vec3 p=vp(u);if(-p.z>900.){gl_FragColor=vec4(1.);return;}
vec3 r=vp(u+vec2(px.x,0.))-p,l=p-vp(u-vec2(px.x,0.)),t=vp(u+vec2(0.,px.y))-p,b=p-vp(u-vec2(0.,px.y));vec3 dx=abs(r.z)<abs(l.z)?r:l,dy=abs(t.z)<abs(b.z)?t:b,n=normalize(cross(dx,dy));
float R=clamp(-p.z*.045,.28,rad),s=R/(-p.z*pr.y)*.5,a=0.,f=6.2832*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));vec2 as=vec2(pr.y/pr.x,1.);s=min(s,.14);
for(int i=0;i<10;i++){float k=(float(i)+.5)/10.,g=f+float(i)*2.39996;vec2 q=u+vec2(cos(g),sin(g))*as*s*sqrt(k)*1.15;vec3 e=vp(q)-p;float d=length(e);a+=max(0.,dot(n,e)/(d+1e-4)-.12)*smoothstep(R*1.6,R*.5,d);}
a=1.-min(1.,a/10.*2.4);gl_FragColor=vec4(mix(a,1.,smoothstep(450.,900.,-p.z)),0.,0.,1.);}`);
    this.mBl = fs({ ...D, tx: v(null), dir: v(new T.Vector2()) }, DEPTH + 'uniform sampler2D tx;uniform vec2 dir;varying vec2 u;void main(){float z=vz(u),s=0.,w=0.,w0=1./z,ga=1./vz(u+dir)-w0,gb=w0-1./vz(u-dir),g=abs(ga)<abs(gb)?ga:gb;for(int i=-3;i<=3;i++){vec2 q=u+dir*float(i);float d=vz(q),e=1./max(w0+g*float(i),w0*.25),k=exp(-float(i*i)*.16)*exp(-abs(d-e)*16./z);s+=texture2D(tx,q).r*k;w+=k;}gl_FragColor=vec4(s/w,0.,0.,1.);}');
    this.mDn = fs({ tx: v(null), px: v(new T.Vector2()), first: v(0) }, 'uniform sampler2D tx;uniform vec2 px;uniform float first;varying vec2 u;vec3 g(vec2 o){vec3 c=min(texture2D(tx,u+o*px).rgb,vec3(24.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.55,3.2,l);}return c;}void main(){gl_FragColor=vec4((g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.)))*.125+(g(vec2(0.))*.5),1.);}');
    this.mUp = fs({ tx: v(null), px: v(new T.Vector2()) }, 'uniform sampler2D tx;uniform vec2 px;varying vec2 u;void main(){vec3 c=texture2D(tx,u).rgb*4.;c+=(texture2D(tx,u+px*vec2(1.,0.)).rgb+texture2D(tx,u-px*vec2(1.,0.)).rgb+texture2D(tx,u+px*vec2(0.,1.)).rgb+texture2D(tx,u-px*vec2(0.,1.)).rgb)*2.;c+=texture2D(tx,u+px).rgb+texture2D(tx,u-px).rgb+texture2D(tx,u+px*vec2(1.,-1.)).rgb+texture2D(tx,u+px*vec2(-1.,1.)).rgb;gl_FragColor=vec4(c/16.,1.);}'); this.mUp.blending = T.AdditiveBlending; this.mUp.transparent = true;
    this.mOut = fs({ tx: v(null), ao: v(null), bl: v(null), kb: v(.38), ka: v(1), tint: v(new T.Vector3(1, 1, 1)), vig: v(.16), hurt: v(0) }, `uniform sampler2D tx,ao,bl;uniform float kb,ka,vig,hurt;uniform vec3 tint;varying vec2 u;void main(){vec4 c=texture2D(tx,u);float a=texture2D(ao,u).r;a=mix(1.,a,ka*clamp(c.a,0.,1.));c.rgb*=mix(vec3(a),vec3(1.),.12*c.rgb/(c.rgb+1.));c.rgb+=texture2D(bl,u).rgb*kb;c.rgb*=tint;vec2 v=(u-.5)*vec2(1.,.9);float d=dot(v,v);c.rgb*=1.-vig*smoothstep(.12,.55,d);c.rgb=mix(c.rgb,vec3(.30,1.1,.80),hurt*smoothstep(.10,.46,d)*.55);gl_FragColor=vec4(c.rgb,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 vec3 o=clamp(gl_FragColor.rgb,0.,1.);o=o+.055*o*(1.-o)*4.*(1.-o);float ol=dot(o,vec3(.3,.59,.11));o=mix(o,vec3(ol)*vec3(.99,1.,1.03),.42*smoothstep(.04,.22,o.b-o.r)*(1.-smoothstep(.28,.62,ol)));o=clamp(mix(vec3(ol),o,1.10),0.,1.);o=mix(o,o*o*(3.-2.*o),.17);float dn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));gl_FragColor.rgb=o+(dn-.5)/255.;
}`);
  }
  /** a small picture drawn over the finished frame, sizes in CSS pixels */
  inset(scene, cam, r, h) { const R = this.R, p = R.getPixelRatio(), w = Math.round(r.width * p), k = Math.round(r.height * p); if (!this.I || this.I.width !== w || this.I.height !== k) { this.I?.dispose(); this.I = new T.WebGLRenderTarget(w, k, { type: this.on ? T.HalfFloatType : T.UnsignedByteType, samples: 4, generateMipmaps: false }); } this.mPic ||= fs({ tx: { value: null } }, 'uniform sampler2D tx;varying vec2 u;void main(){gl_FragColor=texture2D(tx,u);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'); const a = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(this.I); R.render(scene, cam); this.mPic.uniforms.tx.value = this.I.texture; R.setRenderTarget(null); R.setScissorTest(true); R.setScissor(r.left, h - r.bottom, r.width, r.height); R.setViewport(r.left, h - r.bottom, r.width, r.height); this.pass(this.mPic, null, false); R.setScissorTest(false); R.setViewport(0, 0, innerWidth, h); R.shadowMap.autoUpdate = a; }
  size(w, h) {
    this.w = w; this.h = h; this.free(); if (!this.on) return; const o = { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: false };
    this.A = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: this.samples, generateMipmaps: false }); this.A.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType);
    const a = Math.ceil(w / 2), b = Math.ceil(h / 2); this.O = [0, 1].map(() => new T.WebGLRenderTarget(a, b, { ...o, type: T.UnsignedByteType })); this.B = []; for (let i = 0, x = a, y = b; i < 5 && y > 8; i++, x = Math.ceil(x / 2), y = Math.ceil(y / 2)) this.B.push(new T.WebGLRenderTarget(x, y, o));
  }
  free() { for (const t of [this.A, ...(this.O || []), ...(this.B || [])]) if (t) { t.depthTexture?.dispose(); t.dispose(); } this.A = null; }
  pass(m, t, clear = true) { this.q.material = m; this.R.setRenderTarget(t); const c = this.R.autoClear; this.R.autoClear = clear; this.R.render(this.sc, this.cam); this.R.autoClear = c; }
  render(scene, cam, rad = 1) {
    const R = this.R; if (!this.on || !this.A) { R.setRenderTarget(null); R.render(scene, cam); return; }
    R.setRenderTarget(this.A); R.render(scene, cam); const sm = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; const U = this.U, f = Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1); U.pr.value.set(f * cam.aspect, f, 0, 0); U.nf.value.set(cam.near, cam.far);
    if (this.ao) { const [a, b] = this.O; U.px.value.set(1 / this.w, 1 / this.h); this.mAO.uniforms.dp.value = this.mBl.uniforms.dp.value = this.A.depthTexture; this.mAO.uniforms.rad.value = rad; this.pass(this.mAO, a); const B = this.mBl.uniforms; B.tx.value = a.texture; B.dir.value.set(1 / a.width, 0); this.pass(this.mBl, b); B.tx.value = b.texture; B.dir.value.set(0, 1 / a.height); this.pass(this.mBl, a); this.mOut.uniforms.ao.value = a.texture; } else this.mOut.uniforms.ao.value = this.black;
    const d = this.mDn.uniforms, L = this.B; let s = this.A; L.forEach((t, i) => { d.tx.value = s.texture; d.px.value.set(1 / s.width, 1 / s.height); d.first.value = i ? 0 : 1; this.pass(this.mDn, t); s = t; }); for (let i = L.length - 1; i > 0; i--) { this.mUp.uniforms.tx.value = L[i].texture; this.mUp.uniforms.px.value.set(1 / L[i].width, 1 / L[i].height); this.pass(this.mUp, L[i - 1], false); }
    this.mOut.uniforms.tx.value = this.A.texture; this.mOut.uniforms.bl.value = L[0].texture; this.pass(this.mOut, null); R.shadowMap.autoUpdate = sm;
  }
}

/** painted sports ground: every court, track lane and pitch line from its real size, so the lines stay thin and sharp up close */
export const SPORT = n => `
uniform vec4 rp,cA[${n}],cB[${n}];
float bx(vec2 a,vec2 h){vec2 d=a-h;return length(max(d,0.))+min(max(d.x,d.y),0.);}
vec3 sport(vec3 k,vec2 p,vec2 dx,vec2 dy,out float court){
 court=0.;vec2 u=(p-rp.xy)/rp.zw;if(min(min(u.x,u.y),min(1.-u.x,1.-u.y))<=.001)return k;
 vec4 t=textureLod(pt,vec2(u.x,1.-u.y),0.);court=smoothstep(.4,.6,t.r);ivec2 z=textureSize(pt,0);int id=int(texelFetch(pt,ivec2(int(u.x*float(z.x)),z.y-1-int(u.y*float(z.y))),0).g*63.75+.5);
 if(id<1||id>${n})return k;
 vec4 A=cA[id-1],B=cB[id-1];vec2 q=p-A.xy,l=vec2(dot(q,A.zw),dot(q,vec2(-A.w,A.z))),a=abs(l);float w=B.x,h=B.y,e=min(abs(bx(a,B.xy)),max(a.x,a.y-h)),th=.04,al=.88,m0=min(length(dx),length(dy)),m1=length(dx)+length(dy),s=max(m0,.004);
 if(B.z<2.5){
  float ky=bx(abs(vec2(a.x-w+2.9,a.y)),vec2(2.9,2.45));float ci=length(l)-1.8,r=min(6.6,h-.6);vec2 c=vec2(min(a.x-w+1.5,0.),a.y);
  e=min(e,min(min(abs(ky),abs(ci)),abs(length(c)-r)));
  if(B.z<1.5){k=mix(k,vec3(.026,.235,.105),clamp(.5-bx(a,B.xy+1.2)/m1,0.,1.));k=mix(k,vec3(.392,.045,.047),clamp(.5-min(ky,ci)/m1,0.,1.));}
  else k=mix(k,vec3(.070,.155,.38),clamp(.5-bx(a,B.xy+.7)/m1,0.,1.)*.7);
 }else if(B.z<4.5){e=min(e,min(max(abs(a.y-.75*h),a.x-w),max(abs(a.x-.54*w),a.y-.75*h)));}
 else{
  float d=t.b*12.75-2.,old=step(5.5,B.z),sp=mix(2.2,1.22,old),i=clamp(floor(d/sp+.5),0.,mix(3.,7.,old)),pi=bx(a,vec2(w+1.5,h));th=.06;al=mix(.85,.42,old);
  e=min(e,min(abs(length(l)-9.15),min(abs(bx(abs(vec2(a.x-w+8.25,a.y)),vec2(8.25,h*.6))),abs(bx(abs(vec2(a.x-w+2.75,a.y)),vec2(2.75,h*.27))))));
  if(pi>0.){k=mix(k,mix(vec3(.350,.072,.053),vec3(.330,.068,.050),old),clamp(.5+pi/m1,0.,1.));k=mix(mix(vec3(.154,.326,.216),vec3(.046,.206,.122),old),k,clamp(.5+d/m1,0.,1.));al=.8;e=min(e,abs(d-i*sp));
   if(old>.5){vec2 v=vec2(a.x-w,l.y);e=min(e,min(min(abs(bx(abs(v-vec2(8.,-20.)),vec2(4.,6.))),abs(bx(abs(v-vec2(8.,-7.)),vec2(4.,3.)))),min(abs(bx(abs(v-vec2(15.5,-1.)),vec2(1.5,19.))),abs(bx(abs(v-vec2(8.,15.)),vec2(3.,9.))))));}}
 }
 float g=clamp(fwidth(e),s,max(m1,s));return mix(k,vec3(.74,.74,.72),al*clamp(.5+(th-e)/g,0.,1.)*min(1.,2.*th/g));
}`;
// ---- mown grass around the camera; everything happens in the vertex shader
export function grass(world, tex, W) {
  const n = 15000, S = 46, g = new T.InstancedBufferGeometry(), pos = [], idx = []; for (let k = 0; k < 4; k++) { const a = k * 1.7, c = Math.cos(a), s = Math.sin(a), o = (k - 1.5) * .05, e = pos.length / 3; pos.push(-.011 * c + o, 0, -.011 * s + o * .6, .011 * c + o, 0, .011 * s + o * .6, o + .05 * s * (k % 2 ? 1 : -1), 1, o * .6 + .05 * c); idx.push(e, e + 1, e + 2); }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const h = new Float32Array(n * 3); for (let i = 0; i < h.length; i++) h[i] = Math.random(); g.setAttribute('aH', new T.InstancedBufferAttribute(h, 3)); g.instanceCount = n;
  const m = new T.MeshStandardMaterial({ roughness: .9, side: T.DoubleSide, envMapIntensity: .55 }), r = a => new T.Vector4(a[0], a[2], a[1] - a[0], a[3] - a[2]); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { gA: { value: tex.campus }, pt: { value: tex.paint }, gB: { value: tex.plaza }, ed: { value: tex.edge }, sc: { value: world.scar }, ra: { value: r(W.g_campus) }, rb: { value: r(W.g_plaza) }, rp: { value: r(W.g_paint) }, uTime: world.time });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aH;varying vec3 vK;uniform sampler2D gA,gB,sc,pt,ed;uniform vec4 ra,rb,rp;uniform float uTime;vec2 q_(vec4 r,vec2 p){vec2 u=(p-r.xy)/r.zw;return vec2(u.x,1.-u.y);}').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>', `vec2 b=aH.xy*${S}.; b+=floor((cameraPosition.xz-b)/${S}.+.5)*${S}.; float d=distance(b,cameraPosition.xz); vec2 ue=q_(ra,b);const vec2 h_=vec2(.39/1600.,0.);
#define E_(o) (textureLod(ed,ue+o,0.).g*255.-128.)*.019685
 float eg=E_(vec2(0.));vec2 b0=b;if(eg<.8){vec2 gr_=vec2(E_(h_)-E_(-h_),-(E_(h_.yx)-E_(-h_.yx)));b+=gr_/max(length(gr_),.05)*(.8-eg);} vec3 a_=texture2D(gA,q_(ra,b)).rgb; vec2 ub=q_(rb,b); if(min(min(ub.x,ub.y),min(1.-ub.x,1.-ub.y))>.01) a_=texture2D(gB,ub).rgb; b=b0;
        float gr=(all(lessThan(abs(q_(rp,b)-.5),vec2(.5)))?1.-smoothstep(.2,.5,texture2D(pt,q_(rp,b)).r):1.)*smoothstep(.015,.045,a_.g-max(a_.r,a_.b))*smoothstep(.02,.14,eg)*smoothstep(.35,.1,texture2D(sc,b/${1600}.+.5).r), k=gr*smoothstep(${S / 2}.,${S / 2 - 9}.,d); float an=aH.z*6.283, hh=(.07+.10*fract(aH.z*17.3))*k; vec3 transformed=vec3(cos(an)*position.x-sin(an)*position.z,position.y*hh,sin(an)*position.x+cos(an)*position.z); transformed.xz*=1.3; transformed.x+=position.y*position.y*hh*.5*sin(uTime*1.9+b.x*.7+b.y*.5); transformed.xz+=b; transformed.y+=.01; if(k<.05)transformed.y=-9.; vK=a_*(.80+1.0*position.y)*(.85+.4*fract(aH.z*7.7))*1.05;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;').replace('#include <color_fragment>', 'diffuseColor.rgb=vK;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;');
  };
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.visible = false; return o;
}
