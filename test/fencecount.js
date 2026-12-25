// how many places on the campus can host the fence event: asks from a grid of points, no pictures
const open=require('./open'),{PRE}=require('./evshot.js');
(async()=>{const {p,err,done}=await open({w:320,h:200,q:'low'});
console.log(await p.evaluate('(async()=>{'+PRE+`G.set.tod='night';g.free();S.safe=1e9;const o={};let n=0,ok=0,F=new Set();for(let x=-480;x<=480;x+=80)for(let z=-700;z<=760;z+=80){if(!G.world.inPoly(G.world.W.edge,x,z))continue;at(x,z);n++;if(G.ev.force('fence')){ok++;const e=E.cur;F.add(Math.round(e.fx/20)*20+','+Math.round(e.fz/20)*20);if(Math.abs(e.jm.y)>9||C.wall(e.gd.x,e.gd.z))o.bad=(o.bad||0)+1}}g.G.ev.reset();return JSON.stringify({asked:n,ok,places:F.size,walls:E.walls.length,...o,list:[...F].slice(0,40)})})()`));
for(const e of [...new Set(err)].filter(e=>!/KHR/.test(e)).slice(0,4))console.log(e.slice(0,400));await done()})().catch(e=>{console.log('FAIL',e.message.slice(0,400));process.exit(1)});
