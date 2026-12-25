// things that happen on the campus while you walk, GTA style: a bag snatched, an e-bike stolen, an old man down, a scrape and a row,
// the dorm auntie after a rice cooker, a fence jumper at night, the cash van, parcels on the road, a confession under the dorm, a foul on the court,
// a rider who needs a hand. Each one turns up near the player now and then, can be joined, stopped, used or ignored, and cleans up after itself.
// Sits on top of gta.js (money, crimes, stars, fists and guns), crowd.js (people) and cars.js (vehicles). Nobody bleeds, as everywhere in the game.
import * as T from '../three.module.min.js';
import { G, rnd, pick, clamp, wrap, store } from './core.js';
import { LOOK, POSE, PHONE, BAG, CAP, BOWL, HAIR, LONG, PONY, BUN, HANFU, student } from './people.js';
import { hero } from './play.js';
import { speak, line, goal, WHO } from './ui.js';
import { mark, unmark } from './story.js';
import { pin } from './pin.js';

const S = G.S, view = G.view, TAU = Math.PI * 2, O = {}, O2 = {};

/** the director's settings: seconds before the first one, seconds between two, how far away they start, how far the player may go */
export const RULE = { first: [25, 45], gap: [40, 85], near: 28, far: 70, lose: 240, stars: 1 };
/** what is going on. good: good deeds done, kept between visits */
export const E = { on: false, cur: null, next: 0, t: 0, cd: {}, good: store.get('good', 0), back: [], tmp: [], junk: [], signs: [], walls: [], stuff: null, log: [] };

// ---------------------------------------------------------------- small helpers
const gta = () => G.gta, W = () => G.gta.W;
const live = () => S.kind === 'free' && S.mode === 'human' && G.gta?.W?.on;
const calm = () => !S.paused && !S.freeze && !G.cine && !W().out;
const dist = (a, b = hero) => Math.hypot(a.x - b.x, a.z - b.z);
const look = (k, f) => LOOK[k] || LOOK[f] || student();
/** a copy: gta.js knows some looks by name (the tai chi master turns a punch back), a copy is just a person dressed like that */
const like = (k, f) => ({ ...look(k, f) });
const girl = () => { for (let i = 0; i < 24; i++) { const l = student(); if (l.mask & (LONG | PONY | BUN) && !(l.mask & HANFU)) return { ...l, mask: l.mask | BAG }; } return { ...student(), mask: student().mask | BAG }; };
const boy = (k) => { const l = LOOK[k]; if (l) return { ...l }; for (let i = 0; i < 24; i++) { const q = student(); if (q.s > .985) return q; } return student(); };
const once = (k, s) => { const L = E.lim ||= {}; if ((L[k] ?? -1e9) > S.t - s) return false; L[k] = S.t; return true; };
/** a line of speech, only when it can be heard and no story line holds the box. a: who says it (in the event), or nobody we see (a passer-by's face) */
function say(who, text, a, r = 48) { if (!text || line.cur?.hold || (a && dist(a) > r)) return; speak(who, text, a ? { look: a.look } : WHO[who] ? {} : { look: student() }); }
/** where (x,z) is from where the player looks, in words */
function where(x, z) {
  const dx = x - hero.x, dz = z - hero.z, f = -dx * Math.sin(view.yaw) - dz * Math.cos(view.yaw), r = dx * Math.cos(view.yaw) - dz * Math.sin(view.yaw), g = Math.atan2(r, f), d = Math.round(Math.hypot(dx, dz));
  const s = Math.abs(g) < .4 ? '正前方' : Math.abs(g) < 1.2 ? (g > 0 ? '右前方' : '左前方') : Math.abs(g) < 2.1 ? (g > 0 ? '右边' : '左边') : '身后';
  return `${s} ${d} 米`;
}
/** a free spot about d metres from the player, ahead if possible, on open ground */
function ground(d0 = RULE.near, d1 = RULE.far, ahead = .8) {
  const fy = Math.atan2(-Math.sin(view.yaw), -Math.cos(view.yaw));
  for (let i = 0; i < 40; i++) {
    const g = fy + rnd(-1, 1) * (i < 20 ? ahead : Math.PI), d = rnd(d0, d1), x = hero.x + Math.sin(g) * d, z = hero.z + Math.cos(g) * d;
    const q = G.crowd.foot.near(x, z, 2); if (!q) continue;
    G.crowd.foot.pt(q[0], q[1], O); const [X, Z] = gta().spot(O.x, O.z, .8), r = Math.hypot(X - hero.x, Z - hero.z);
    if (r > d0 * .8 && r < d1 * 1.25 && !G.world.inLake(X, Z)) return { x: X, z: Z, dx: O.dx, dz: O.dz };
  } return null;
}
/** doors of buildings whose name fits, between d0 and d1 metres away */
function doors(re, d0 = 30, d1 = 140) { const L = (G.inner.doors || []).filter(d => d.b?.name && re.test(d.b.name) && !d.b.down && !d.b.barred && (d.y || 0) < .5 && (q => q > d0 && q < d1)(Math.hypot(d.wx - hero.x, d.wz - hero.z))), M = L.filter(d => d.m === 1); return M.length ? M : L; }      // the main door before a side door
const doorOut = (d, k = 3) => ({ x: d.wx + d.wnx * ((d.d || 0) + k), z: d.wz + d.wnz * ((d.d || 0) + k), yaw: Math.atan2(d.wnx, d.wnz) });

// ---------------------------------------------------------------- people of an event
/** one person who belongs to the event e. bad: doing wrong, so hitting them is no crime */
function actor(e, o) {
  const a = G.crowd.agent({ st: 'ev', force: true, mode: 0, mw: 0, v: 0, ...o });
  a.ev = e; a.mine = 1; a.hp = o.hp ?? 3; a.hp_ = a.hp; a.kos_ = 0; e.A.push(a); return a;
}
/** borrow a passer-by for the event, given back as it was afterwards */
function borrow(e, a, o = {}) { a.was = { mode: a.mode, mw: a.mw, add: a.add }; Object.assign(a, { st: 'ev', force: true, g: null, dg: null, bk: null, tl: null, cr: 0, ev: e, hp: a.hp ?? 3, ...o }); a.hp_ = a.hp; a.kos_ = a.kos || 0; e.A.push(a); return a; }
/** passers-by walking within r metres of (x,z) */
function walkers(x, z, r, n) { const L = []; for (const a of G.crowd.A) if (!a.gone && !a.ev && !a.force && a.st === 'walk' && Math.hypot(a.x - x, a.z - z) < r) { L.push(a); if (L.length >= n) break; } return L; }
/** let go of someone: back to walking, or running if scared */
function free(a, run) {
  if (a.gone || a.ev === null) return; a.ev = null; a.bad = false;
  if (a.law || !['ev', 'run'].includes(a.st)) return;      // in a fight, flying, held up, turned guard: gta.js and crowd.js have them now
  a.force = false; a.lie = 0; a.q = null; a.cr = 0; a.y = 0; a.hx = a.hy = 0;
  if (a.was) { a.add = a.was.add; a.was = null; }
  a.st = 'run'; a.t = run ? rnd(4, 7) : .2; a.v = run ? rnd(4.5, 6) : 1.7; a.mode = run ? POSE.panic : 0; a.mw = run ? 1 : 0; a.fear = run ? 1 : 0;
}
/** what happened to someone since the last look: 'gone', 'law' (now after the player), 'down', 'fight', 'hands', 'hit', or '' */
function news(a) {
  if (a.gone) return 'gone'; if (a.law) return 'law';
  const h = (a.hp ?? a.hp_) !== a.hp_ || (a.kos || 0) !== a.kos_; a.hp_ = a.hp ?? a.hp_; a.kos_ = a.kos || 0; if (h) a.byMe = 1;   // hp and knock-outs only change through gta.hurt: the player did it
  if (a.st === 'fly' || a.st === 'down') return 'down';
  if (a.st === 'fight') return 'fight'; if (a.st === 'hands') return 'hands';
  if (a.st === 'run' && a.ev) { a.st = 'ev'; a.mode = a.mw = 0; a.v = 0; return 'up'; }   // just back on their feet after a knock
  if (a.st === 'dodge') return 'dodge';                                                      // stepping out of a car's way: crowd.js has them for a moment
  if (a.ev && ['back', 'walk', 'stand', 'group', 'shock'].includes(a.st)) { a.st = 'ev'; a.dg = a.bk = a.tl = null; a.cr = 0; a.mode = a.mw = 0; return 'up'; }
  return h ? 'hit' : '';
}
/** walk or run towards (tx,tz) at v m/s, round what is in the way. Returns the distance still to go */
function go(a, tx, tz, v, dt, stop = .3) {
  let dx = tx - a.x, dz = tz - a.z; const l = Math.hypot(dx, dz) || 1; if (l < stop) { idle(a, dt); return l; }
  dx /= l; dz /= l; v = Math.min(v, (l - stop * .5) / dt); const here = G.crowd.blocked(a.x, a.z);   // standing in a blocked cell (by a door): walls alone decide
  for (const r of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9]) {
    const c = Math.cos(r), s = Math.sin(r), x = dx * c - dz * s, z = dx * s + dz * c, X = a.x + x * v * dt, Z = a.z + z * v * dt;
    if (!here && G.crowd.blocked(X, Z) || G.inner.wall(X, Z, .25) || G.world.low.hit(X, Z, .3) || G.world.inLake(X, Z)) continue;
    a.x = X; a.z = Z; a.yaw += wrap(Math.atan2(x, z) - a.yaw) * Math.min(1, dt * 9); break;
  }
  a.amp += ((v > 2.6 ? 1.5 : .62) - a.amp) * Math.min(1, dt * 6); a.ph += v * dt * (v > 2.6 ? 2.05 : 2.7); a.y = 0;
  return l;
}
/** run for the nearest way out, away from the player (or from someone else) */
function bolt(a, v, dt, away = 1.2, from = hero) {
  G.crowd.way(a.x, a.z, O2); const dx = a.x - from.x, dz = a.z - from.z, d = Math.hypot(dx, dz) || 1, k = away * clamp(1.6 - d / 30, .2, 1.6);
  let x = O2.x + dx / d * k, z = O2.z + dz / d * k; const l = Math.hypot(x, z) || 1;
  go(a, a.x + x / l * 6, a.z + z / l * 6, v, dt, 0);
  return O2.d;
}
function idle(a, dt, fx, fz) { a.amp *= 1 - Math.min(1, dt * 6); if (fx !== undefined) a.yaw += wrap(Math.atan2(fx - a.x, fz - a.z) - a.yaw) * Math.min(1, dt * 6); }
const pose = (a, m, w = 1) => { a.mode = m; a.mw = w; };
/** did the player do this to them (and not a passing car) */
const struck = (a, n) => n === 'hit' || n === 'fight' || n === 'hands' || n === 'down' && a.byMe;
/** into a fist fight with the player, as gta.js does it */
function brawl(a) { a.ev = null; a.bad = false; a.force = false; Object.assign(a, { g: null, dg: null, bk: null, tl: null, cr: 0, st: 'fight', ft: rnd(11, 17), cd: rnd(.4, .9), mode: POSE.fight, mw: 0 }); a.add &= ~PHONE; }
/** one person hitting another (both in the event): a jab every so often, the other one flinches, now and then goes down */
function spar(a, b, dt, k = 1) {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1;
  if (d > 1.1) go(a, b.x, b.z, 3.4, dt, 1); else idle(a, dt, b.x, b.z);
  a.sp_ = (a.sp_ ?? rnd(.2, .9)) - dt;
  if (a.jt > 0) { a.jt -= dt; const u = 1 - a.jt / .34; a.mode = a.js > 0 ? POSE.jabR : POSE.jabL; a.mw = u < .4 ? u / .4 : (1 - u) / .6; if (u > .4 && !a.jh) { a.jh = 1; if (d < 1.4) hit(b, dx / d, dz / d, k); } }
  else { pose(a, POSE.fight, Math.min(1, a.mw + dt * 5)); if (a.sp_ < 0 && d < 1.3) { a.sp_ = rnd(.7, 1.5); a.jt = .34; a.jh = 0; a.js = Math.random() < .5 ? 1 : -1; } }
}
function hit(b, nx, nz, k) {
  G.snd.go(t => { G.snd.noise(t, .06, 1900, 300, .22, .8); G.snd.tone(t, .1, 160, 60, .25); });
  if (Math.random() < .08 * k && b.st === 'ev') { G.crowd.fling(b, nx * 2.8, 2.2, nz * 2.8, 3.5, nz, -nx); return; }
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw); b.tl = [s * nx + c * nz, -(c * nx - s * nz), .28]; b.tlt = .3;
}
/** lie on the ground (k 1) or stand (k 0); crowd.js turns lie into the body's tilt */
function lie(a, k, face = 0) { a.lie = k; a.face = face; a.y = .02 * k; a.cr = .5 * Math.sin(Math.PI * k) * (k < 1 ? 1 : 0); }

// ---------------------------------------------------------------- things on the ground and in hands
function build() {
  if (E.stuff) return E.stuff;
  const M = (c, r = .7, m = 0, e) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...(e ? { emissive: e, emissiveIntensity: 1 } : {}) });
  const grp = (...L) => { const g = new T.Group(); for (const [geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of L) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); } return g; };
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 12; i++) { const v = Math.round(255 * (1 - i / 12) ** 2.6); g.addColorStop(i / 12, `rgb(${v},${v},${v})`); } x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();      // light that fades out to its rim
  const flame = new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.5, .5), fog: false });
  E.stuff = {
    // the small rucksack that was on her back, in its own colour
    pack: (c = [122, 63, 110]) => { const m = M(new T.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, T.SRGBColorSpace), .75), dk = M('#2a2a2e', .8); const g = grp([new T.BoxGeometry(.28, .30, .13), m], [new T.CylinderGeometry(.14, .14, .13, 16, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), m, 0, .15, 0], [new T.BoxGeometry(.22, .15, .05), m, 0, -.05, .085], [new T.BoxGeometry(.20, .012, .052), dk, 0, .01, .087], [new T.TorusGeometry(.035, .008, 6, 12, Math.PI), dk, 0, .29, 0], [new T.TorusGeometry(.13, .016, 6, 14, Math.PI), dk, -.08, .02, -.06, 0, Math.PI / 2, Math.PI / 2], [new T.TorusGeometry(.13, .016, 6, 14, Math.PI), dk, .08, .02, -.06, 0, Math.PI / 2, Math.PI / 2]); return g; },
    // a handbag, a parcel, a cash case, a rice cooker, flowers
    bag: () => grp([new T.BoxGeometry(.32, .22, .12), M('#c2566b', .55)], [new T.TorusGeometry(.09, .012, 6, 16, Math.PI), M('#7a2b3a', .5), 0, .11, 0], [new T.BoxGeometry(.06, .03, .125), M('#d9c38a', .3, .8), 0, .06, 0]),
    parcel: () => grp([new T.BoxGeometry(.40, .26, .30), M('#c8a46e', .9)], [new T.BoxGeometry(.405, .265, .06), M('#d8d2c2', .6)], [new T.PlaneGeometry(.12, .08), M('#ffffff', .8), .08, .131, 0, -Math.PI / 2]),
    case: () => grp([new T.BoxGeometry(.50, .34, .16), M('#8d969e', .35, .7)], [new T.BoxGeometry(.51, .02, .165), M('#3a3f45', .5, .4), 0, .05, 0], [new T.TorusGeometry(.06, .012, 6, 14, Math.PI), M('#2b2f35', .5), 0, .17, 0]),
    pot: () => grp([new T.CylinderGeometry(.13, .12, .17, 18), M('#f1efe9', .4)], [new T.CylinderGeometry(.135, .135, .03, 18), M('#d33f3a', .4), 0, .1, 0], [new T.BoxGeometry(.04, .02, .12), M('#3a3a3a', .5), .15, .05, 0]),
    flowers: () => { const g = grp([new T.ConeGeometry(.09, .3, 10), M('#f0e3ec', .8), 0, -.08, 0, Math.PI]); for (let i = 0; i < 9; i++) { const q = i / 9 * TAU, r = i ? .05 : 0; const m = new T.Mesh(new T.SphereGeometry(.038, 8, 6), M(i % 3 ? '#c81e3a' : '#e8506a', .6)); m.position.set(Math.cos(q) * r, .1 + (i ? 0 : .02), Math.sin(q) * r); g.add(m); } return g; },
    // a heart of candles on the ground, 44 of them, the same step apart all the way round
    heart: () => {
      const g = new T.Group(), n = 44, wax = new T.InstancedMesh(new T.CylinderGeometry(.036, .036, .12, 8).translate(0, .06, 0), M('#f3ead6', .6), n), fl = new T.InstancedMesh(new T.SphereGeometry(.026, 6, 5).scale(1, 1.9, 1), flame, n), m = new T.Matrix4();
      const at = t => [16 * Math.sin(t) ** 3 * .098, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * .098], C = [0]; for (let i = 1, p = at(0); i <= 720; i++) { const q = at(i / 720 * TAU); C.push(C[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); p = q; }
      for (let i = 0, k = 0; i < n; i++) { while (C[k + 1] < C[720] * i / n) k++; const [x, z] = at(k / 720 * TAU); wax.setMatrixAt(i, m.makeTranslation(x, 0, z)); fl.setMatrixAt(i, m.makeTranslation(x, .155, z)); }
      const pool = new T.Mesh(new T.CircleGeometry(4.6, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(.62, .30, .085), map: soft, transparent: true, opacity: .34, depthWrite: false, blending: T.AdditiveBlending, fog: false })); pool.position.y = .02;
      g.add(wax, fl, pool); g.userData.fl = fl; g.userData.pool = pool; return g;
    },
  };
  return E.stuff;
}
/** something lying on the ground that the player picks up by walking over it */
function drop(e, k, x, z, o = {}) {
  const s = build(), g = new T.Group(), w = s[k](o.col); w.position.y = .2; g.add(w); const d = pin('#f2b62c', { r: .46, h: 1.5, near: 5 }); d.position.y = .05; g.add(d);
  g.position.set(x, G.inner.floor(x, z), z); g.rotation.y = rnd(0, TAU); G.scene.add(g);
  const q = { k, x, z, o: g, w, ...o }; e.items.push(q); return q;
}
/** something carried by someone, kept at the hands every frame */
function hold(e, a, k, w = 'front', col) { const o = build()[k](col); G.scene.add(o); const q = { o, a, k, w }; e.held.push(q); place(q); return q; }
/** where the hands are in the two ways of carrying (people.js, POSE.hold and POSE.case): forward, up, to the left, turn; up is for the middle of the thing */
const HAND = { front: [.36, { pot: 1.10, flowers: 1.16, parcel: 1.16 }, 0, 0], side: [.01, { case: .645 }, -.285, Math.PI / 2] };
function place(q) { const a = q.a, c = Math.cos(a.yaw), n = Math.sin(a.yaw), k = a.look.s || 1, [f_, u, s_, r] = HAND[q.w], f = f_ * k, s = s_ * k, cr = a.cr || 0, y = u[q.k] - .425 * (1 - Math.cos(1.15 * cr)) - .41 * (1 - Math.cos(.8 * cr)) + (Math.abs(Math.cos(a.ph || 0)) * .03 - .02) * Math.min(1, a.amp || 0); q.o.position.set(a.x + n * f + c * s, (a.y || 0) + (a.gh || 0) + y * k, a.z + c * f - n * s); q.o.rotation.y = a.yaw + r; q.o.visible = !a.gone && a.st !== 'fly' && a.st !== 'down'; }
/** a stretch of campus fence: plastered base, brick posts, black iron bars with points. The player is kept inside the campus edge, so nobody ever walks through it */
function railing(x, z, yaw, n = 6) {
  if (!E.rl) { const M = (c, r, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), L = 2.8; E.rl = { L, base: [new T.BoxGeometry(L, .5, .26).translate(0, .25, 0), M('#b9b2a4', .9)], cap: [new T.BoxGeometry(L, .06, .34).translate(0, .53, 0), M('#d8d3c6', .85)], post: [new T.BoxGeometry(.42, 2.25, .42).translate(0, 1.125, 0), M('#7b5a4c', .95)], hat: [new T.BoxGeometry(.54, .1, .54).translate(0, 2.3, 0), M('#d8d3c6', .85)], rail: [new T.BoxGeometry(L, .045, .035), M('#1d2022', .5, .4)], bar: [new T.CylinderGeometry(.011, .011, 1.5, 6).translate(0, 1.3, 0), M('#1d2022', .5, .4)], tip: [new T.ConeGeometry(.024, .11, 6).translate(0, 2.1, 0), M('#1d2022', .5, .4)] }; }
  const R = E.rl, g = new T.Group(), m = new T.Matrix4(), I = (k, P) => { const o = new T.InstancedMesh(R[k][0], R[k][1], P.length); P.forEach((p, i) => o.setMatrixAt(i, m.makeTranslation(...p))); o.castShadow = o.receiveShadow = true; g.add(o); }, C = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * R.L), B = C.flatMap(c => Array.from({ length: 19 }, (_, i) => [c - R.L / 2 + .26 + i * .127, 0, 0]));
  I('base', C.map(c => [c, 0, 0])); I('cap', C.map(c => [c, 0, 0])); I('rail', C.flatMap(c => [[c, .72, 0], [c, 1.9, 0]])); I('post', [...C, C[n - 1] + R.L].map(c => [c - R.L / 2, 0, 0])); I('hat', [...C, C[n - 1] + R.L].map(c => [c - R.L / 2, 0, 0])); I('bar', B); I('tip', B);
  g.position.set(x, 0, z); g.rotation.y = yaw; G.scene.add(g); E.walls.push(g); return g;
}
const unwall = i => { const g = E.walls[i]; G.scene.remove(g); for (const o of g.children) o.dispose(); E.walls.splice(i, 1); };
/** what makes a van a cash van: a white board on both sides, a yellow line, an amber light on the roof */
function badge(c) {
  if (!E.bd) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#eef0ea'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#12402a'; x.fillRect(0, 0, 512, 10); x.fillRect(0, 118, 512, 10); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 78px Suan,sans-serif'; x.fillText('武装押运', 256, 68); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    E.bd = [new T.PlaneGeometry(1.36, .34), new T.MeshStandardMaterial({ map: t, roughness: .5 }), new T.PlaneGeometry(3.7, .05), new T.MeshStandardMaterial({ color: '#e0a81c', roughness: .5 }), new T.BoxGeometry(.16, .11, .70), new T.MeshStandardMaterial({ color: '#e08a1c', roughness: .3, emissive: '#c06808', emissiveIntensity: .8 })]; }
  const g = new T.Group(), [a, am, b, bm, l, lm] = E.bd; for (const s of [1, -1]) { const p = new T.Mesh(a, am), q = new T.Mesh(b, bm); p.position.set(-.25, .70, s * .828); q.position.set(0, .95, s * .822); if (s < 0) p.rotation.y = q.rotation.y = Math.PI; g.add(p, q); } const r = new T.Mesh(l, lm); r.position.set(.35, 1.88, 0); g.add(r); g.position.set(c.x, 0, c.z); g.rotation.y = c.yaw; G.scene.add(g); E.signs.push({ c, g });
}
function lose(e, q) { G.scene.remove(q.o); const L = e.held.includes(q) ? e.held : e.items; L.splice(L.indexOf(q), 1); }
const tag = (e, a) => { if (e.m) unmark(e.m); e.m = a ? mark(a.x, a.z, { clove: true }) : null; e.mt = a; };

// ---------------------------------------------------------------- the events
// Each: k key, n name, w weight, cd seconds before it may come again, ok(c) may it happen now (c: {night, day, dusk}), make(e) sets it up (false: not here),
// tick(e, dt) runs it (true: over), offer(e) what E does now ({s, k} or null), use(e, k) does it, end(e) last words.
export const EV = [
  // ------------------------------------------------ a bag snatched off a girl's shoulder: chase, knock him down, give the bag back (or keep it)
  { k: 'snatch', n: '抢包', w: 1.3, cd: 260, ok: c => !c.night || Math.random() < .4,
    make(e) {
      const p = ground(26, 55); if (!p) return false;
      const v = e.v = actor(e, { look: girl(), x: p.x, z: p.z, yaw: Math.atan2(p.dx, p.dz), sp: 1.3 });
      const back = -6; e.th = actor(e, { look: { ...boy('hoodie'), mask: (LOOK.hoodie ? LOOK.hoodie.mask : CAP) | CAP }, x: p.x + p.dx * back, z: p.z + p.dz * back, yaw: Math.atan2(p.dx, p.dz), hp: 3 });
      e.th.bad = true; e.ph = 'creep'; e.cash = Math.round(rnd(30, 95)); return true;
    },
    tick(e, dt) {
      const v = e.v, th = e.th, nv = news(v), nt = news(th);
      if (nv === 'gone' || nv === 'law' || struck(v, nv)) return end(e, 'scared', '失主被你吓跑了');
      if (e.ph === 'thanks') { v.amp *= .9; idle(v, dt, hero.x, hero.z); return (e.tt += dt) > 3.2 ? end(e, 'won') : undefined; }
      if (e.ph === 'creep') { v.s_ = (v.s_ || 0) + dt; go(v, v.x + Math.sin(v.yaw) * 2, v.z + Math.cos(v.yaw) * 2, 1.25, dt, 0); if (go(th, v.x, v.z, e.t > 2.5 ? 6.2 : 1.6, dt, .6) < .8) {
          e.ph = 'run'; v.look = { ...v.look, mask: v.look.mask & ~BAG }; th.look = { ...th.look, mask: th.look.mask | BAG }; th.look.c = [...th.look.c]; th.look.c[4] = v.look.c[4]; th.bag = 1;
          pose(v, POSE.wave, 1); G.snd.scream(dist(v)); say('失主', '抓小偷啊！我的包！', v, 80);
          G.toast('有人抢包', where(th.x, th.z)); e.loud = 1;
          for (const a of walkers(v.x, v.z, 18, 2)) { borrow(e, a, { mode: POSE.wave, mw: 1 }); a.brave = rnd(5, 9); }
        } return;
      }
      // the girl: points and calls, then waits for her bag
      if (!e.done) { v.amp *= .9; idle(v, dt, e.held_ ? hero.x : th.x, e.held_ ? hero.z : th.z); if (e.t % 6 < dt && !e.held_ && dist(v) < 30) say('失主', pick(['包里有我的饭卡和生活费！', '他往那边跑了！', '谁帮我拦一下！']), v); }
      // a brave passer-by or two run after him for a bit, then give up, out of breath
      for (const a of e.A) if (a.brave !== undefined && a.st === 'ev') { a.brave -= dt; if (a.brave > 0 && th.bag) go(a, th.x, th.z, 5.2, dt, 1.5); else if (!a.puff) { a.puff = 1; pose(a, POSE.hips, 1); if (Math.random() < .5) say('同学', pick(['跑不动了……', '呼……他太快了！']), a, 25); } else idle(a, dt); }
      // the thief: runs while he has the bag, drops it when hit hard or held up
      if (th.bag) {
        if (nt === 'down' || nt === 'hands' || nt === 'hit' && (th.hp ?? 3) <= 1) { th.bag = 0; th.look = { ...th.look, mask: th.look.mask & ~BAG }; e.item = drop(e, 'pack', th.x, th.z, { col: v.look.c[4] }); say('小偷', pick(['包给你！别打了！', '我错了大哥！']), th, 30); G.toast('包掉了', '捡起来还给失主'); }
        else if (nt === 'gone' || nt === 'law') return end(e, 'lost', '小偷跑掉了');
        else if (nt === 'fight') { th.bag = 0; th.look = { ...th.look, mask: th.look.mask & ~BAG }; e.item = drop(e, 'pack', th.x, th.z, { col: v.look.c[4] }); }
        else if (th.st === 'ev') { const d = bolt(th, dist(th) < 6 ? 7.4 : 6.6, dt); pose(th, 0, 0); if (d < 3 || dist(th) > 120) return end(e, 'lost', '小偷跑掉了，包没追回来'); }
      } else if (th.st === 'ev') { bolt(th, 7, dt); th.bad = true; if (dist(th) > 90) th.gone = true; }
      // the bag: on the ground, then in the player's hands, then back with its owner
      if (e.item && dist(e.item) < (S.ride ? 2.4 : 1.4) && !W().out) { lose(e, e.item); e.item = null; e.held_ = S.t; tag(e, v); G.snd.ding(2); G.toast('包拿到了', '还给失主，或者……'); }
      if (e.held_) { e.m.x = v.x; e.m.z = v.z; e.m.tick?.(); if (!W().job) goal('把包还给失主', `${Math.round(dist(v))} 米`);
        if (dist(v) > 160 || S.t - e.held_ > 90) { gta().pay(e.cash, '包里的生活费，归你了'); gta().crime(8, v); say('小算', '……这包，就当捡的吧。'); return end(e, 'kept'); } }
      if (e.t > 120 && !e.held_) return end(e, 'lost', '包没追回来');
    },
    offer: e => e.held_ && dist(e.v) < 2.8 ? { s: '把包还给她', k: 'give' } : null,
    use(e) { const v = e.v; pose(v, POSE.cheer, 1); gta().pay(Math.round(rnd(40, 70)), '失主的谢礼'); good('见义勇为');
      say('失主', pick(['谢谢你！你是哪个学院的？我要给表白墙投稿！', '饭卡还在！太感谢了！请你喝奶茶！', '好人一生平安！']), v);
      if (Math.random() < .35) { W().hp = Math.min(100, W().hp + 25); G.toast('一杯奶茶', '体力 +25'); }
      v.look = { ...v.look, mask: v.look.mask | BAG }; e.held_ = 0; e.ph = 'thanks'; e.tt = 0; if (e.m) { unmark(e.m); e.m = null; } if (!W().job) goal(''); },      // she puts it back on and thanks you before she goes
  },

  // ------------------------------------------------ somebody prising the lock off a parked e-bike: stop him before he rides off, or chase him down
  { k: 'bike', n: '偷电动车', w: 1.1, cd: 300, ok: () => true,
    make(e) {
      const L = G.cars.L.filter(v => ['ebike', 'ebikeD', 'scooter', 'bike'].includes(v.type) && v.role === 'park' && !v.gone && !v.dead && !v.v_ && !v.air && (q => q > 24 && q < 75)(dist(v)));
      if (!L.length) return false; const c = e.c = L.sort((a, b) => (b.type === 'ebike') - (a.type === 'ebike') || dist(a) - dist(b))[0], s = Math.sin(c.yaw), k = Math.cos(c.yaw);
      e.th = actor(e, { look: { ...boy('hoodie'), mask: (LOOK.hoodie?.mask ?? 1) | CAP }, x: c.x + s * .75, z: c.z + k * .75, yaw: Math.atan2(-s, -k), hp: 4, mode: POSE.carry, mw: .7 }); e.th.bad = true; e.th.cr = .42;
      e.ph = 'lock'; e.lock = rnd(13, 18); return true;
    },
    tick(e, dt) {
      const th = e.th, c = e.c, n = news(th);
      if (e.ph === 'lock') { idle(th, dt); th.cr = .42;
        if (e.t % .55 < dt && dist(th) < 70) { G.fx.spark(new T.Vector3(c.x, .45, c.z), 3, '#ffe2a0', 3, .08, .25); if (dist(th) < 22) G.snd.crack(.15); }
        if (!e.seen && dist(th) < 26) { e.seen = 1; G.toast('有人蹲在电动车旁边', '看着不像车主'); }
        if (n || dist(th) < 6.5 && hero.v > .5 || (e.lock -= dt) < 0) {
          if (n === 'down' || n === 'hit' && (th.hp ?? 4) <= 2) { e.ph = 'caught'; return; }
          if (n === 'gone' || n === 'law' || n === 'fight') return end(e, 'lost');
          th.cr = 0; say('小偷', dist(th) < 10 ? '看么事看！' : '', th); return ride(e);
        } return;
      }
      if (e.ph === 'ride') {
        const v = e.v; if (e.t % 5 < dt && !e.said) { e.said = 1; say('车主', '我的电驴！刚充满电的！谁帮我拦住他！', null); }
        if (th.gone || v.car.gone) return end(e, 'lost', '偷车贼骑远了');
        if (!v.man || th.car !== v || v.gone) { e.ph = 'foot'; e.k0 = th.kos || 0; unride(e); if (n !== 'down') pose(th, 0, 0); G.toast('小偷摔下车了', '追上去'); return; }
        else if (dist(th) > 150) return end(e, 'lost', '偷车贼骑远了');
        if (!W().job) goal('追上偷车贼', `${Math.round(dist(th))} 米`); return;
      }
      if (e.ph === 'foot') { // off the bike: runs, one more knock and he gives up
        if (n === 'down' && (th.kos || 0) > (e.k0 || 0) || n === 'hands' || n === 'hit' && (th.hp ?? 4) <= 1) { e.ph = 'caught'; return; }   // the fall off the bike itself does not count
        if (n === 'gone' || n === 'law') return end(e, 'lost'); if (n === 'fight') { e.ph = 'caught'; return; }
        if (th.st === 'ev') { if (bolt(th, 6.4, dt) < 3 || dist(th) > 110) return end(e, 'lost', '偷车贼跑掉了'); }
        if (!W().job) goal('追上偷车贼', `${Math.round(dist(th))} 米`); return;
      }
      if (e.ph === 'caught') { // sits down with his hands up; a guard comes for him
        if (!e.got) { e.got = 1; e.v && unride(e); goal(''); say('小偷', pick(['别打了别打了！车还你！', '我就是借来骑一下……']), th, 40); gta().pay(Math.round(rnd(60, 95)), '车主微信转账：谢谢兄弟'); good('追回电动车');
          const p = gta().spot(th.x + rnd(-30, 30), th.z + rnd(-30, 30)); e.gd = actor(e, { look: look('guard', 'police'), x: p[0], z: p[1], hp: 6 }); }
        if (th.st === 'ev') { pose(th, POSE.up, 1); th.cr = .45; idle(th, dt, hero.x, hero.z); }
        const g = e.gd; e.tc = (e.tc || 0) + dt; if (g.st !== 'ev' || th.st !== 'ev' && e.tc > 8) return end(e, 'won');
        if (!e.led) { if (go(g, th.x, th.z, 3.2, dt, 1.2) < 1.3) { e.led = 1; say('保安', '又是你！走，跟我去保卫处。', g, 40); } }
        else { th.cr = 0; pose(th, 0, 0); pose(g, 0, 0); g.away ||= gta().spot(g.x + rnd(-60, 60), g.z + rnd(-60, 60)); go(g, ...g.away, 1.5, dt); go(th, g.x - Math.sin(g.yaw) * 1.1, g.z - Math.cos(g.yaw) * 1.1, 1.6, dt); if (e.t2 = (e.t2 || 0) + dt, e.t2 > 14 || dist(g) > 70) return end(e, 'won'); }
      }
      if (e.t > 150) return end(e, 'lost');
    },
    offer: e => e.ph === 'lock' && dist(e.th) < 2.6 ? { s: '喝住他：这车是你的？', k: 'shout' } : null,
    use(e) { const th = e.th; if (Math.random() < .55) { say('小偷', '我、我就看看……', th, 20); th.cr = 0; e.ph = 'foot'; G.toast('他想跑', '拦住他'); } else { say('小偷', '关你么事！', th, 20); th.cr = 0; ride(e); } },
  },

  // ------------------------------------------------ an old man slips and falls. Everybody films, nobody helps. Do you?
  { k: 'fall', calm: 1, n: '老人摔倒', w: 1, cd: 360, ok: () => true,
    make(e) {
      const p = ground(22, 48); if (!p) return false;
      e.old = actor(e, { look: like('oldTeacher', 'taichi'), x: p.x, z: p.z, yaw: Math.atan2(p.dx, p.dz), hp: 2 });
      e.ph = 'walk'; e.slip = rnd(2, 4); e.twist = Math.random() < .15; return true;
    },
    tick(e, dt) {
      const o = e.old, n = news(o);
      if (n === 'gone') return end(e, 'gone');
      if (struck(o, n) && e.ph !== 'walk') { for (const a of e.A) if (a !== o && a.st === 'ev') { pose(a, POSE.fist, 1); } say('路人', '你还打老人家？！', e.A[1] || o); gta().crime(16, o); return end(e, 'bad'); }
      if (e.ph === 'walk') { go(o, o.x + Math.sin(o.yaw) * 2, o.z + Math.cos(o.yaw) * 2, .9, dt, 0); if ((e.slip -= dt) < 0) { e.ph = 'down'; pose(o, POSE.panic, .6); e.k = 0; G.snd.thump(dist(o), .4); say('老人', '哎哟——我的腰……', o, 40); G.toast('有位老人摔倒了', where(o.x, o.z));
          // onlookers gather in a loose ring, phones out
          const w = walkers(o.x, o.z, 30, 5).map(a => [Math.atan2(a.x - o.x, a.z - o.z), a]).sort((a, b) => a[0] - b[0]);      // everybody stops on the side he comes from, nobody steps over him
          for (let k = 0; k < 6; k++) w.forEach((p, i) => { const q = w[(i + 1) % w.length], d = q[0] - p[0] + (i === w.length - 1 ? TAU : 0); if (w.length > 1 && d < .8) { p[0] -= (.8 - d) / 2; q[0] += (.8 - d) / 2; } });
          for (const [g, a] of w) { borrow(e, a, { add: a.add | PHONE }); a.film = Math.random() < .6 ? POSE.aim : POSE.phone; a.ring = [o.x + Math.sin(g) * rnd(3, 4.2), o.z + Math.cos(g) * rnd(3, 4.2)]; } } return; }
      if (e.ph === 'down') { e.k = Math.min(1, e.k + dt * 3); lie(o, e.k, 0); o.hx = 0;
        for (const a of e.A) if (a.ring && a.st === 'ev') { if (go(a, a.ring[0], a.ring[1], 1.6, dt) < .4) { idle(a, dt, o.x, o.z); pose(a, a.film, .9); } }
        if (e.t % 7 < dt && dist(o) < 25) say('路人', pick(['要不要扶一下啊……', '万一是碰瓷呢？', '先拍个视频留证据。', '打 120 还是打保卫处？']), e.A[1 + (Math.random() * (e.A.length - 1) | 0)] || o, 25);
        if (e.t > 75) { say('保安', '让一让！大爷，我扶您起来。', null); return end(e, 'nobody'); } return; }
      if (e.ph === 'help') { // the player holding him; he rises slowly
        if (dist(o) > 2.6) { e.ph = 'down'; G.toast('没扶起来', '要站在旁边别走开'); goal(''); return; }
        e.k = Math.max(0, e.k - dt / 2.4); lie(o, e.k); if (!W().job) goal('扶老人起来', '别走开');
        if (e.k <= 0) { goal(''); o.lie = 0; o.q = null; o.cr = 0;
          if (e.twist) { e.ph = 'twist'; pose(o, POSE.fist, 1); say('老人', '就是你撞的我！赔钱！三千！', o); e.tt = 0; }
          else { e.ph = 'thanks'; pose(o, POSE.wave, 1); say('老人', pick(['伢，你是好伢。我孙子要是有你一半懂事就好了。', '谢谢你啊同学，老毛病，腰不得劲。']), o); gta().pay(20, '老人非要塞给你的'); W().hp = 100; G.toast('一碗热干面的钱', '体力回满'); good('扶起老人'); e.tt = 0; } }
        return; }
      if (e.ph === 'twist') { e.tt += dt; idle(o, dt, hero.x, hero.z);
        if (e.tt > 3.2 && !e.saved) { e.saved = 1; const f = e.A.find(a => a.ring && a.st === 'ev') || o; say('路人', '大爷，我都录下来了，是您自己摔的！', f); pose(f, POSE.aim, 1); }
        if (e.tt > 7) { say('老人', '……哎呀，我老糊涂了，认错人了。', o); good('扶起老人，还不怕碰瓷'); gta().pay(30, '路人发到表白墙，有人打赏'); return end(e, 'won'); } return; }
      if (e.ph === 'thanks') { e.tt += dt; idle(o, dt, hero.x, hero.z); if (e.tt > 5) return end(e, 'won'); }
    },
    offer: e => e.ph === 'down' && dist(e.old) < 2.4 ? { s: '扶老人起来', k: 'help' } : null,
    use(e) { e.ph = 'help'; pose(e.old, POSE.flinch, .6); for (const a of e.A) if (a.ring && a.st === 'ev') pose(a, POSE.aim, 1); },
  },

  // ------------------------------------------------ a car and an e-bike scrape each other; the two have words, a crowd forms, the road jams
  { k: 'row', calm: 1, n: '剐蹭吵架', w: 1, cd: 300, ok: () => true,
    make(e) {
      const L = G.crowd.V.filter(v => !v.gone && !v.fear && !v.ev && ['sedan', 'suv', 'hatch'].includes(v.car.type) && (q => q > 28 && q < 115)(dist(v.car)));
      if (!L.length) {      // no car near: bring one from far away to a piece of road within sight
        const F = G.crowd.V.filter(v => !v.gone && !v.fear && !v.ev && ['sedan', 'suv', 'hatch'].includes(v.car.type) && dist(v.car) > 170), N = G.crowd.road, o = {}, P = [];
        for (const q of N.e) for (let s = 8; s < q.l - 8; s += 9) { N.pt(q, s, o); const d = Math.hypot(o.x - hero.x, o.z - hero.z); if (d > 38 && d < 100) { const X = o.x - o.dz * 1.9, Z = o.z + o.dx * 1.9; if (!G.inner.wall(X, Z, 2) && !G.cars.near(X, Z, 5) && !G.cars.near(X + o.dx * 4, Z + o.dz * 4, 3)) P.push([q, s]); } }
        if (!F.length || !P.length) return false; const v = pick(F), [q, s] = pick(P); v.e = q; v.s = s; v.dir = 1; v.v = 0; N.pt(q, s, o); v.car.x = o.x - o.dz * v.off; v.car.z = o.z + o.dx * v.off; v.car.yaw = Math.atan2(-o.dz, o.dx); L.push(v); }
      const v = e.v = pick(L), c = v.car; v.ev = e; v.cr0 = v.cr; v.cr = 0; v.v = 0;
      const s = Math.sin(c.yaw), k = Math.cos(c.yaw), fx = Math.cos(c.yaw), fz = -Math.sin(c.yaw);   // car nose along (cos yaw, -sin yaw), its right side along (sin, cos)
      e.bk = G.cars.add('ebike', c.x + fx * (c.d[0] + 1.1) - s * (c.d[1] + .4), c.z + fz * (c.d[0] + 1.1) - k * (c.d[1] + .4), c.yaw + 1.9, [.85, .1, .08], 'left'); e.bk.a = 1.35; e.bk.dirty = true;
      const w = c.d[1] + 1.1;   // beside the car on its left, out of its lane (crowd.js makes people in a lane step aside)
      const a = e.dr = actor(e, { look: { ...like('tutor'), mask: HAIR, c: [[58, 74, 92], [62, 60, 54], [40, 36, 34], [216, 164, 126], [35, 38, 43]] }, x: c.x + fx * (c.d[0] - .3) - s * w, z: c.z + fz * (c.d[0] - .3) - k * w, hp: 3 });
      const b = e.rd = actor(e, { look: look('rideHelmet', 'riderB'), x: a.x + fx * 1.4, z: a.z + fz * 1.4, hp: 3 });
      e.ph = 'row'; e.say = 0; return true;
    },
    tick(e, dt) {
      const a = e.dr, b = e.rd, na = news(a), nb = news(b), c = e.v.car;
      if (e.v.gone || c.dead) return end(e, 'gone');
      for (const [x, n] of [[a, na], [b, nb]]) if (n === 'fight' || n === 'law' || n === 'gone' || n === 'down') { for (const y of [a, b]) if (y !== x && y.st === 'ev') { if (n === 'down') { brawl(y); say('车主', '你帮他打我？！', y); } else free(y, true); } return end(e, 'brawl'); }
      if (e.ph === 'row') {
        for (const [x, y] of [[a, b], [b, a]]) { idle(x, dt, y.x, y.z); if (go(x, y.x, y.z, 1.2, dt, 1.3) < 1.4) idle(x, dt, y.x, y.z); }
        if ((e.say -= dt) < 0) { e.say = rnd(2.4, 3.6); const t = e.n_ = (e.n_ || 0) + 1, w = t % 2 ? a : b; pose(w, pick([POSE.talk, POSE.fist, POSE.head]), 1); pose(t % 2 ? b : a, POSE.hips, .8);
          if (t === 1) { G.toast('前面剐蹭了', where(c.x, c.z)); G.snd.horn(dist(c)); }
          say(t % 2 ? '车主' : '骑车的', pick(t % 2 ? ['你怎么骑的车撒！我这才贴的膜！', '你闯红灯你还有理了？', '赔！今天不赔莫想走！'] : ['你车头都压到非机动车道了！', '我的电驴摔坏了你赔不赔？', '学校里开那么快搞么事！']), w, 40); }
        // onlookers
        if (e.t > 6 && !e.crowd) { e.crowd = 1; let i = 0; for (const p of walkers(c.x, c.z, 45, 5)) { const g = c.yaw + Math.PI + (i++ / 4 - .5) * 2.2; borrow(e, p, { add: p.add | PHONE }); p.ring = [a.x + Math.sin(g) * 4.2, a.z + Math.cos(g) * 4.2]; } }
        for (const p of e.A) if (p.ring && p.st === 'ev' && go(p, p.ring[0], p.ring[1], 1.5, dt) < .4) { idle(p, dt, a.x, a.z); pose(p, POSE.aim, .9); }
        if (e.t > 30 && !e.gd) { const q = gta().spot(c.x + rnd(-25, 25), c.z + rnd(-25, 25)); e.gd = actor(e, { look: look('guard', 'police'), x: q[0], z: q[1], hp: 6 }); }
        if (e.gd && e.gd.st === 'ev' && go(e.gd, a.x, a.z, 3, dt, 2) < 2.2) { say('保安', '都莫吵了！拍个照，找保险公司！车先挪开！', e.gd, 50); return end(e, 'guard'); }
        if (e.t > 80) return end(e, 'tired');
      }
      if (e.ph === 'calm') { e.tt += dt; if (e.tt > 4) return end(e, 'won'); }
    },
    offer: e => e.ph === 'row' && Math.min(dist(e.dr), dist(e.rd)) < 2.8 ? { s: '劝架：都是学校里的，算了', k: 'calm' } : null,
    use(e) { if (Math.random() < .62) { e.ph = 'calm'; e.tt = 0; pose(e.dr, POSE.wave, .8); pose(e.rd, POSE.talk, .8); say('车主', '……算了算了，看在同学面子上。', e.dr); gta().pay(10, '车主塞了包烟钱，你没要，他硬塞'); good('劝开吵架'); }
      else { say('骑车的', pick(['关你么事！', '你哪边的？', '你帮他说话？']), e.rd); brawl(e.rd); free(e.dr, false); e.ph = 'brawl'; end(e, 'brawl'); } },
  },

  // ------------------------------------------------ the dorm auntie chases a student out of the dorm: he has a rice cooker, which is not allowed
  { k: 'cooker', n: '宿管阿姨查违章电器', w: .9, cd: 320, ok: () => true,
    make(e) {
      const L = doors(/舍|宿舍|公寓/, 30, 110); if (!L.length) return false; const d = pick(L), p = doorOut(d, 5), q = doorOut(d, .8);      // she comes out of the door, he is a few steps ahead
      e.st = actor(e, { look: boy('puffer'), x: p.x, z: p.z, yaw: p.yaw, hp: 3, mode: POSE.hold, mw: 1 });
      e.au = actor(e, { look: look('dormAuntie', 'auntie'), x: q.x, z: q.z, yaw: q.yaw, hp: 4 });
      e.pot = hold(e, e.st, 'pot'); e.ph = 'run'; e.run = rnd(32, 42); e.vs = rnd(4.3, 4.8); e.va = rnd(4.0, 4.6); return true;
    },
    tick(e, dt) {
      const s = e.st, a = e.au, ns = news(s), na = news(a); for (const q of e.held) place(q);
      if (ns === 'gone' || na === 'gone') return end(e, 'gone');
      if (struck(a, na)) { say('宿管阿姨', '你还敢对阿姨动手！哪个宿舍的！', a); if (a.st === 'ev') free(a, true); return end(e, 'bad'); }
      if (e.ph === 'run') {
        if (!e.told && (e.told = 1)) { G.toast('宿舍楼门口有人在跑', where(s.x, s.z)); say('宿管阿姨', '站住！大功率电器一律没收！', a, 70); }
        if (ns === 'down' || ns === 'fight' || ns === 'hands') { e.ph = 'caught'; e.tt = 0; return; }
        if (s.st === 'ev') { pose(s, POSE.hold, 1); bolt(s, dist(s) < 5 && !e.asked ? 3.8 : e.vs, dt, 3, a); }
        if (!e.asked && dist(s) < 12) { e.asked = 1; say('同学', '兄弟！帮我挡一下阿姨！电煮锅是我的命！', s); }
        if (a.st === 'ev') { pose(a, POSE.wave, .8); if (go(a, s.x, s.z, e.va, dt, .9) < 1) { e.ph = 'caught'; e.tt = 0; } }
        if ((e.run -= dt) < 0 || dist(s) > 110) { e.ph = 'gone'; say('宿管阿姨', '……跑得比兔子还快！别让我再看到！', a); e.tt = 0; }
        return;
      }
      if (e.ph === 'block') { e.tt += dt; idle(a, dt, hero.x, hero.z); if (s.st === 'ev') { pose(s, POSE.hold, 1); bolt(s, 5, dt, .3); }
        if (e.tt > 4.5) { say('同学', '兄弟够意思！改天请你吃火锅！', s, 60); W().hp = Math.min(100, W().hp + 30); G.toast('他塞给你一桶泡面', '体力 +30'); return end(e, 'won'); } return; }
      if (e.ph === 'caught') { e.tt += dt; if (s.st === 'ev') { pose(s, POSE.head, 1); idle(s, dt, a.x, a.z); }
        if (e.pot.a === s && dist(a, s) < 1.3) { e.pot.a = a; say('宿管阿姨', pick(['没收！期末再来领！', '上个月跳闸就是你搞的吧！']), a, 50); if (e.help) { gta().pay(15, '阿姨塞给你一个苹果和十五块钱'); W().hp = Math.min(100, W().hp + 15); good('协助宿管阿姨'); } }
        if (a.st === 'ev') { if (go(a, s.x, s.z, 3.2, dt, 1) > 1.2) e.tt = Math.min(e.tt, 1); pose(a, e.pot.a === a ? POSE.hold : POSE.hips, 1); } if (e.tt > 5) return end(e, 'won'); return; }
      if (e.ph === 'gone') { e.tt += dt; if (e.tt > 3) return end(e, 'lost'); }
    },
    offer(e) { if (e.ph !== 'run') return null; if (dist(e.st) < 2.4) return { s: '拦住他', k: 'stop' }; if (dist(e.au) < 2.4) return { s: '挡住阿姨', k: 'block' }; return null; },
    use(e, k) { if (k === 'stop') { e.ph = 'caught'; e.tt = 0; e.help = 1; say('同学', '叛徒！', e.st); pose(e.st, POSE.head, 1); }
      else { e.ph = 'block'; e.tt = 0; pose(e.au, POSE.fist, 1); say('宿管阿姨', '你莫挡道！你也是一伙的？', e.au); } },
  },

  // ------------------------------------------------ after dark: someone climbs over the campus fence, a guard with a torch after him
  { k: 'fence', n: '翻墙', w: 1, cd: 300, ok: c => c.night || c.dusk,
    make(e) {
      // the nearest stretch of the campus fence that is 40 to 120 m away
      const L = G.world.W.edge, open = (x, z) => !G.inner.wall(x, z, .7) && !G.world.inLake(x, z), far = (x, z) => G.crowd.road.e.every(e => e.p.every((a, i) => { const b = e.p[i + 1]; if (!b) return true; const dx = b[0] - a[0], dz = b[1] - a[1], u = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(a[0] + dx * u - x, a[1] + dz * u - z) > 15; })), R = G.world.tr, T_ = []; for (let i = 0; i < R.x.length; i++) if (Math.hypot(R.x[i] - hero.x, R.z[i] - hero.z) < 126) T_.push([R.x[i], R.z[i]]); let x = 0, z = 0, m = 1e9, kx = 0, kz = 0;
      for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length], ex = q[0] - p[0], ez = q[1] - p[1], l = Math.hypot(ex, ez), tx = ex / l, tz = ez / l; if (l < 19) continue; let nx = -ez / l, nz = ex / l; if (!G.world.inPoly(L, p[0] + ex / 2 + nx, p[1] + ez / 2 + nz)) { nx = -nx; nz = -nz; }
        for (let u = 9.2 + rnd(0, 3); u < l - 9.2; u += 4) { const X = p[0] + ex / l * u, Z = p[1] + ez / l * u, d = Math.hypot(X - hero.x, Z - hero.z), k = Math.abs(d - 65) + rnd(0, 25); if (d < 38 || d > 120 || k > m) continue;      // clear ground on both sides, free to run on the inner one, and no road or gate where the fence goes
          if (open(X - nx * 1.2, Z - nz * 1.2) && [-8.4, -5.6, -2.8, 0, 2.8, 5.6, 8.4].every(r => open(X + tx * r, Z + tz * r)) && [1.5, 3, 5, 8].every(r => open(X + nx * r, Z + nz * r)) && !G.crowd.blocked(X + nx * 4, Z + nz * 4) && T_.every(t => Math.hypot(t[0] - X - nx, t[1] - Z - nz) > 2.2) && far(X, Z)) { m = k; x = X; z = Z; kx = nx; kz = nz; } } }
      if (m === 1e9) return false;
      const ix = x + kx * 3.6, iz = z + kz * 3.6; e.fx = x; e.fz = z; railing(x, z, Math.atan2(kx, kz), 5); x -= kx * .42; z -= kz * .42;
      e.jm = actor(e, { look: boy('jeans'), x, z, yaw: Math.atan2(ix - x, iz - z), hp: 3, mode: POSE.up, mw: 1 }); e.jm.bad = true; e.in = [ix, iz]; e.k = 0; { const l = Math.hypot(ix - x, iz - z) || 1; e.inx = (ix - x) / l; e.inz = (iz - z) / l; }
      { const g = gta().spot(ix + kx * 9 + rnd(-6, 6), iz + kz * 9 + rnd(-6, 6)); e.gd = actor(e, { look: look('guard', 'police'), x: g[0], z: g[1], hp: 6 }); } e.ph = 'climb'; return true;
    },
    tick(e, dt) {
      const j = e.jm, g = e.gd, nj = news(j), ng = news(g);
      if (ng === 'law') { say('保安', '好啊，你们是一伙的！', g); return end(e, 'bad'); }
      if (ng === 'gone' || nj === 'gone') return end(e, 'gone');
      if (e.ph === 'climb') {      // up the bars on the outside, over the points, and a jump down
        e.k = Math.min(1, e.k + dt / 2.8); const k = e.k, s = (a, b) => { const u = clamp((k - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, o = -.42 + .85 * s(.52, .74) + 1.3 * s(.72, 1);
        j.x = e.fx + e.inx * o; j.z = e.fz + e.inz * o; j.y = 1.55 * clamp(k / .52, 0, 1) + .62 * s(.48, .64) - 2.17 * clamp((k - .72) / .28, 0, 1) ** 2; j.ph += dt * (k < .52 ? 6 : 0); j.amp = k < .52 ? .9 : .2; j.cr = k > .5 && k < .74 ? .5 : k > .95 ? .4 : 0; pose(j, k < .56 ? POSE.up : POSE.leap, k > .92 ? .3 : 1);
        if (e.k >= 1) { j.y = 0; j.cr = 0; e.ph = 'run'; pose(j, 0, 0); G.toast('有人翻墙进来了', where(j.x, j.z)); say('保安', '站住！哪个学院的？学生证！', g, 90); } return; }
      if (e.ph === 'run') {
        if (nj === 'down' || nj === 'hands' || nj === 'fight' || nj === 'hit' && (j.hp ?? 3) <= 1) { e.ph = 'caught'; e.tt = 0; if (j.st === 'fight') { j.st = 'ev'; j.force = true; } return; }
        if (j.st === 'ev') { const gx = j.x - g.x, gz = j.z - g.z, gl = Math.hypot(gx, gz) || 1, hx = j.x - hero.x, hz = j.z - hero.z, hl = Math.hypot(hx, hz) || 1, k = clamp(1.5 - hl / 25, 0, 1.5);   // into the campus, away from the guard and from the player
          let x = e.inx + gx / gl * 1.2 + hx / hl * k, z = e.inz + gz / gl * 1.2 + hz / hl * k; const l = Math.hypot(x, z) || 1; go(j, j.x + x / l * 6, j.z + z / l * 6, 6.1, dt, 0); pose(j, 0, 0); }
        if (dist(j) > 120) return end(e, 'lost', '翻墙的人跑掉了');
        if (g.st === 'ev') { pose(g, e.t % 4 < 2 ? POSE.wave : 0, .8); go(g, j.x, j.z, 5.4, dt, 1); }
        if (e.t > 60) return end(e, 'lost'); return;
      }
      if (e.ph === 'caught') { e.tt += dt; if (j.st === 'ev') { pose(j, POSE.up, 1); idle(j, dt, g.x, g.z); }
        if (g.st === 'ev' && go(g, j.x, j.z, 5, dt, 1.1) < 1.3 && !e.said) { e.said = 1; say('保安', '好样的！保卫处记你一功。走，跟我去登记。', g); gta().pay(30, '保卫处的表扬'); W().hid = (W().hid || 0) + 8; W().due = 0; good('协助保安'); }
        if (e.tt > 7) return end(e, 'won'); }
    },
    offer: () => null, use() {},
  },

  // ------------------------------------------------ in daytime the cash van stops at the service building; two guards carry the cases in. Rob it, or (sometimes) stop those who try
  { k: 'van', n: '运钞车', w: .7, cd: 600, ok: c => c.day,
    make(e) {
      const L = doors(/服务楼|教育超市|食堂/, 40, 160); if (!L.length) return false; const d = pick(L), p = doorOut(d, 7), s = Math.sin(p.yaw), k = Math.cos(p.yaw);
      if (G.cars.near(p.x, p.z, 3)) return false;
      e.van = G.cars.add('van', p.x + k * 2.6, p.z - s * 2.6, p.yaw + Math.PI / 2, [.018, .055, .032], 'left'); e.van.keep_ = 1; badge(e.van);
      e.door = doorOut(d, .8); e.ph = 'carry'; e.trip = 0; e.raid = Math.random() < .35;
      e.g1 = actor(e, { look: look('guard', 'police'), x: p.x + k * 1.2, z: p.z - s * 1.2, hp: 6 }); e.g2 = actor(e, { look: look('guard', 'police'), x: p.x - k * 1.2 + s, z: p.z + s * 1.2 + k, hp: 6 });
      e.box = hold(e, e.g1, 'case', 'side'); return true;
    },
    tick(e, dt) {
      const { g1, g2, van } = e, n1 = news(g1), n2 = news(g2); for (const q of e.held) place(q);
      if (!e.told && (e.told = 1)) G.toast('运钞车来了', where(van.x, van.z));
      // robbed: hit or held up while carrying, the case falls
      if (e.box && (n1 === 'down' || n1 === 'hands' || n1 === 'law')) { lose(e, e.box); e.box = null; e.case = drop(e, 'case', g1.x, g1.z); if (g1.byMe) { e.rob = 1; gta().crime(46, g1, true); } }
      if (e.rob && g2.st === 'ev') { say('押运员', '抢劫！站住！', g2, 60); brawl(g2); }
      if (e.case && dist(e.case) < 1.5 && !W().out) { lose(e, e.case); e.case = null;
        if (e.raiders && !e.rob) { say('押运员', '箱子你捡回来了！好样的！', g2.st === 'ev' ? g2 : null); if (!e.saved) { e.saved = 1; gta().pay(150, '银行的见义勇为奖'); good('保住运钞车'); } return end(e, 'won'); }
        gta().pay(Math.round(rnd(280, 560)), '一箱现金'); gta().crime(30, null, true); return end(e, 'took'); }
      // a raider still standing goes for a case lying on the ground, and runs with it
      if (e.raiders) for (const r of e.raiders) { if (r.out || r.st !== 'ev') continue; if (e.case && !e.grab_) { if (go(r, e.case.x, e.case.z, 5, dt, .5) < .6) { lose(e, e.case); e.case = null; e.grab_ = r; r.box = hold(e, r, 'case', 'side'); say('劫匪', '到手了！撤！', r, 60); } }
        else if (e.grab_ === r) { const n = news(r); if (n === 'down' || n === 'hit' || n === 'hands') { lose(e, r.box); r.box = null; e.grab_ = null; e.case = drop(e, 'case', r.x, r.z); r.out = 1; } else { pose(r, POSE.case, 1); if (bolt(r, 6.2, dt) < 3 || dist(r) > 120) return end(e, 'lost', '劫匪带着箱子跑了'); } } }
      if (e.ph === 'carry') { // guard 1 carries the case to the door and back, three times; guard 2 keeps watch
        if (g1.st === 'ev') { pose(g1, e.box ? POSE.case : 0, 1); const T_ = e.trip % 2 ? [van.x, van.z] : [e.door.x, e.door.z]; if (go(g1, ...T_, 1.4, dt, .6) < .7) { e.trip++; if (e.trip >= 6) return end(e, 'done'); if (e.trip % 2 === 0 && !e.box) e.box = hold(e, g1, 'case', 'side'); else if (e.trip % 2 && e.box) { lose(e, e.box); e.box = null; } } }
        if (g2.st === 'ev') { idle(g2, dt, hero.x, hero.z); pose(g2, POSE.attention, .8); if (dist(g2) < 5 && once('vanwarn', 8)) say('押运员', '同学，离车远一点。', g2, 12); }
        if (e.raid && e.t > 8 && !e.raiders) { e.raiders = []; for (let i = 0; i < 2; i++) { const p = gta().spot(van.x + rnd(-20, 20), van.z + rnd(-20, 20)); const r = actor(e, { look: { ...boy('hoodie'), mask: (LOOK.hoodie?.mask ?? 1) | CAP }, x: p[0], z: p[1], hp: 3 }); r.bad = true; e.raiders.push(r); } say('押运员', '有人抢运钞车！', g2, 90); G.toast('有人抢运钞车', '帮押运员一把？'); }
        if (e.raiders) { let up = 0; for (const r of e.raiders) { if (e.grab_ === r) { up++; continue; } const n = news(r); if (n === 'down' || n === 'gone' || n === 'hands') { r.out = 1; continue; } if (r.out || r.st !== 'ev') continue; up++; if (e.case) continue; const t = e.box ? g1 : g2; if (t.st === 'ev') spar(r, t, dt); else idle(r, dt); }
          if (g2.st === 'ev' && e.raiders[0]?.st === 'ev') spar(g2, e.raiders[0], dt, .5);
          if (!up && !e.saved && !e.case) { e.saved = 1; say('押运员', '谢谢你同学！我们会跟银行说的。', g2); gta().pay(150, '银行的见义勇为奖'); good('保住运钞车'); W().hid = (W().hid || 0) + 6; e.raid = 0; } }
      }
      if (e.t > 140) return end(e, 'done');
    },
    offer: () => null, use() {},
  },

  // ------------------------------------------------ a courier trike takes a bump too fast: parcels all over the road. Help pick them up (or keep a few)
  { k: 'parcels', n: '快递散了一地', w: 1, cd: 300, ok: c => !c.night,
    make(e) {
      const p = ground(25, 55); if (!p) return false; const yaw = Math.atan2(p.dz, p.dx);
      e.tr = G.cars.add('trike', p.x, p.z, -yaw, [.30, .42, .16], 'left'); e.tr.keep_ = 1;
      e.co = actor(e, { look: look('courier', 'rider'), x: p.x + p.dz * 1.4, z: p.z - p.dx * 1.4, hp: 4 }); e.n = 0; e.got = 0; e.back = 0;
      for (let i = 0; i < 8; i++) { const g = rnd(0, TAU), r = rnd(1.5, 6.5), [x, z] = gta().spot(p.x + Math.cos(g) * r + p.dx * r * .6, p.z + Math.sin(g) * r + p.dz * r * .6, .3); drop(e, 'parcel', x, z, { box: 1 }); }
      G.snd.crash?.(dist(e.co) / 60); e.ph = 'pick'; return true;
    },
    tick(e, dt) {
      const c = e.co, n = news(c);
      if (n === 'gone' || n === 'law') return end(e, 'gone'); if (struck(c, n)) { say('快递小哥', '我的件！你还打人！', c); if (c.st === 'ev') free(c, true); return end(e, 'bad'); }
      if (!e.told && (e.told = 1)) { G.toast('快递撒了一地', where(c.x, c.z)); say('快递小哥', '哎哟我的件！到付的都在里面！', c, 70); }
      // the courier picks them up himself, slowly; a passer-by or two help themselves
      if (c.st === 'ev') { const q = e.items.filter(i => i.box).sort((a, b) => dist(a, c) - dist(b, c))[0];
        if (e.t < 4) { pose(c, POSE.head, 1); idle(c, dt); }                                          // a moment to take it in
        else if ((c.bend = (c.bend || 0) - dt) > 0) { pose(c, POSE.hold, .8); idle(c, dt); c.cr = .75 * Math.sin(Math.PI * clamp(c.bend / 1.4, 0, 1)); }  // bending for one
        else if (q) { c.cr = 0; pose(c, 0, 0); if (go(c, q.x, q.z, 1.2, dt, .5) < .6) { lose(e, q); e.n++; c.bend = 1.4; } } else { c.cr = 0; idle(c, dt, hero.x, hero.z); pose(c, POSE.hips, .8); } }
      if (e.t > 8 && !e.grab) { e.grab = 1; for (const a of walkers(c.x, c.z, 26, 2)) { borrow(e, a); a.bad = true; a.grab = 1; } }
      for (const a of e.A) if (a.grab && a.st === 'ev') { const nn = news(a); if (a.has) { if (nn === 'down' || nn === 'hit') { a.has = 0; if (a.box) lose(e, a.box); a.box = null; drop(e, 'parcel', a.x, a.z, { box: 1 }); say('路人', '我、我是帮他捡的！', a, 25); a.grab = 0; free(a, true); } else { bolt(a, 3.2, dt, .5); if (dist(a, c) > 60 && dist(a) > 40) { a.grab = 0; if (a.box) lose(e, a.box); a.box = null; free(a); } } } else { const q = e.items.filter(i => i.box).sort((x, y) => dist(x, a) - dist(y, a))[0]; if (!q) { a.grab = 0; free(a); continue; } if (go(a, q.x, q.z, 1.5, dt, .5) < .6) { lose(e, q); a.has = 1; pose(a, POSE.hold, 1); a.box = hold(e, a, 'parcel'); } } }
      // the player picks up by walking over them
      for (const q of [...e.items]) if (q.box && dist(q) < 1.3 && !W().out) { lose(e, q); e.got++; G.snd.ding(1); G.toast(`捡到快递 ${e.got} 件`, '拿去还给快递小哥'); if (!e.m) tag(e, c); }
      if (e.m) { e.m.x = c.x; e.m.z = c.z; e.m.tick?.(); }
      if (e.got && (dist(c) > 140 || e.t > 150)) { let n = 0; for (let i = 0; i < e.got; i++) n += Math.round(rnd(4, 40)); gta().pay(n, `拆了 ${e.got} 个快递，卖了`); gta().crime(6 * e.got, c); return end(e, 'kept'); }
      if (!e.got && !e.items.some(i => i.box)) { say('快递小哥', '……少了两件，又要赔钱。', c, 40); return end(e, 'done'); }
      if (e.t > 150) return end(e, 'done');
    },
    offer: e => e.got && dist(e.co) < 2.6 ? { s: `把 ${e.got} 件快递还给他`, k: 'give' } : null,
    use(e) { gta().pay(e.got * 6, `快递小哥：谢谢！${e.got} 件都在`); good('帮快递小哥捡件'); say('快递小哥', pick(['好人啊！以后你的件我第一个送！', '给你个好评，哦不对，你给我好评。']), e.co); e.got = 0; e.back = 1; if (e.m) { unmark(e.m); e.m = null; } goal(''); if (!e.items.some(i => i.box)) end(e, 'won'); },
  },

  // ------------------------------------------------ dusk or night under a dorm: a heart of candles, a boy with flowers, a crowd chanting. She comes down. Yes or no?
  { k: 'love', calm: 1, n: '宿舍楼下表白', w: .8, cd: 600, ok: c => c.night || c.dusk,
    make(e) {
      const L = doors(/舍|宿舍|公寓/, 25, 90); if (!L.length) return false; const d = pick(L), p = doorOut(d, 9);
      if (G.cars.near(p.x, p.z, 3)) return false; e.p = p;
      e.hz = build().heart(); e.hz.position.set(p.x, 0, p.z); e.hz.rotation.y = p.yaw; G.scene.add(e.hz);
      e.boy = actor(e, { look: boy('jeans'), x: p.x - Math.sin(p.yaw) * 2.4, z: p.z - Math.cos(p.yaw) * 2.4, yaw: p.yaw + Math.PI, hp: 3, mode: POSE.hold, mw: 1 });
      e.fl = hold(e, e.boy, 'flowers');
      for (let i = 0; i < 7; i++) { const g = p.yaw + Math.PI + (i / 6 - .5) * 2.4, r = rnd(4.6, 6); const [x, z] = [p.x + Math.sin(g) * r, p.z + Math.cos(g) * r]; actor(e, { look: student(), x, z, yaw: Math.atan2(p.x - x, p.z - z), hp: 3, add: i % 2 ? PHONE : 0, mode: i % 2 ? POSE.aim : POSE.cheer, mw: .9, fan: 1 }); }
      e.door = doorOut(d, .6); e.ph = 'wait'; e.odds = .5; e.come = rnd(16, 24); return true;
    },
    tick(e, dt) {
      const b = e.boy, nb = news(b); for (const q of e.held) place(q);
      if (!e.told && (e.told = 1)) { G.toast('宿舍楼下有人表白', where(e.p.x, e.p.z)); }
      if (struck(b, nb) || e.out) { if (!e.out) { e.out = 1; for (const a of e.A) if (a.fan && a.st === 'ev') pose(a, POSE.fist, 1); say('同学们', '缺德！人家表白你也打！', e.A.find(a => a.fan) || b); gta().crime(8, b); e.hz.userData.fl.visible = false; e.hz.userData.pool.visible = false; } e.tt = (e.tt || 0) + dt; if (e.tt > 4) return end(e, 'bad'); return; }
      // the crowd chants; cheering along helps
      for (const a of e.A) if (a.fan) { const n = news(a); if (struck(a, n)) e.out = 1; if (a.st !== 'ev') continue; idle(a, dt, e.p.x, e.p.z); if (a.mode === POSE.cheer) a.mw = .6 + .4 * Math.sin(S.t * 6 + a.seed); }
      if (e.ph === 'wait') { idle(b, dt, e.door.x, e.door.z);
        if (e.t % 5 < dt && dist(b) < 50) say('同学们', pick(['在一起！在一起！', '下来！下来！', '答应他！']), e.A.find(a => a.fan), 50);
        if ((e.come -= dt) < 0) { e.ph = 'come'; e.her = actor(e, { look: girl(), x: e.door.x, z: e.door.z, yaw: e.p.yaw, hp: 3 }); say('同学们', '来了来了！', e.A.find(a => a.fan), 50); }
        if (e.t > 90) return end(e, 'tired'); return; }
      if (e.ph === 'come') { const h = e.her; if (struck(h, news(h))) { e.out = 1; return; }
        if (go(h, b.x + Math.sin(b.yaw) * 1.2, b.z + Math.cos(b.yaw) * 1.2, 1.1, dt, .3) < .35) { idle(h, dt, b.x, b.z); e.ph = 'ask'; e.tt = 0; say('男生', '我喜欢你很久了……从军训那天开始。', b, 40); pose(b, POSE.hold, 1); } return; }
      if (e.ph === 'ask') { e.tt += dt; idle(e.her, dt, b.x, b.z);
        if (e.tt > 3.5 && !e.said) { e.said = 1; e.yes = Math.random() < e.odds;
          if (e.yes) { say('女生', '……那你以后不许打游戏不回消息。', e.her, 40); pose(e.her, POSE.hold, 1); pose(b, POSE.cheer, 1); G.fx.paper(new T.Vector3(b.x, 4, b.z), 40, 5); G.snd.cracker(12); for (const a of e.A) if (a.fan && a.st === 'ev') pose(a, POSE.cheer, 1); e.fl.a = e.her; if (e.cheer) { gta().pay(15, '喜糖钱，男生非要给'); W().hp = Math.min(100, W().hp + 20); } }
          else { say('女生', '对不起……你是个好人。', e.her, 40); pose(b, POSE.head, 1); for (const a of e.A) if (a.fan && a.st === 'ev') pose(a, POSE.head, .8); e.hz.userData.fl.visible = false; } }
        if (e.tt > 9) { if (!e.yes && !e.comfort) { e.ph = 'sad'; e.tt = 0; return; } return end(e, e.yes ? 'yes' : 'no'); } return; }
      if (e.ph === 'sad') { e.tt += dt; b.cr = .4; pose(b, POSE.head, 1); if (e.tt > 20) return end(e, 'no'); }
    },
    offer(e) { if (e.ph === 'wait' && !e.cheer && dist(e.boy) < 7) return { s: '跟着起哄：在一起！', k: 'cheer' }; if (e.ph === 'sad' && dist(e.boy) < 2.6) return { s: '拍拍他：天涯何处无芳草', k: 'comfort' }; return null; },
    use(e, k) { if (k === 'cheer') { e.cheer = 1; e.odds = .75; say('小算', '在一起！在一起！'); G.snd.cracker(4); } else { e.comfort = 1; say('男生', '谢谢你兄弟……走，我请你喝奶茶。', e.boy); gta().pay(12, '一杯奶茶'); good('安慰失恋的同学'); end(e, 'no'); } },
  },

  // ------------------------------------------------ a foul on the court: words, a shove, two against two. Pull them apart, pick a side, or watch
  { k: 'court', calm: 1, n: '球场冲突', w: .9, cd: 360, ok: c => !c.night || Math.random() < .5,
    make(e) {
      const C = [[-356, -200], [-337, -168], [-318, -134], [-355, 340], [-298, 350], [-298, 382]].filter(([x, z]) => (q => q > 20 && q < 110)(Math.hypot(x - hero.x, z - hero.z)));
      if (!C.length) return false; const [x, z] = pick(C); e.cx = x; e.cz = z + 9;
      const L = l => ({ ...l, mask: l.mask & ~BAG, leg: .46 }), bl = k => L(LOOK[k] ? { ...LOOK[k] } : boy());      // two teams: purple shirts and white shirts
      e.a = [0, 1].map(i => actor(e, { look: bl('baller'), x: x - 1.2, z: e.cz + (i ? 1.4 : -1.4), hp: 3 })); e.b = [0, 1].map(i => actor(e, { look: bl('ballerW'), x: x + 1.2, z: e.cz + (i ? 1.4 : -1.4), hp: 3 }));
      e.ph = 'words'; e.say = 0; return true;
    },
    tick(e, dt) {
      const all = [...e.a, ...e.b]; let out = 0;
      for (const p of all) { const n = news(p); if (n === 'gone' || n === 'law' || n === 'fight') out++; if (p.byMe && !e.side && e.ph !== 'calm') e.side = e.a.includes(p) ? 'b' : 'a'; }
      if (e.side && !e.joined) { e.joined = 1; const foe = e.side === 'a' ? e.b : e.a, mate = e.side === 'a' ? e.a : e.b; for (const p of foe) if (p.st === 'ev') brawl(p); say('打篮球的', '兄弟，帮我！', mate[0], 40); e.ph = 'fight'; }
      if (out >= all.length) return end(e, 'brawl');
      if (e.ph === 'words') { if (!e.told && (e.told = 1)) G.toast('球场上吵起来了', where(e.cx, e.cz));
        for (const [p, q] of [[e.a[0], e.b[0]], [e.b[0], e.a[0]], [e.a[1], e.b[1]], [e.b[1], e.a[1]]]) if (p.st === 'ev') { if (go(p, q.x, q.z, 1.3, dt, 1.2) < 1.3) idle(p, dt, q.x, q.z); }
        if ((e.say -= dt) < 0) { e.say = rnd(2.2, 3.2); const t = e.n_ = (e.n_ || 0) + 1, w = t % 2 ? e.a[0] : e.b[0]; pose(w, pick([POSE.fist, POSE.talk, POSE.head]), 1); say('打篮球的', pick(t % 2 ? ['你走步了！三步上篮你走了五步！', '打球还是打人？', '这球不算！'] : ['我没走！你是裁判还是我是裁判？', '输不起就莫打！', '你推我那下怎么不说？']), w, 40); }
        if (e.t > 14) { e.ph = 'fight'; say('打篮球的', '来来来！', e.b[0], 40); } return; }
      if (e.ph === 'fight') { if (e.joined) { const mine = e.side === 'a' ? e.a : e.b, foe = e.side === 'a' ? e.b : e.a; for (const p of mine) if (p.st === 'ev') { const f = foe.find(q => q.st === 'fight'); if (f) spar(p, f, dt, .6); else idle(p, dt, hero.x, hero.z); } if (!foe.some(p => p.st === 'fight')) return end(e, 'brawl'); return; }
        for (let i = 0; i < 2; i++) { if (e.a[i].st === 'ev' && e.b[i].st === 'ev') { spar(e.a[i], e.b[i], dt); spar(e.b[i], e.a[i], dt); } }
        if (e.t > 45) { for (const p of all) if (p.st === 'ev') pose(p, POSE.hips, 1); say('打篮球的', '……算了，打累了。下一局。', e.a[0], 40); return end(e, 'tired'); } return; }
      if (e.ph === 'calm') { e.tt += dt; for (const p of all) if (p.st === 'ev') idle(p, dt); if (e.tt > 4) return end(e, 'won'); }
    },
    offer: e => (e.ph === 'words' || e.ph === 'fight' && !e.joined) && [...e.a, ...e.b].some(p => dist(p) < 2.6) ? { s: '拉开他们：别打了！', k: 'calm' } : null,
    use(e) { if (Math.random() < .55) { e.ph = 'calm'; e.tt = 0; for (const p of [...e.a, ...e.b]) if (p.st === 'ev') pose(p, POSE.hips, .9); say('打篮球的', '……行，给你个面子。重新发球。', e.a[0]); good('拉开球场冲突'); }
      else { const p = [...e.a, ...e.b].filter(q => q.st === 'ev').sort((x, y) => dist(x) - dist(y))[0]; if (p) { say('打篮球的', '你哪个班的？一起上！', p); brawl(p); } e.side = 'x'; e.joined = 1; e.ph = 'fight'; for (const q of [...e.a, ...e.b]) if (q.st === 'ev' && Math.random() < .5) brawl(q); } },
  },

  // ------------------------------------------------ a rider whose phone died, or whose tyre is flat, asks you to run one order for him
  { k: 'errand', n: '骑手求助', w: .9, cd: 300, ok: () => !W().job,
    make(e) {
      const p = ground(14, 32); if (!p) return false; const L = doors(/舍|宿舍|公寓|楼/, 120, 330); if (!L.length) return false;
      e.rd = actor(e, { look: look('rider', 'riderB'), x: p.x, z: p.z, hp: 4, mode: POSE.phone, mw: 1, add: PHONE });
      e.bk = G.cars.add('ebikeD', p.x + p.dz * 1.3, p.z - p.dx * 1.3, Math.atan2(-p.dz, p.dx), [.95, .62, .06], 'left');
      e.to = pick(L); e.ph = 'ask'; e.what = pick(['两份热干面加蛋', '一杯杨枝甘露', '蒜蓉小龙虾三斤', '一份周黑鸭', '一箱矿泉水']); return true;
    },
    tick(e, dt) {
      const r = e.rd, n = news(r);
      if (n === 'gone' || n === 'law') return end(e, 'gone'); if (struck(r, n)) { say('外卖骑手', '我找你帮忙，你打我？', r); return end(e, 'bad'); }
      if (e.ph === 'ask') { idle(r, dt, hero.x, hero.z); if (dist(r) < 12 && !e.asked) { e.asked = 1; pose(r, POSE.wave, 1); say('外卖骑手', `同学！我车胎扎了，这单${e.what}要超时了，帮我送到${e.to.b.name}行不行？`, r); }
        if (e.t > 60) return end(e, 'tired'); return; }
      if (e.ph === 'go') { e.left -= dt; const d = Math.hypot(e.x - hero.x, e.z - hero.z), s = Math.ceil(e.left); e.m.tick?.();
        if (s !== e.s && !W().job) { e.s = s; S.goalT = 0; goal(`帮骑手送到 ${e.to.b.name}`, s > 0 ? `剩 ${s} 秒　${Math.round(d)} 米` : `已超时　${Math.round(d)} 米`); }
        if (d < 6.5) { const late = e.left < 0, p = Math.round((20 + e.r * .12) * (late ? .5 : 1)); gta().pay(p, late ? '超时了，骑手还是分了你一半' : '骑手把这单的钱全转给你了'); say('同学', late ? '怎么才到……算了，谢谢。' : '这么快！谢谢！', null); good('帮骑手送单'); return end(e, 'won'); }
        if (e.left < -60) return end(e, 'lost', '这单没送到'); }
    },
    offer: e => e.ph === 'ask' && dist(e.rd) < 2.8 ? { s: '帮他送这一单', k: 'take' } : null,
    use(e) { const d = e.to; e.x = d.wx + d.wnx * ((d.d || 0) + 3); e.z = d.wz + d.wnz * ((d.d || 0) + 3); e.r = Math.hypot(e.x - hero.x, e.z - hero.z); e.left = Math.round(e.r / 4.4 + 30); e.m = mark(e.x, e.z); e.ph = 'go'; say('外卖骑手', '谢谢兄弟！钱我转给你，五星好评你帮我要一下！', e.rd); pose(e.rd, POSE.phone, 1); },
  },
];

// ---------------------------------------------------------------- vehicles in events: the thief takes the parked bike into the traffic
function ride(e) {
  const c = e.c, th = e.th, q = G.crowd.road.near(c.x, c.z, 2); if (!q) { e.ph = 'foot'; return; }
  const [edge, s0] = q, o = G.crowd.road.pt(edge, s0, O), away = (o.x - hero.x) * o.dx + (o.z - hero.z) * o.dz > 0 ? 1 : -1;
  const v = e.v = { car: c, e: edge, dir: away, s: away > 0 ? s0 : edge.l - s0, v: 0, cr: 4.4, off: 3, wait: 0, fear: 1, man: th, ev: e };
  c.role0 = c.role; c.role = 'traffic'; c.v_ = v; c.keep = true; c.y0_ = 1; th.st = 'ride'; th.mode = POSE.ride; th.mw = 1; th.car = v; th.cr = 0;
  G.crowd.V.push(v); e.ph = 'ride'; G.toast('偷车贼骑上电动车跑了', where(c.x, c.z)); G.snd.horn?.(dist(c));
}
/** take the bike out of the traffic again, wherever it is now; it stays parked there */
function unride(e) {
  const v = e.v; if (!v) return; e.v = null; const i = G.crowd.V.indexOf(v); if (i >= 0) G.crowd.V.splice(i, 1);
  v.gone = true; const c = v.car; if (c.v_ === v) c.v_ = null; if (!c.gone && !c.dead) { c.role = 'park'; c.dirty = true; }
  if (e.th.car === v) { e.th.car = null; if (e.th.st === 'ride') { e.th.st = 'ev'; e.th.y = 0; } }
}

// ---------------------------------------------------------------- one event's end, and the director that starts them
function end(e, how, say_) {
  if (e.over) return true; e.over = how; E.log.push([e.def.k, how, Math.round(e.t)]); if (E.log.length > 40) E.log.shift();
  if (say_) G.toast(say_);
  if (e.def.k === 'bike') { unride(e); const c = e.c; if (how === 'lost' || how === 'off') { if (c.gone && c.keep) { c.gone = false; c.v_ = null; } if (!c.gone) { c.role = 'park'; E.back.push(c); } } }
  else if (e.v?.cr0 !== undefined) { e.v.cr = e.v.cr0; e.v.ev = null; }
  for (const a of e.A) { const m = a.mine && a.ev; free(a, a.bad || how === 'shots'); if (m) E.tmp.push(a); }
  for (const c of [e.bk, e.van, e.tr]) if (c && !c.gone && c.role === 'left') E.junk.push(c);
  for (const q of [...e.items, ...e.held]) G.scene.remove(q.o); e.items.length = e.held.length = 0;
  if (e.hz) G.scene.remove(e.hz);
  if (e.m) { unmark(e.m); e.m = null; }
  if (!W().job && e.goal !== false) goal('');
  if (E.cur === e) { E.cur = null; E.next = rnd(...RULE.gap); }
  return true;
}
function good(why) { E.good++; store.set('good', E.good); const m = [5, 10, 20, 50].includes(E.good); G.toast(why, m ? `好人好事 ${E.good} 件，${E.good >= 20 ? '学校要给你发锦旗了' : '表白墙上有你了'}` : `好人好事 ${E.good} 件`, m); if (m) G.snd.cracker(8); }

/** a new walk: the first event comes after a while */
export function start() { reset(); E.on = true; E.next = rnd(...RULE.first); }
/** everything off and away (morphing into the bird, leaving free play) */
export function off() { if (E.cur) end(E.cur, 'off'); E.on = false; }
export function reset() { if (E.cur) end(E.cur, 'off'); for (const s of E.signs) G.scene.remove(s.g); E.signs.length = 0; while (E.walls.length) unwall(0); E.cur = null; E.on = false; E.back.length = E.tmp.length = E.junk.length = 0; E.cd = {}; }
/** start one by its key now, for trying them out: G.ev.force('snatch') */
export function force(k) { const d = EV.find(q => q.k === k); if (!d) return false; if (E.cur) end(E.cur, 'off'); return begin(d); }
function begin(d) { const e = { def: d, k: d.k, t: 0, A: [], items: [], held: [], ph: '' }; if (!d.make(e)) { for (const a of e.A) a.gone = true; return false; } E.cur = e; E.cd[d.k] = S.t + d.cd; return true; }
/** may anything new happen right now */
function ripe() { return E.on && live() && calm() && !G.inner.in && (W().stars || 0) <= RULE.stars && !G.gta.W.out && !line.cur?.hold; }
function choose() {
  const when = G.world.when || 'day', c = { night: when === 'night', dusk: when === 'dusk', day: when === 'day' };
  const L = EV.filter(d => (E.cd[d.k] || 0) < S.t && d.ok(c)); let sum = 0; for (const d of L) sum += d.w;
  for (let n = 0; n < 4 && L.length; n++) { let r = Math.random() * sum, i = 0; while (r > L[i].w && i < L.length - 1) r -= L[i++].w; if (begin(L[i])) return true; sum -= L[i].w; L.splice(i, 1); }
  return false;
}
/** every frame, after gta.tick */
export function tick(dt) {
  if (!E.on) return;
  if (!live()) { if (E.cur) end(E.cur, 'off'); return; }
  E.t += dt;
  for (let i = E.walls.length - 1; i >= 0; i--) if (E.cur?.def.k !== 'fence' && dist(E.walls[i].position) > 100) unwall(i);
  for (let i = E.signs.length - 1; i >= 0; i--) { const { c, g } = E.signs[i]; if (c.gone || c.dead) { G.scene.remove(g); E.signs.splice(i, 1); } else { g.position.set(c.x, c.y || 0, c.z); g.rotation.y = c.yaw; } }
  // stolen bikes that got away come back to their racks once nobody is looking
  for (let i = E.back.length - 1; i >= 0; i--) { const c = E.back[i]; if (c.gone || c.dead) { E.back.splice(i, 1); continue; } if (Math.hypot(c.x - hero.x, c.z - hero.z) > 110 && Math.hypot(c.x0 - hero.x, c.z0 - hero.z) > 110) { Object.assign(c, { x: c.x0, z: c.z0, yaw: c.yaw0, role: 'park', dirty: true }); E.back.splice(i, 1); } }
  // people made for an event that has ended, and vehicles it left on the road, go once well away
  for (let i = E.tmp.length - 1; i >= 0; i--) { const a = E.tmp[i]; if (a.gone || a.ev) { E.tmp.splice(i, 1); continue; } if (dist(a) > 90 && a.st !== 'fight' && !a.law) { a.gone = true; E.tmp.splice(i, 1); } }
  for (let i = E.junk.length - 1; i >= 0; i--) { const c = E.junk[i]; if (c.gone || c === S.ride || c.role !== 'left') { E.junk.splice(i, 1); continue; } if (dist(c) > 90) { G.cars.remove(c); E.junk.splice(i, 1); } }
  const e = E.cur;
  if (e) {
    if (S.paused) return;
    e.t += dt;
    for (const a of e.A) if (a.tlt > 0 && (a.tlt -= dt) <= 0) a.tl = null;
    // a gun or a bang close by: everybody in it runs, the thief too
    if (G.gta.W.shots.length && e.A.some(a => dist(a) < 35) && once('evgun', .5)) { if (e.def.calm) { for (const a of e.A) if (a.st === 'ev') a.bad = true; return end(e, 'shots', '一开枪，人都跑光了'); } for (const a of [...e.A]) if (a.was && a.st === 'ev') { free(a, true); e.A.splice(e.A.indexOf(a), 1); } }
    if (e.def.tick(e, dt)) return; for (const q of e.held) place(q);
    if (G.inner.in && !e.m) return end(e, 'off');
    const far = e.A.length ? Math.min(...e.A.filter(a => !a.gone).map(a => dist(a))) : 0;
    if (far > RULE.lose && !e.m) return end(e, 'far');
    return;
  }
  if (ripe() && (E.next -= dt) < 0) { if (!choose()) E.next = rnd(8, 15); }
}
/** what E does next to the player, for act.js */
export function around(h) { const e = E.cur; if (!e || !live() || S.ride && e.def.k !== 'errand') return null; const q = e.def.offer?.(e); return q ? { t: 'ev', s: q.s, k: q.k, e } : null; }
export function use(q) { if (q.e === E.cur && !q.e.over) q.e.def.use(q.e, q.k); }
/** gta.js asks before it counts something as a crime: hitting a thief is not one */
export const pardon = a => !!(a?.ev && a.bad);
