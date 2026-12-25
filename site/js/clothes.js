// cloth patterns 8-15 for people.js: denim, knit, quilted down, tartan, breton stripes, lab coat, numbered jersey, hoodie.
// No imports, so people.js can import it without a loop.
/** pattern numbers, after people.js's 1-7 */
export const PAT = { denim: 8, knit: 9, down: 10, tartan: 11, stripe: 12, labcoat: 13, jersey: 14, hoodie: 15 };

/**
 * GLSL for the new patterns. Goes into people.js's PAT string just before `vec3 pattern(vec3 c){`, and the last `return c; }`
 * of that string becomes `return pattern2(c); }`. Uses only what people.js already has there: hh(), vPt, vReg, vOb, vAl, vG.
 * vOb is the body at rest (y up, +z the front), so patterns stay on the cloth whatever the pose.
 */
export const PAT_MORE = `
float gW=0.;                                    // how much of the cloth one pixel covers, in metres; set in main(). Whatever is finer than that is averaged, so that nothing shimmers
float sq2(float x){return x*x;}
float bar_(float x,float d){return floor(x)*d+min(fract(x),d);}
float bar(float x,float d,float s){float w=max(gW*s,.002);return (bar_(x+w*.5,d)-bar_(x-w*.5,d))/w;}      // stripes: on for the part d of every 1; s: how many to the metre
float wave(float x,float s){return sin(x*6.2832)*(1.-smoothstep(.15,.5,gW*s));}
float rect2(vec2 p, vec4 r){return step(r.x,p.x)*step(p.x,r.z)*step(r.y,p.y)*step(p.y,r.w);}
float lineS(float d, float w, float s){float k=max(w,gW*s*1.4);return (1.-smoothstep(k*.5,k,abs(d)))*w/k;}
float line2(float d, float w){return lineS(d,w,1.);}
float digit2(vec2 p, float d){
 float a=rect2(p,vec4(.1,1.8,.9,2.)), b=rect2(p,vec4(.75,1.,.95,1.95)), c=rect2(p,vec4(.75,.05,.95,1.)), g=rect2(p,vec4(.1,.92,.9,1.08)), e=rect2(p,vec4(.05,.05,.25,1.)), f=rect2(p,vec4(.05,1.,.25,1.95)), dd=rect2(p,vec4(.1,0.,.9,.2));
 if(d<.5)return max(max(max(a,b),max(c,e)),max(f,dd)); if(d<1.5)return max(b,c); if(d<2.5)return max(max(max(a,b),max(g,e)),dd); if(d<3.5)return max(max(max(a,b),max(g,c)),dd);
 if(d<4.5)return max(max(f,g),max(b,c)); if(d<5.5)return max(max(max(a,f),max(g,c)),dd); if(d<6.5)return max(max(max(a,f),max(g,c)),max(e,dd)); if(d<7.5)return max(a,max(b,c)); if(d<8.5)return max(max(max(a,b),max(c,g)),max(max(e,f),dd)); return max(max(max(a,b),max(c,g)),max(f,dd)); }
vec3 pattern2(vec3 c){
 vec3 o=vOb; bool top=vReg>1.5&&vReg<2.5, low=vReg>2.5&&vReg<3.5; float arm=step(.05,vAl);
 if(vPt<8.5){                                   // denim: twill, worn knees and thighs, gold side seams, back pockets, waistband
  if(!low)return c; float tw=bar((o.y*1.3+o.x+o.z)*150.,.5,200.); vec3 d=c*(.90+.12*tw);
  float fr=step(0.,o.z); d*=1.+fr*(.30*exp(-sq2((o.y-.50)/.08))+.22*exp(-sq2((o.y-.76)/.10)));
  float seam=step(.09,abs(o.x))*line2(o.z,.008)*step(o.y,.98); d=mix(d,vec3(.80,.58,.26),seam*.75);
  float bp=step(o.z,-.04)*step(.795,o.y)*step(o.y,.93)*step(.035,abs(o.x))*step(abs(o.x),.15); float edge=bp*max(max(line2(o.y-.93,.006),line2(o.y-.80-abs(abs(o.x)-.0925)*.35,.006)),max(line2(abs(o.x)-.035,.006),line2(abs(o.x)-.15,.006)));
  d=mix(d,vec3(.80,.58,.26),edge*.7); d*=1.-.10*step(.955,o.y); d=mix(d,vec3(.80,.58,.26),line2(o.y-.955,.005)*.6); d*=1.-.18*step(o.y,.11); return d; }
 if(vPt<9.5){                                   // knit: ribs, two cables down the front, ribbed hem, cuffs and collar
  if(!top)return c; float rib=.90+.10*wave((o.x*1.2+o.z*.8)*47.7,60.); vec3 k=c*rib;
  float cx=abs(abs(o.x)-.07); if(arm<.5&&o.z>.04&&cx<.022){ float s=sin((o.y*50.)+sign(o.x)*cx*90.); k=c*(.80+.30*smoothstep(-.3,.6,s)); k*=1.-.25*line2(cx-.022,.004); }
  float band=max(step(o.y,1.0)*(1.-arm),max(step(.88,vAl),step(1.40,o.y)*(1.-arm))); k=mix(k,c*(.84+.20*bar((o.x+o.z)*90.+vAl*60.,.5,130.)),band); return k; }
 if(vPt<10.5){                                  // down jacket: puffed quilting on the body and the arms, a zip down the front
  if(!top)return c; float u=arm>.5?vAl*8.5:(o.y-.92)/.088; float f=fract(u), puff=sin(f*3.1416); vec3 k=c*(.70+.40*puff); k*=1.-.55*lineS(f-.0,.06,11.4)-.55*lineS(f-1.,.06,11.4);
  if(arm<.5&&o.z>.06)k=mix(k,vec3(.55,.56,.58),line2(o.x,.008)); k=mix(k,c*.6,step(.93,vAl)); return k; }
 if(vPt<11.5){                                  // tartan: crossing bands in the gear colour, fine white lines, pleats on a skirt
  if(!low)return c; vec2 q=vec2((o.x+o.z*.7)*14.,o.y*14.); float a=bar(q.x,.24,16.), b=bar(q.y,.24,14.); vec3 k=mix(c,vG,.55*a+.55*b-.25*a*b);
  k=mix(k,vec3(.92),.55*max(lineS(fract(q.x)-.62,.05,16.),lineS(fract(q.y)-.62,.05,14.))); k*=.86+.14*step(0.,sin(atan(o.z,o.x)*30.)); return k; }
 if(vPt<12.5){                                  // breton stripes in the gear colour, plain collar band and cuffs
  if(!top)return c; if(o.y>1.40&&arm<.5||vAl>.9)return c; return mix(c,vG,bar(o.y*12.5,.42,12.5)); }
 if(vPt<13.5){                                  // lab coat, down to the knee where the skirt is worn under it (people.js hands that part over as cloth of the top): lapels, button stand, buttons, a breast pocket with a pen in the gear colour
  if(low&&o.y>.80)return vec3(.953,.953,.937); if(!top)return c; vec3 k=c; if(arm<.5&&o.z>.05){ float lap=step(1.16,o.y)*step(o.y,1.43)*line2(abs(o.x)-(o.y-1.16)*.30,.007); float st=step(o.y,1.17)*line2(o.x-.012,.005); k=mix(k,c*.72,max(lap,st));
   for(int i=0;i<3;i++){ float y=1.10-float(i)*.10; k=mix(k,vec3(.82,.82,.80)*c,step(length(vec2(o.x-.03,o.y-y)),.008)); }
   float pk=step(.05,o.x)*step(o.x,.13)*step(1.20,o.y)*step(o.y,1.29); k=mix(k,c*.78,pk*max(line2(o.y-1.29,.006),max(line2(o.x-.05,.006),line2(o.x-.13,.006)))); k=mix(k,vG,step(abs(o.x-.075),.005)*step(1.25,o.y)*step(o.y,1.33)); }
  return k; }
 if(vPt<14.5){                                  // jersey: side panels and trim in the gear colour, "23" on the back; shorts with a side stripe
  if(low)return mix(c,vG,step(.09,abs(o.x))*line2(o.z,.03)); if(!top)return c; vec3 k=c; if(arm<.5){ k=mix(k,vG,step(.135,abs(o.x))); k=mix(k,vG,step(1.37,o.y)*line2(abs(o.x)-(1.46-o.y)*.6,.02)*step(0.,o.z));
   if(o.z<-.06){ vec2 p=vec2(-o.x,o.y-1.06)/.11; float n=digit2(p+vec2(1.1,0.),2.)+digit2(p-vec2(.1,0.),3.); k=mix(k,vG,step(.5,n)); } } else k=mix(k,vG,step(.92,vAl)); return k; }
 if(vPt<15.5){                                  // hoodie: kangaroo pocket, two cords in the gear colour, ribbed cuffs and hem
  if(!top)return c; vec3 k=c; if(arm<.5&&o.z>.05){ float pk=step(.97,o.y)*step(o.y,1.11)*step(abs(o.x),.12-(o.y-.97)*.25); k=mix(k,c*.9,pk); k=mix(k,c*.68,line2(o.y-1.11,.006)*step(abs(o.x),.085)+line2(abs(o.x)-(.12-(o.y-.97)*.25),.006)*step(.97,o.y)*step(o.y,1.11));
   k=mix(k,vG,step(abs(abs(o.x)-.035),.005)*step(1.22,o.y)*step(o.y,1.40)); }
  k=mix(k,c*(.82+.16*bar((o.x+o.z)*90.+vAl*70.,.5,130.)),max(step(.9,vAl),step(o.y,1.0)*(1.-arm))); return k; }
 return c; }`;

/** patch people.js's PAT string with the new patterns (what people.js should do once, where it builds the shader) */
export const patchPat = PAT_ => PAT_.replace('vec3 pattern(vec3 c){', PAT_MORE + '\nvec3 pattern(vec3 c){').replace(/return c; }\s*$/, 'return pattern2(c); }');

