// people in rooms who are hit, robbed or shot at, and those who see it happen. They jump up from their chairs, shout, hit back, fetch the room-mates,
// run for the stairs or the door, duck behind a table; the staff tell one off and ring the guards, who come up. When it is over they walk back to their places.
import * as T from '../three.module.min.js';
import { G, clamp, rnd, wrap, pick } from './core.js';
import { hero } from './play.js';
import { LOOK, POSE, PHONE } from './people.js';
import { S as M, HALL } from './plan.js';
import { FL } from './inner.js';
import { W, crime, swing, say, now, hard, is, paid, drop, lawman } from './gta.js';
import { roleName } from './story.js';

const S = G.S, X = [], RAD = .22, Q = new T.Quaternion(), AX = new T.Vector3(), SM = new T.Matrix4(), O = [0, 0];
export const active = X;
const BOLD = { chef: .8, dormAuntie: .9, cleaner: .65, baller: .7, runner: .5, runnerF: .3, shopGirl: .35, librarian: .35, prof: .15, oldTeacher: .3, teacherF: .3, counselor: .4, labMate: .35, labMateF: .25 }, STAFF = ['librarian', 'dormAuntie', 'cleaner', 'chef', 'shopGirl', 'teacherF', 'prof', 'counselor', 'oldTeacher'];
const role = a => a.look.role || (is(a, 'guard') ? 'guard' : is(a, 'tutor') ? 'tutor' : is(a, 'auntie') ? 'auntie' : ''), staff = a => STAFF.includes(role(a)) || ['guard', 'tutor', 'auntie'].includes(role(a)), bold = a => role(a) === 'guard' ? 1 : role(a) === 'auntie' ? .7 : BOLD[role(a)] ?? (is(a, 'ballerW') ? .7 : is(a, 'courier', 'rider') ? .6 : .42);
const I = () => G.inner, here = () => I().P?.kind, dist = a => Math.hypot(a.x - hero.x, a.z - hero.z), level = a => Math.abs(a.y - hero.y) < 1.5;

// ---------------------------------------------------------------- what they say
const place = () => ({ lib: 'lib', dorm: 'dorm', canteen: 'can', teach: 'cls', college: 'cls', lab: 'lab', gym: 'gym' })[here()] || '';
const OUCH = { '': ['哎哟！你打我干嘛！', '你谁啊！怎么乱打人！', '有病吧你！'], lib: ['哎哟！我就占了一个座，至于吗？', '你打我？这里是图书馆！', '我书还没翻到第二页啊！'], dorm: ['哎哟！你哪个寝室的？', '进门就打人，走错寝室了吧！'], can: ['我的饭！你打我干嘛！', '插队就算了，还动手？'], cls: ['老师！他打人！', '上课呢！你干嘛！'], lab: ['小心试剂！你打我干嘛！'], gym: ['犯规！这是犯规！', '打球就打球，打人算什么！'] };
const COME = ['你还敢动手？来撒！', '不服周是吧！', '我练过的！军训那种！', '你打错人了伢！'], PALS = { dorm: ['敢动我室友？一起上！', '兄弟们，302 的人不能白挨打！'], gym: ['欺负我们队没人？', '哨子都不用吹，上！'], cls: ['敢打我同桌？', '班长，按住他！'], '': ['住手！欺负人是吧！', '放开那个同学！'] };
const HELP = ['救命啊！有人打人！', '快跑！这人疯了！', '保安！保安在哪！', '我什么都没看见！'], BEG = ['别打了别打了……', '大哥，饶了我吧，我还有论文。', '我错了，虽然不知道错在哪。', '别打脸，明天拍毕业照！'], CALM = ['算了算了，我还有课。', '下回莫让我看到你！', '算你跑得快！'], WOKE = ['嘶……头好晕。', '我刚才是不是看见蒜瓣在转？', '你给我等着，我去叫人！'];
const SCOLD = { librarian: ['图书馆里打架？我喊保卫处了！', '馆内请轻声！也请不要打人！'], dormAuntie: ['哪个在楼里打架？学号报来！', '我在这栋楼守了十年，还没见过你这样的！'], chef: ['在食堂闹事？看到我的勺子没有！'], shopGirl: ['别在店里打！货架很贵的！'], guard: ['住手！双手举起来！'], tutor: ['这位同学，出去！平时分扣光！', '课堂上动手，你是哪个班的？'], auntie: ['伢，莫打架撒！我喊人了！'], prof: ['斯文扫地！斯文扫地！'], '': ['住手！我已经打电话了！'] };
const line = (L, k = place()) => pick(L[k] || L['']);

// ---------------------------------------------------------------- moving about a room
/** can one stand here (local metres)? stairs only when asked */
function free(L, w, h, x, z, r = RAD) {
  const i = Math.floor(z / M) * w + Math.floor(x / M), v = x < 0 || z < 0 || x >= w * M || z >= h * M ? 0 : L.id[i]; if (!v || L.room[v].t === 'lift') return false;
  for (const b of L.sq.get(Math.floor(z / 4) * 512 + Math.floor(x / 4)) || []) { if (b[5] !== undefined && (b[5] > 0 || b[6] < 0)) continue; if (x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r) return false; } return true;
}
/** one step, sliding along walls and tables; true if there was any way */
function step(a, vx, vz) {
  const q = I(), P = q.P, L = P.lv[q.l], b = q.b, n = Math.max(1, Math.ceil(Math.hypot(vx, vz) / .12)); let [x, z] = q.toL(b, a.x, a.z); const c = b.cos, s = b.sin, ux = (vx * c - vz * s) / n, uz = (vx * s + vz * c) / n; let ok = false; const inside = free(L, P.w, P.h, x, z, .05);
  for (let k = 0; k < n; k++) { let X_ = x + ux, Z_ = z + uz; if (inside) { for (let it = 0; it < 3; it++) { let hit = false; const push = (a0, e0, c0, d0) => { const px = clamp(X_, a0, c0), pz = clamp(Z_, e0, d0), dx = X_ - px, dz = Z_ - pz, d = Math.hypot(dx, dz); if (d >= RAD) return; hit = true; if (d > 1e-4) { X_ = px + dx / d * RAD; Z_ = pz + dz / d * RAD; } else { X_ = x; Z_ = z; } }; const i0 = Math.floor(X_ / M), j0 = Math.floor(Z_ / M); for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) if (!(i >= 0 && j >= 0 && i < P.w && j < P.h && L.id[j * P.w + i] && L.room[L.id[j * P.w + i]].t !== 'lift')) push(i * M, j * M, i * M + M, j * M + M); for (const e of L.sq.get(Math.floor(Z_ / 4) * 512 + Math.floor(X_ / 4)) || []) if (e[5] === undefined || (e[5] <= 0 && e[6] >= 0)) push(e[0], e[1], e[2], e[3]); if (!hit) break; } if (!free(L, P.w, P.h, X_, Z_, RAD * .6)) break; }
    if (Math.abs(X_ - x) + Math.abs(Z_ - z) > 1e-4) ok = true; x = X_; z = Z_; }
  [a.x, a.z] = q.toW(b, x, z); return ok;
}
/** nothing but air between two people */
function straight(a, x1, z1) { const q = I(), P = q.P, L = P.lv[q.l], [x, z] = q.toL(q.b, a.x, a.z), [X1, Z1] = q.toL(q.b, x1, z1), l = Math.hypot(X1 - x, Z1 - z), n = Math.ceil(l / .25); for (let k = 1; k < n; k++) if (!free(L, P.w, P.h, x + (X1 - x) * k / n, z + (Z1 - z) * k / n, .12)) return false; return true; }
/** a place to stand beside a chair: behind it if possible */
function beside(a, o) { const q = I(), P = q.P, L = P.lv[q.l], [x, z] = q.toL(q.b, a.x, a.z), y = o ? o.yaw : a.yaw - q.b.yaw, bx = -Math.sin(y), bz = -Math.cos(y); let m = 1e9, r = null; for (let d = .35; d < 2.3; d += .15) for (let k = 0; k < 16; k++) { const g = k * Math.PI / 8, X_ = x + Math.cos(g) * d, Z_ = z + Math.sin(g) * d; if (!free(L, P.w, P.h, X_, Z_, RAD + .02)) continue; const c = d - .45 * (Math.cos(g) * bx + Math.sin(g) * bz); if (c < m) { m = c; r = [X_, Z_]; } } return r && q.toW(q.b, r[0], r[1]); }
let budget = 0, cool = 0;
/** the way over the storey to a tile that suits; at most one search every few frames */
function path(r, ok, out) { if (budget <= 0) return false; budget -= out ? .34 : 1; if (budget <= 0) cool = out ? .03 : .07; const q = I(), P = q.P, L = P.lv[q.l], [x, z] = q.toL(q.b, r.a.x, r.a.z); let w = q[out ? 'leaveBy' : 'walk'](x, z, i => ok(i, (i % P.w + .5) * M, ((i / P.w | 0) + .5) * M, L)); r.path = w && w.length ? w : null; r.i = 1; r.pt = S.t; return true; }
/** along the way; true at its end */
function follow(r, v, dt) {
  const a = r.a, p = r.path; if (!p) return true; if (r.i >= p.length) return true; const q = I(), t = p[r.i], [tx, tz] = q.toW(q.b, t[0], t[1]), dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz); if (d < (t[2] === undefined ? .32 : .2)) { r.i++; r.sk = 0; return r.i >= p.length; }
  const s = Math.min(d, v * dt); if (t[2] !== undefined || t.out) { a.x += dx / d * s; a.z += dz / d * s; if (t[2] !== undefined) a.y += (t[2] + FL - a.y) * Math.min(1, dt * 9); } else { const ox = a.x, oz = a.z; step(a, dx / d * s, dz / d * s); if (Math.hypot(a.x - ox, a.z - oz) < s * .25) { if ((r.sk = (r.sk || 0) + dt) > .5) { r.sk = 0; r.i++; } } else r.sk = 0; } gait(a, dx, dz, v, dt); return false;
}
function gait(a, dx, dz, v, dt) { if (v > .1) a.yaw += wrap(Math.atan2(dx, dz) - a.yaw) * Math.min(1, dt * 10); a.amp += ((v > 3 ? 1.45 : v > .3 ? .62 : 0) - a.amp) * Math.min(1, dt * 8); a.ph += v * dt * (v > 3 ? 2.05 : 3); }
const face = (a, dt, k = 9) => { a.yaw += wrap(Math.atan2(hero.x - a.x, hero.z - a.z) - a.yaw) * Math.min(1, dt * k); };
/** where people leave a storey: its stairs and its doors */
function exits() { const q = I(), P = q.P, g = q.b.rec.g; return q.b.rec.d.filter(d => d.l === q.l).map(d => [d.x - g[0] - d.nx * (d.d + .5), d.z - g[1] - d.nz * (d.d + .5), d]); }
const isExit = (E, i, x, z, L) => { const o = L.room[L.id[i]]; if (o?.t === 'stair' && o.s) return true; for (const e of E) if ((e[0] - x) ** 2 + (e[1] - z) ** 2 < 1.2) return true; return false; };
/** the last steps: down the stairs, or out of the door */
function beyond(r, E) {
  const q = I(), P = q.P, L = P.lv[q.l], e = r.path?.[r.path.length - 1]; if (!e) return; const o = L.room[L.id[Math.floor(e[1] / M) * P.w + Math.floor(e[0] / M)]]; if (o?.t === 'stair' && o.s) { const down = o.s.l0 < q.l; for (const p of q.flight(o.s, e[0], e[1], L.y0 + FL, !down)) r.path.push(p); r.up = !down; return; }
  let b = null, m = 9; for (const t of E) { const d = Math.hypot(t[0] - e[0], t[1] - e[1]); if (d < m) { m = d; b = t; } } if (b) { const d = b[2]; for (let k = 0; k < d.d * 2 + 2.4; k += .6) { const p = [b[0] + d.nx * k, b[1] + d.nz * k]; p.out = 1; r.path.push(p); } r.door = d; }
}

// ---------------------------------------------------------------- moods
/** from now on somebody moves by himself. o: the seat or place he belongs to */
function wake(a, o) {
  if (a.rx) return a.rx; const q = I(), y = q.P.lv[q.l].y0 + FL, r = a.rx = { a, o, b: q.b, l: q.l, st: 'look', t: 0, seat: a.in === 2, hx: a.x, hz: a.z, hY: a.y, hyaw: a.yaw, mode: a.mode, mw: a.mw, add: a.add || 0, y0: y }; a.y0 = y; a.st = 'in'; a.up = !r.seat; X.push(r); return r;
}
function set(r, st, t, o) { r.st = st; r.t = t; r.path = null; r.u = 0; r.ask = 0; if (o) Object.assign(r, o); const a = r.a; a.st = st === 'down' ? 'down' : st === 'hands' ? 'hands' : 'in'; if (st !== 'film') a.add = (r.add | 0) & ~PHONE; if (st !== 'fight') a.jab = 0; return r; }
/** up from the chair first, then whatever is on his mind */
function rise(r, st, t, o) { const a = r.a; if (a.up) return set(r, st, t, o); const p = beside(a, r.o); if (!p) { if (st !== 'cower') return set(r, 'cower', rnd(5, 8)); return set(r, st, t, o); } r.home = p; set(r, 'up', .42 + Math.min(.5, (a.y - r.y0) * .3), { nx: [st, t, o], from: [a.x, a.y, a.z], to: p }); }
const fight = (r, o) => rise(r, 'fight', rnd(12, 18), { cd: rnd(.2, .6), ...o }), run = r => rise(r, 'flee', 14), hide = r => rise(r, 'cower', rnd(6, 10));
/** outside code uses these for whoever has .in */
export const brawl = a => fight(wake(a, a.o_));
export const flee = a => { const r = wake(a, a.o_); (Math.random() < .8 ? run : hide)(r); };
export function hands(a) { rise(wake(a, a.o_), 'hands', 1.7); }

/** a blow lands on somebody indoors */
export function hit(a, n, nx, nz, o = {}) {
  const r = wake(a, a.o_), fists = o.hand; a.hp ??= hard(a) + (a.law ? 0 : 1);
  if (a.st === 'down') { r.vx = (r.vx || 0) + nx * 2; r.vz = (r.vz || 0) + nz * 2; r.t = Math.max(r.t, 2.2); if (now('kick' + a.seed, 2)) crime(4, a); return; }
  if (r.st === 'fight' && fists && n < 2 && Math.random() < .2) { r.cd = 0; r.fl = { t: .12, nx: nx * .5, nz: nz * .5 }; G.snd.whoosh(.3); if (now('block', 5)) say(roleName(a), pick(['就这？', '挡住了！', '没吃饭啊？']), a.look); return; }
  a.hp -= n; r.fl = { t: 0, nx, nz }; r.hits = (r.hits || 0) + 1; if (a.pu) a.pu = null; const g = role(a) === 'guard' || a.law; fuss(a, fists ? 1 : 2);
  if (a.hp <= 0 || o.far) { if (a.hp <= 0) { a.hp = undefined; a.kos = (a.kos || 0) + 1; } if (!a.up) { const p = beside(a, r.o); if (p) { r.home = p; a.x += (p[0] - a.x) * .8; a.z += (p[1] - a.z) * .8; } a.up = true; a.y = r.y0; a.cr = 0; } const v = o.far ? Math.min(6, o.far) : 2.6; set(r, 'down', rnd(2.6, 4.4), { vx: nx * v, vz: nz * v, lie: 0 }); a.mode = POSE.panic; a.mw = .6; a.yaw = Math.atan2(-nx, -nz); if (Math.random() < .6) G.snd.scream(3); crime(g ? 18 : 10, a); if (!a.law && !a.robbed && Math.random() < .5) drop(a, rnd(5, 40)); return; }
  crime(g ? 12 : 6, a); if (['fight', 'up', 'flee'].includes(r.st)) return; if (Math.random() < .35) G.snd.scream(4);
  if (Math.random() < bold(a) || (r.st === 'cower' && Math.random() < .25)) { fight(r); if (now('ihit', 2.5)) say(roleName(a), Math.random() < .5 ? line(OUCH) : pick(COME), a.look); } else { if (r.st === 'cower' || Math.random() < .3) hide(r); else run(r); if (now('ihit', 2.5)) say(roleName(a), r.nx?.[0] === 'cower' || r.st === 'cower' ? pick(BEG) : line(OUCH), a.look); }
}
/** everybody on the storey who can see it. k: 1 a fist fight, 2 a gun, a bang */
export function fuss(v, k = 1) {
  if (!now('fuss' + k, k > 1 ? .7 : 1.1)) return; const q = I(), P = q.P, L = P?.lv[q.l]; if (!L?.id) return; const [hx, hz] = q.toL(q.b, hero.x, hero.z), room = (x, z) => L.id[Math.floor(z / M) * P.w + Math.floor(x / M)], R0 = room(hx, hz), who = []; W.inC = Math.max(W.inC || 0, k);
  for (const [o, seat] of all(L)) { const a = o.a; if (a === v || a.away || a.law) continue; const [x, z] = q.toL(q.b, a.x, a.z), d = Math.hypot(x - hx, z - hz), same = room(x, z) === R0; if (d > (k > 1 ? 34 : same ? 17 : 7)) continue; who.push([d, a, o, seat, same]); } who.sort((a, b) => a[0] - b[0]); let pals = X.filter(r => r.st === 'fight' || r.nx?.[0] === 'fight').length, n = 0; const kind = here(), most = kind === 'dorm' || kind === 'gym' ? 4 : kind === 'teach' || kind === 'college' ? 3 : 2;
  for (const [d, a, o, seat, same] of who) {
    if (++n > 46) break; a.in = seat && !a.up ? 2 : 1; a.o_ = o; const r = wake(a, o); if (['fight', 'down', 'flee', 'hands', 'up', 'scold'].includes(r.st)) continue; r.seen = (r.seen || 0) + 1; const e = Math.random(), late = .15 + d * .05 + rnd(0, .5), do_ = (f, w) => { set(r, 'look', w ?? late, { then: f }); };
    if (k > 1) { do_(e < .62 ? 'flee' : 'cower'); continue; }
    const mate = v && !v.law && same && d < 9 ? kind === 'dorm' ? .55 : kind === 'gym' ? .4 : kind === 'teach' || kind === 'college' ? .14 : .07 : 0;
    if (staff(a) && r.seen < 2) { do_(role(a) === 'guard' ? 'fight' : 'scold'); continue; } if (e < mate && pals < most && !staff(a)) { pals++; do_('pal'); continue; }
    const s = r.seen > 1 ? .75 : same ? .42 : .15; if (e < mate + s) do_(Math.random() < .86 ? 'flee' : 'cower'); else if (e < mate + s + .10) do_('film'); else set(r, 'look', rnd(5, 9), { then: null });
  }
}
/** a gunshot or a bang indoors */
export const bang = () => fuss(null, 2);
export function* all(L) { for (const f of L?.folk || []) if (f.a) yield [f, false]; for (const s of L?.seats || []) if (s.on && s.a) yield [s, true]; }

// ---------------------------------------------------------------- every frame
export function tick(dt) {
  if ((cool -= dt) <= 0) budget = 1; const q = I(); W.inHold = 0; W.inSeen = false;
  if (!q.in) { if (X.length) outside(dt); W.inC = 0; return; } W.og = S.t; const l = q.l, b = q.b, L0 = q.P?.lv[l]; if (L0?.id && !L0.exF) { const E = exits(), w = q.P.w; q.leaveBy(0, 0, i => isExit(E, i, (i % w + .5) * M, ((i / w | 0) + .5) * M, L0)); } let nf = 0; raid(dt);
  for (let n = X.length - 1; n >= 0; n--) {
    const r = X[n], a = r.a; if (r.b !== b) { home(r); X.splice(n, 1); continue; } if (r.l !== l) { r.idle = (r.idle || 0) + dt; if (r.idle > (r.guest ? 1.5 : 12)) { home(r); X.splice(n, 1); } continue; } r.idle = 0;
    if (a.away) { if (S.t > r.back && dist2(r) > 144) { home(r); X.splice(n, 1); } continue; }
    const d = dist(a) || .01; r.t -= dt; a.hx *= .85; a.hy *= .85;
    switch (r.st) {
      case 'look': a.hy = clamp(wrap(Math.atan2(hero.x - a.x, hero.z - a.z) - a.yaw), -1.15, 1.15); a.hx = -.05; if (a.up) { a.mode = POSE.flinch; a.mw = .35; a.amp *= .8; } if (r.t < 0) { const f = r.then; r.then = null; if (!f) { back(r); break; } if (f === 'pal') { fight(r); if (now('pal', 4)) say(roleName(a), line(PALS), a.look); } else if (f === 'fight') { fight(r, { cd: .5 }); if (now('scold', 4)) say(roleName(a), line(SCOLD, role(a)), a.look); } else if (f === 'scold') rise(r, 'scold', rnd(8, 12)); else if (f === 'flee') { run(r); if (Math.random() < .2) G.snd.scream(d); if (now('help', 3.5)) say(roleName(a), pick(HELP), a.look); } else if (f === 'film') rise(r, 'film', rnd(6, 12)); else hide(r); } break;
      case 'up': { const u = 1 - Math.max(0, r.t) / .45, e = clamp(u, 0, 1), k = e * e * (3 - 2 * e); a.x = r.from[0] + (r.to[0] - r.from[0]) * k; a.z = r.from[2] + (r.to[1] - r.from[2]) * k; a.y = r.from[1] + (r.y0 - r.from[1]) * k; a.mode = POSE.sit; a.mw = Math.max(0, 1 - k * 1.25); a.amp = .5 * Math.sin(Math.PI * k); a.ph += dt * 6; if (r.t <= 0) { a.up = true; a.in = 1; a.y = r.y0; a.mode = a.mw = 0; set(r, ...r.nx); } break; }
      case 'fight': {
        nf++; const slot = nf, reach = 1.1; if (W.out || r.t < 0 || d > 22 && !r.guest) { back(r); if (d < 12 && now('calm', 6)) say(roleName(a), pick(CALM), a.look); break; } r.cd -= dt; if (swing(a, dt, reach, a.law ? 6 : 4)) { face(a, dt); break; } a.mode = POSE.fight; a.mw = Math.min(1, a.mw + dt * 6); const want = slot > 3 ? 2.1 : 1.0;
        if (d > want + .12) chase(r, a.law ? 4.6 : 4.1, dt, d); else { gait(a, 0, 0, 0, dt); face(a, dt); if (r.cd < 0 && slot <= 3 && level(a)) { r.cd = rnd(1.0, 1.9); a.pu = { t: 0, s: Math.random() < .5 ? 1 : -1 }; } } if (a.law && d < 1.6) { W.inHold++; } if (a.law && (d < 24 || r.t > 38)) W.inSeen = true; break; }
      case 'flee': {
        if (!r.path) { if (r.ask > 3) { hide(r); break; } const E = exits(); if (path(r, (i, x, z, L) => isExit(E, i, x, z, L), true)) { r.ask++; if (!r.path) { hide(r); break; } const p = r.path, hit = p.slice(0, 14).some(e => { const [x, z] = q.toW(q.b, e[0], e[1]); return Math.hypot(x - hero.x, z - hero.z) < 1.0; }); if (hit && Math.random() < .5) { hide(r); if (now('beg', 3)) say(roleName(a), pick(BEG), a.look); break; } let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); r.far = len > 46; if (!r.far) beyond(r, E); r.v = rnd(4.1, 5.6); r.t = 6 + len / r.v * 1.7; a.mode = Math.random() < .45 ? POSE.panic : 0; a.mw = 1; } else { a.mode = POSE.flinch; a.mw = .6; } break; }
        if (r.far && d > 26) { W.inC > 1 && Math.random() < .5 ? hide(r) : set(r, 'look', W.inC > 1 ? rnd(16, 28) : rnd(7, 13), { then: null }); r.far = 0; break; } if (follow(r, r.v, dt)) { if (r.door && r.path) { const w = r.door; G.crowd.agent({ look: a.look, add: r.add, x: a.x + w.wnx * .6, z: a.z + w.wnz * .6, yaw: Math.atan2(w.wnx, w.wnz), st: 'run', fear: 1, t: rnd(6, 10), v: r.v, out: 1.2 }); } a.away = true; r.path = r.door = null; r.back = S.t + rnd(60, 110); } else if (r.t < 0) hide(r); break; }
      case 'cower': a.amp *= .8; a.mode = a.up ? POSE.head : POSE.sit; a.mw = 1; a.hx = .75; if (a.up) { a.cr += (.62 - a.cr) * Math.min(1, dt * 7); a.yaw += wrap(Math.atan2(a.x - hero.x, a.z - hero.z) - a.yaw) * Math.min(1, dt * 3); } a.hy = .06 * Math.sin(S.t * 23 + a.seed); if (d < 2.4 && a.up && now('beg', 6)) say(roleName(a), pick(BEG), a.look); if (r.t < 0) { a.cr = 0; d > 5 ? back(r) : a.up ? run(r) : set(r, 'cower', 4); } break;
      case 'film': a.amp *= .8; face(a, dt, 6); a.add |= PHONE; a.mode = POSE.aim; a.mw = .8; if (now('film', 14)) say(roleName(a), pick(['录下来了，发校园墙！', '家人们，现场直播啊！']), a.look); if (d < 3.2) run(r); else if (r.t < 0) back(r); break;
      case 'scold': { a.mode = POSE.hips; a.mw = 1; if (d > 3.4) chase(r, 2.7, dt, d); else { gait(a, 0, 0, 0, dt); face(a, dt); a.mode = r.t % 2 < 1 ? POSE.fist : POSE.hips; } if (!r.said && d < 9) { r.said = 1; if (now('scold', 3)) say(roleName(a), line(SCOLD, role(a)), a.look); } if (r.said && !r.rang && r.t < 7) { r.rang = 1; if (!W.stars && W.tell > 0) { W.tell = Math.min(W.tell, 2.5); if (now('ring', 10)) G.toast(roleName(a) + '在打电话', '保卫处马上来人'); } } if (r.t < 0) d < 6 && W.inC ? set(r, 'scold', rnd(6, 9), { rang: r.rang, said: 0 }) : back(r); break; }
      case 'hands': a.amp *= .8; a.mode = POSE.up; a.mw = Math.min(1, a.mw + dt * 6); face(a, dt, 7); if (r.t < 0) { a.ht = 0; paid(a); Math.random() < .6 ? run(r) : hide(r); } break;
      case 'down': { const e = Math.exp(-4.2 * dt); if (Math.abs(r.vx) + Math.abs(r.vz) > .15) { step(a, r.vx * dt, r.vz * dt); r.vx *= e; r.vz *= e; } if (r.t > .6) r.lie = Math.min(1, (r.lie || 0) + dt * 3.6); else { r.lie = Math.max(0, r.lie - dt * 2); a.cr = .5 * Math.sin(Math.PI * r.lie); } if (r.lie > .96 && !r.th) { r.th = 1; G.snd.thump(d, .4); } a.mw = Math.max(0, a.mw - dt * 1.2); a.amp *= .9; if (r.t < 0) { r.lie = r.th = 0; a.cr = 0; a.q = null; if (a.law) { if (a.kos >= 2) { r.off = 1; run(r); } else set(r, 'fight', 60, { cd: .6 }); break; } const again = a.kos < 2 && Math.random() < bold(a) * .75; if (d < 9 && now('woke', 5)) say(roleName(a), again ? pick(COME) : pick(WOKE), a.look); again ? fight(r) : run(r); } break; }
      case 'back': { if (!r.path) { const [hx, hz] = q.toL(q.b, ...(r.seat ? r.home || [r.hx, r.hz] : [r.hx, r.hz])); if (dist2(r, r.seat && r.home) < .2) { sit(r, n); break; } if (path(r, (i, x, z) => (x - hx) ** 2 + (z - hz) ** 2 < .5)) { if (!r.path) { r.path = [[0, 0], [hx, hz]]; } else r.path.push([hx, hz]); } else gait(a, 0, 0, 0, dt); a.mode = a.mw = 0; break; } a.mode = a.mw = 0; if (follow(r, 1.7, dt) || r.t < 0) sit(r, n); break; }
      case 'sit': { const k = clamp(1 - r.t / .6, 0, 1), e = k * k * (3 - 2 * k); a.x = r.from[0] + (r.hx - r.from[0]) * e; a.z = r.from[2] + (r.hz - r.from[2]) * e; a.y = r.from[1] + (r.hY - r.from[1]) * e; a.yaw += wrap(r.hyaw - a.yaw) * Math.min(1, dt * 9); a.mode = r.mode; a.mw = r.mw * e; a.amp *= .8; if (r.t < 0) { home(r); X.splice(n, 1); } break; }
    }
    // the jolt of a blow, or lying on the floor
    if (r.st === 'down') { const k = r.lie * r.lie, g = Math.PI / 4 * k; a.q = [-Math.sin(g), 0, 0, Math.cos(g)]; } else if (r.fl) { r.fl.t += dt; const u = r.fl.t / .32; if (u >= 1) { r.fl = null; a.q = null; } else { const k = Math.sin(Math.PI * Math.min(1, u * 1.15)) * .32, c = Math.cos(a.yaw), s = Math.sin(a.yaw); AX.set(s * r.fl.nx + c * r.fl.nz, 0, -(c * r.fl.nx - s * r.fl.nz)).normalize(); Q.setFromAxisAngle(AX, a.up ? k : k * .6); a.q = [Q.x, Q.y, Q.z, Q.w]; if (a.up && !a.pu) { a.mode = POSE.flinch; a.mw = Math.sin(Math.PI * u); } else a.hx = -.5 * (1 - u); } } else a.q = null;
    if (a.up) for (const o of X) if (o !== r && o.a.up && !o.a.away && o.st !== 'down' && r.st !== 'down') { const x = a.x - o.a.x, z = a.z - o.a.z, m = x * x + z * z; if (m < .30 && m > 1e-5) { const e = Math.sqrt(m); step(a, x / e * dt * .9, z / e * dt * .9); } }
  }
}
const dist2 = (r, p) => p ? Math.hypot(r.a.x - p[0], r.a.z - p[1]) : (r.a.away ? (r.hx - hero.x) ** 2 + (r.hz - hero.z) ** 2 : Math.hypot(r.a.x - r.hx, r.a.z - r.hz));
/** after the player: straight if there is nothing in between, else round the furniture */
function chase(r, v, dt, d) {
  const a = r.a; if ((r.lk = (r.lk || 0) - dt) < 0) { r.lk = .3; r.see = d < 9 && level(a) && straight(a, hero.x, hero.z); } if (r.see) { r.path = null; const dx = hero.x - a.x, dz = hero.z - a.z; step(a, dx / d * v * dt, dz / d * v * dt); gait(a, dx, dz, v, dt); return; }
  if (!r.path || S.t - r.pt > 1.2) { const q = I(), [hx, hz] = q.toL(q.b, hero.x, hero.z); if (path(r, (i, x, z) => (x - hx) ** 2 + (z - hz) ** 2 < .9)) { if (!r.path && ++r.ask > 4) { if (r.guest) r.t = Math.min(r.t, 1); else back(r); return; } } } if (r.path) follow(r, v, dt); else { gait(a, 0, 0, 0, dt); face(a, dt); }
}
function back(r) { const a = r.a; a.cr = 0; if (r.guest) { r.off = 1; return run(r); } if (r.seat && !a.up) { home(r); const i = X.indexOf(r); if (i >= 0) X.splice(i, 1); return; } set(r, 'back', 25); }
function sit(r) { const a = r.a; set(r, 'sit', .6, { from: [a.x, a.y, a.z] }); }
/** as if nothing had happened */
function home(r) { const a = r.a; Object.assign(a, { x: r.hx, y: r.hY, z: r.hz, yaw: r.hyaw, mode: r.mode, mw: r.mw, add: r.add, cr: 0, amp: 0, q: null, away: false, up: !r.seat, in: r.seat ? 2 : 1, st: undefined, hp: undefined, kos: 0, jab: 0, pu: null, ht: 0, rx: null }); }

// ---------------------------------------------------------------- the player has left the house
function outside(dt) {
  const q = I(), t = S.mode === 'human' ? S.t - (W.og || 0) : 99; let n = 0; for (let i = X.length - 1; i >= 0; i--) { const r = X[i], a = r.a; if (r.b !== q.b) { home(r); X.splice(i, 1); continue; } const d = q.nd; if (r.st === 'fight' && !a.away && r.l === q.l && d && t < 4) { r.rd ??= .35 + Math.hypot(a.x - d.wx, a.z - d.wz) / 4.2; if (t > r.rd) { const x = d.wx + d.wnx * (d.d + .7), z = d.wz + d.wnz * (d.d + .7); if (a.law) lawman(a.law, x, z, { fork: a.fork }); else { const b = G.crowd.agent({ look: a.look, add: r.add, x, z, yaw: Math.atan2(d.wnx, d.wnz), st: 'fight', ft: rnd(8, 13), cd: .4, mode: POSE.fight, mw: 0 }); b.hp = a.hp; if (now('after', 6)) say(roleName(a), pick(['打了人就想跑？', '别走！说清楚！', '楼下等着你呢！']), a.look); } a.away = true; r.back = S.t + 60; } continue; } if (t > 5 || r.guest) { home(r); X.splice(i, 1); } }
}
/** trouble in a house brings the guards up the stairs */
function raid(dt) {
  if (!W.stars || !W.inC || W.out) { if (!W.stars && W.inC) { for (const r of X) if (r.guest && r.st === 'fight') { r.off = 1; run(r); } } return; } if ((W.raid = (W.raid ?? 2.5) - dt) > 0) return; const n = X.filter(r => r.guest && !r.off && !r.a.away).length; if (n >= Math.min(4, 1 + W.stars)) { W.raid = 2; return; } if (budget <= 0) return;
  const q = I(), P = q.P, E = exits(), h = { a: hero }, far = (x, z) => { const [hx, hz] = q.toL(q.b, hero.x, hero.z); return Math.hypot(x - hx, z - hz) > 8; }; if (!path(h, (i, x, z, L) => isExit(E, i, x, z, L) && far(x, z))) return; W.raid = rnd(2.5, 4.5); let p = h.path, out = 0; if (!p) { const e = E[0]; if (!e) return; p = [[e[0] + e[2].nx * 2.2, e[1] + e[2].nz * 2.2]]; out = 1; } const e = p[p.length - 1], [x, z] = q.toW(q.b, e[0], e[1]), kind = W.stars >= 3 && n % 2 === 0 ? 'police' : 'guard', y = P.lv[q.l].y0 + FL;
  const a = { x, y, z, y0: y, yaw: Math.atan2(hero.x - x, hero.z - z), ph: 0, amp: 0, mode: 0, mw: 0, cr: 0, hy: 0, hx: 0, q: null, look: LOOK[kind], add: 0, less: 0, seed: rnd(0, 99), force: true, in: 1, up: true, law: kind, st: 'in' }, r = a.rx = { a, guest: 1, b: q.b, l: q.l, hx: x, hz: z, hY: y, hyaw: 0, mode: 0, mw: 0, add: 0, y0: y, st: 'fight', t: 60, cd: .8, ask: 0 }; if (out) r.path = [[e[0], e[1]], Object.assign([E[0][0], E[0][1]], { out: 1 })], r.i = 1, r.pt = S.t; X.push(r); if (now('raid', 9)) say(kind === 'police' ? '民警' : '保安', pick(['楼里哪个在打人？莫跑！', '各楼层注意，人在这一层！', '出口都有人守着，出来吧！']), a.look);
}
/** those who move by themselves, for the renderer; the visitor of a room calls it once a frame */
export function show(F) { const q = I(); if (!X.length || !q.b) return; const st = G.crowd.star; let n = st.count; for (const r of X) { const a = r.a; if (a.away || r.b !== q.b || Math.abs(a.y - hero.y) > 6 || (r.l !== q.l && q.in)) continue; F.put(a); if (r.st === 'down' && r.lie > .5 && n < 88) for (let k = 0; k < 3; k++) { const g = S.t * 3 + k * 2.1; SM.makeRotationY(-S.t * 2).setPosition(a.x + Math.cos(g) * .3 - Math.sin(a.yaw) * .74 * r.lie, a.y + .5 + Math.sin(g * 2) * .05, a.z + Math.sin(g) * .3 - Math.cos(a.yaw) * .74 * r.lie); st.setMatrixAt(n++, SM); } } if (n !== st.count) { st.count = n; st.instanceMatrix.needsUpdate = true; } }
/** somebody on his way out of this door? */
export const opens = d => X.some(r => r.door === d && !r.a.away && Math.hypot(r.a.x - d.wx, r.a.z - d.wz) < 3);
export function reset() { for (const r of X) { home(r); } X.length = 0; W.inC = W.inHold = 0; W.raid = 2.5; }
