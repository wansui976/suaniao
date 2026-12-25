// the same event again and again: the number of things in the scene must not grow
const open=require('./open'),{PRE}=require('./evshot.js');
(async()=>{const {p,err,done}=await open({w:320,h:200,q:'low'});
console.log(await p.evaluate('(async()=>{'+PRE+`const out=[],K=()=>G.scene.children.length;g.free();S.safe=1e9;at(0,-120);st(10);
for(const [n,x,z] of [['snatch',0,-120],['parcels',0,-120],['fence',-60,640],['van',380,40],['cooker',340,480],['love',300,480]]){at(x,z);st(20);const L=[K()];for(let i=0;i<4;i++){for(let j=0;j<6&&!G.ev.force(n);j++)st(10);st(30);G.ev.off();E.on=true;E.next=999;at(x+(i%2?0:.5),z);st(20);L.push(K())}
const far=h.x;at(-x-200,z>0?-200:300);st(40);L.push('away '+K());out.push(n+' '+L.join(' ')+' junk '+E.junk.length+' cars '+G.cars.L.length+' mem '+g.R?.info?.memory?.geometries)}
at(0,-120);st(5);const a=K();G.morph();st(100);const b=K();G.morph();st(140);out.push('morph alone '+a+' '+b+' '+K());G.morph();st(100);const c=K();G.morph();st(140);out.push('second '+c+' '+K());return out.join('\\n')})()`));
for(const e of [...new Set(err)].filter(e=>!/KHR/.test(e)).slice(0,6))console.log(e.slice(0,600));await done()})().catch(e=>{console.log('FAIL',e.message.slice(0,600));process.exit(1)});
