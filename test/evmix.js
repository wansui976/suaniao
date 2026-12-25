// events against everything else: change into the bird in the middle of one, back again, story mode, start again; nothing may be left behind
const open=require('./open'),{PRE}=require('./evshot.js');
(async()=>{const {p,err,done}=await open({w:320,h:200,q:'low'});
const H=+process.argv[2]||0,ALL=[['snatch',0,-120],['parcels',0,-120],['fall',0,-120],['row',0,-60],['bike',0,-60],['fence',-60,640,'night'],['van',380,40],['cooker',340,480],['love',300,480,'night'],['court',-330,-230],['errand',-300,-100]].filter((_,i)=>i%2===H);
console.log(await p.evaluate('(async()=>{'+PRE+`const L_=${JSON.stringify(ALL)};const out=[],kids=()=>G.scene.children.length,add=(...a)=>out.push(a.join(' '));g.free();S.safe=1e9;at(0,-120);st(10);const k0=kids();
for(const [n,x,z,t] of L_){at(x,z);st(4);const a=kids(),f=G.crowd.A.filter(q=>q.force).length;let ok=false;for(let i=0;i<8&&!ok;i++){ok=G.ev.force(n);if(!ok)st(15)}st(40);const m=kids();G.morph();st(100);const cur=!!E.cur,mode=S.mode;add(n,ok?'ok':'NO','things +'+(m-a),'bird:',mode,'event',cur,'left +'+(kids()-a),'forced',G.crowd.A.filter(q=>q.ev).length);G.morph();st(140);add('   back:',S.mode,'on',E.on,'next',Math.round(E.next),'signs',E.signs.length,'walls',E.walls.length);G.ruin.B.length;if(S.mode!=='human'){st(120);add('   later',S.mode)}}
if(${H}){// own accord: events come by themselves in free mode
at(0,-120);let got=null;E.next=1;st(900,()=>{if(E.cur)got=E.cur.def.k;return !!got});add('by itself:',got);
// story: none
g.story.play(0);st(60);add('story: on',E.on,'cur',!!E.cur);E.next=0;st(200);add('story later: on',E.on,'cur',!!E.cur,'walls',E.walls.length,'signs',E.signs.length);
g.free();st(10);add('free again: on',E.on,'cur',!!E.cur,'scene',k0,kids())}return out.join('\\n')})()`));
for(const e of [...new Set(err)].filter(e=>!/KHR/.test(e)).slice(0,6))console.log(e.slice(0,600));await done()})().catch(e=>{console.log('FAIL',e.message.slice(0,600));process.exit(1)});
