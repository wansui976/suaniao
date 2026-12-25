// main doors after the house has been damaged and the campus restored: sign, leaves and frame are back, the door still leads in; and climb out / in once more
const open=require('./open'),{PRE}=require('./evshot.js');
(async()=>{const {p,err,done}=await open({w:320,h:200,q:'low'});
console.log(await p.evaluate('(async()=>{'+PRE+`const I=G.inner,out=[];g.free();S.safe=1e9;const D=I.doors.filter(d=>d.m===1);const pick=[34,81,12,74].map(id=>D.find(d=>d.b.id===id)).filter(Boolean);
for(const d of pick){const b=d.b,c=b;const n0=d.hid;h.x=d.wx+d.wnx*30;h.z=d.wz+d.wnz*30;st(2);G.morph();st(70);for(let k=0;k<14;k++){G.ruin.hit(V(d.wx,2,d.wz),4,5,V(-d.wnx*12,2,-d.wnz*12));st(6)}st(60);out.push(b.id+' '+(b.name||'')+' hurt '+!!b.hurt+' down '+!!b.down+' cells hidden '+!!(d.hid||d.off||d.gone))}
g.free();st(20);for(const d of pick){I.leave();h.x=d.wx+d.wnx*9;h.z=d.wz+d.wnz*9;h.y=d.y||0;st(2);let k=0;for(;k<260&&!I.in;k++){G.key.KeyW=1;G.view.yaw=Math.PI+Math.atan2(d.wx-d.wnx*1.5-h.x,d.wz-d.wnz*1.5-h.z);g.step(1/30)}G.key.KeyW=0;out.push('after a new start '+d.b.id+' hurt '+!!d.b.hurt+' walks in '+(I.in&&I.b===d.b)+' '+(k/30).toFixed(1)+'s hidden '+!!(d.hid||d.off||d.gone))}return out.join('\\n')})()`));
for(const e of [...new Set(err)].filter(e=>!/KHR/.test(e)).slice(0,6))console.log(e.slice(0,600));await done()})().catch(e=>{console.log('FAIL',e.message.slice(0,600));process.exit(1)});
