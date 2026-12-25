// every glowing ring, beam and halo in the game, one picture each: node halo.js tag name,name...   SITE=folder for another version
const open=require('./open');(async()=>{const [,,tag='a',names='']=process.argv,want=names.split(',').filter(Boolean),{p,err,done}=await open({w:960,h:540,q:process.env.Q||'mid'});
await p.evaluate(()=>{const G=game.G;self.G=G;self.S=G.S;self.key=G.key;self.h=game.hero;self.V=game.view;game.parts.post.samples=0;game.parts.world.sun.shadow.mapSize.setScalar(1536);game.parts.world.sun.shadow.map?.dispose();game.parts.world.sun.shadow.map=null;dispatchEvent(new Event('resize'));document.querySelectorAll('#toasts,#say').forEach(e=>e.style.visibility='hidden');self.run=(sec,dt=1/30)=>{for(let i=0;i<Math.max(1,Math.round(sec/dt));i++){game.blind=true;game.step(dt)}game.blind=false};self.cam=(p,l,fov=50)=>{const v=a=>new game.T.Vector3(...a);G.cine={p0:v(p),l0:v(l),t:1e9,fov,shake:0}};self.nocam=()=>{G.cine=null};self.at=(x,z,yaw,pt=.12,first=false)=>{h.x=x;h.z=z;h.y=0;h.yaw=yaw;V.yaw=yaw+Math.PI;V.pitch=pt;V.first=first};self.bird=(z=-150,x=0)=>{game.free();run(.3);h.x=x;h.z=z;G.morph();run(3.2);G.force.heat=-999;S.energy=1e6}});
const SC={
 egg:[()=>{game.free();run(.4);at(-3,-134,Math.PI+.55);run(.4)}],
 eggfar:[()=>{game.free();run(.4);at(8,-108,Math.PI+.4);run(.4)}],
 egg1st:[()=>{game.free();run(.4);at(-3.6,-135.2,Math.PI+.57,.25,true);run(.4)}],
 eggdusk:[()=>{game.free();run(.3);G.setTod('dusk');run(.3);at(-3,-134,Math.PI+.55);run(.4)}],
 eggnight:[()=>{game.free();run(.3);G.setTod('night');run(.3);at(-3,-134,Math.PI+.55);run(.4)}],
 lampnight:[()=>{game.free();run(.3);G.setTod('night');run(.3);at(0,-180,Math.PI);run(.4)}],
 lampdusk:[()=>{game.free();run(.3);G.setTod('dusk');run(.3);at(-60,-50.3,Math.PI/2);run(.4)}],
 markbig:[()=>{game.story.play(4,1);run(6);nocam();S.freeze=false;run(.5);V.yaw=0;V.pitch=.05;run(.3)}],
 mark:[()=>{game.free();run(.3);game.story.mark?.(0,-57.5);at(4,-72,-.27);run(.3)}],
 morph:[()=>{game.free();run(.3);h.x=0;h.z=-150;G.morph();run(.5)}],
 morph2:[()=>{game.free();run(.3);h.x=0;h.z=-150;G.morph();run(1.1)}],
 bird:[()=>{bird();run(1)}],
 stomp:[()=>{bird();game.moveset('stomp');run(1.1)}],
 stomp2:[()=>{bird();game.moveset('stomp');run(1.35)}],
 roar:[()=>{bird();game.moveset('roar');run(.9)}],
 breath:[()=>{bird();run(2.6);S.gas=100;game.setBreath(true);run(.9)}],
 cloves:[()=>{bird();game.moveset('cloves');run(1.7)}],
 slap:[()=>{bird();G.foes;game.moveset('slap');run(.3)}],
 leap:[()=>{bird(-250);G.boss.start(60,-150,0);run(.2);V.yaw=Math.PI;V.pitch=.5;G.boss.go('leap');run(1.3)}],
 spray:[()=>{bird(-250);G.boss.start(50,-170,0);G.boss.go('spray');run(1.8)}],
 slam:[()=>{bird(-250);G.boss.start(60,-150,0);G.boss.go('leap');run(2.45)}],
 swarm:[()=>{bird();G.foes.swarm(6,G.bird.pos,G.bird.H);run(4)}],
 edge:[()=>{bird();G.bird.pos.x=0;G.bird.pos.z=690;V.yaw=Math.PI;game.parts.world.fenceO.visible=true;run(.3)}],
 heli:[()=>{bird();G.setTod('night');G.force.heat=60;run(16)}],
 sun:[()=>{game.free();run(.3);h.x=0;h.z=-190;h.y=0;const L=game.parts.world.sunDir;cam([0,3,-190],[L.x*50,3+L.y*50,-190+L.z*50],60);run(.1)}],
 sundusk:[()=>{game.free();run(.3);G.setTod('dusk');run(.3);const L=game.parts.world.sunDir;cam([60,3,-190],[60+L.x*50,3+L.y*40,-190+L.z*50],60);run(.1)}],
 ring:[()=>{bird();game.parts.fx.ring(G.bird.pos,60,'#d8ff8a',1.2);run(.35)}],
 drivenight:[()=>{game.free();run(.3);G.setTod('night');run(.2);const v=G.cars.L.find(v=>v.type==='sedan'&&v.role==='park'&&!v.gone);G.drive.enter(v);v.x=-150;v.z=-222;v.yaw=Math.PI/2;key.KeyW=1;run(.6);key.KeyW=0;run(.1)}],
 dome:[()=>{game.story.play(5);run(8);nocam();S.freeze=false;run(.4)}],
 eventitem:[()=>{game.free();run(.3);at(0,-150,Math.PI);run(.2)}],
 shoot:[()=>{game.free();run(.3);at(0,-150,Math.PI);game.use;run(.3)}],
};
for(const n of want.length?want:Object.keys(SC)){const e=await p.evaluate(f=>{nocam();try{eval('('+f+')()')}catch(e){return e.message}},SC[n][0].toString());await p.evaluate(()=>{game.blind=false;game.step(1/120);game.step(1/120)});await p.waitForTimeout(80);await p.screenshot({path:`${__dirname}/../shots/i_h${tag}_${n}.png`,timeout:90000});console.log(n,e||'')}
for(const e of [...new Set(err)].filter(e=>!/KHR/.test(e)).slice(0,4))console.log(e.slice(0,600));await done()})().catch(e=>{console.log('FAIL',e.message.slice(0,500));process.exit(1)});
