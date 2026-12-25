// what stands in every room, who sits there, and what can be used. Metres, measured from the corner of the plan's grid.
import { S, HALL, rng, storey, whole } from './plan.js';
import { MORE_SIZE } from './indoor.js';
import { live_ } from './lived.js';
// footprint and height of everything; the front of a thing looks towards -z, someone sitting on it looks there too
export const SIZE = {
  desk: [1.2, .98, .78], chair: [.46, .48, .84], table4: [1.25, 1.6, .75], rtable: [2.4, 1.2, 1.1], shelf4: [4, .52, 2.1], shelf2: [2, .52, 2.1], board: [4.2, .1, 0], screen: [2.4, .1, 0], stage: [6, 1.5, 0], lectern: [1.2, .66, 1.05], ac: [.52, .4, 1.8], cab: [.9, .42, 1.85], odesk: [1.4, .72, .95], ochair: [.56, .56, .95], sofa: [1.9, .8, .8], tea: [1.0, .55, .42], plant: [.5, .5, 1.2], meet: [3.6, 1.3, .76], bunk: [2.0, .95, 2.2], ward: [.8, .56, 2], cub: [1, 1.35, 1.95], basin: [1.6, .55, .9], urinal: [.5, .4, 1.2], bench: [2.6, 1.3, 1.5], stool: [.34, .34, .5], hood: [1.6, .85, 2.3], cnc: [2, 1.2, 1.7], pcdesk: [1.2, .72, 1.15], stall: [3, .9, 1.25], gond: [2.4, .9, 1.7], fridge: [1.8, .7, 2], till: [1.5, .7, .95], locker: [1, .5, 1.9], parcel: [2, .5, 2.1], seat3: [1.68, .78, .95], bleach: [6, 3.4, 1.7], trans: [2.4, 1.6, 2.2], gate: [.28, 1.3, 1.05], front: [3.2, .8, 1.1], hydrant: [.7, .22, 1.5], notice: [1.8, .06, 0], water: [.6, .5, 1.5], vend: [.96, .8, 1.85], bin: [.4, .4, .8], sit: [1.6, .45, .46], fan: [1.4, 1.4, 0], tube: [1.25, .2, 0], panel: [1.2, .6, 0], tv: [1.5, .1, 0], col: [.62, .62, 9], bbtable: [2.74, 1.52, .76], hoop: [1.8, 1.3, 3], net: [6.1, .06, 1.55], barber: [.7, 1.1, 1.1], copier: [.7, .65, 1.1], press: [.9, .12, 0], bed: [2, .95, .7], clothes: [2.2, .1, 0], bunkF: [2.0, .95, 2.2], exit: [.5, .06, 0], liftd: [1.3, .1, 0], kiosk: [.5, .4, 1.6], stove: [1.8, .9, .9],
};
Object.assign(SIZE, MORE_SIZE);      // the small things, js/indoor.js
const NAMES = { class: '教室', self: '自习室', lecture: '阶梯教室', pc: '机房', lab: '实验室', work: '实训车间', office: '办公室', meet: '会议室', dorm: '宿舍', wc: '男洗手间', wcf: '女洗手间', store: '储藏室', group: '研讨间', media: '报告厅', kitchen: '后厨', change: '更衣室', duty: '值班室', hall: '走廊', act: '活动室', laundry: '洗衣房', shop: '店面' };
export const roomName = t => NAMES[t] || '';
const DULL = ['hall', 'stair', 'lift', 'wc', 'wcf', 'store', 'void'];
/** the two kinds of room a storey has most of */
export const mostly = L => { const n = {}; for (const o of L.room) if (o && NAMES[o.t] && !DULL.includes(o.t)) n[o.t] = (n[o.t] || 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 2).map(q => q[0]); };
const SMALL = ['便利店', '打印店', '快递站', '水果店', '奶茶店', '理发店', '热干面馆', '值班室', '眼镜店', '文具店'];
export const smallName = id => SMALL[(id * 7 + 3) % SMALL.length];

export const furnish = (P, l) => whole(P.lv[l], 'furnish', () => furnish_(P, l));
export function* furnish_(P, l) {
  const L = storey(P, l), { w, h, kind } = P, n = w * h, id = L.id, room = L.room, r = rng(P.b.id * 401 + l * 77 + 13), items = L.items = [], box = L.box = [], seats = L.seats = [], spots = L.spots = [], folk = L.folk = [], keep = [], lit = L.lit = new Uint8Array(room.length).fill(1), H = L.y1 - L.y0, ri = (a, b) => a + Math.floor(r() * (b - a + 1)), pick = a => a[Math.floor(r() * a.length)];
  yield;
  L.cei = Math.min(H - .28, kind === 'gym' ? 11.4 : kind === 'pool' ? 9 : H > 4.4 ? H - .9 : 9); // ceilings hang a little under the slab
  yield;
  const at = (x, z) => { const i = Math.floor(z / S) * w + Math.floor(x / S); return x < 0 || z < 0 || x >= w * S || z >= h * S ? 0 : id[i]; };
  // ---- keep clear: doorways, landings, lifts, entrances
  yield;
  for (const o of room) for (const d of o?.d || []) { const m = d.v * S + d.n * S / 2, u = d.u * S, k = d.n * S / 2 + .15; keep.push(d.ax ? [u - 1.05, m - k, u + 1.05, m + k] : [m - k, u - 1.05, m + k, u + 1.05]); }
  yield;
  for (const s of L.sh) { const c = 5; keep.push([(s.x - c) * S, (s.z - c) * S, (s.x1 + c) * S, (s.z1 + c) * S]); } for (const s of L.li) keep.push([(s.x - 5) * S, (s.z - 5) * S, (s.x1 + 5) * S, (s.z1 + 5) * S]);
  yield;
  for (const d of P.doors) if (d.l === l) { const x = d.x - P.x0, z = d.z - P.z0, k = d.w / 2 + .7, a = P.small ? 2.4 : 4.2; const X = [x - d.nx * a - Math.abs(d.nz) * k, x + d.nx * 1 + Math.abs(d.nz) * k, x - d.nx * a + Math.abs(d.nz) * k, x + d.nx - Math.abs(d.nz) * k], Z = [z - d.nz * a - Math.abs(d.nx) * k, z + d.nz + Math.abs(d.nx) * k, z - d.nz * a + Math.abs(d.nx) * k, z + d.nz - Math.abs(d.nx) * k]; keep.push([Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]); }
  yield;
  const hits = (q, a, m = 0) => a.some(k => q[0] < k[2] - m && q[2] > k[0] + m && q[1] < k[3] - m && q[3] > k[1] + m);
  yield;
  const foot = (t, x, z, q) => { const [a, b] = SIZE[t], W = q & 1 ? b : a, D = q & 1 ? a : b; return [x - W / 2, z - D / 2, x + W / 2, z + D / 2]; };
  yield;
  const inside = (q, v) => { const e = .05; for (let z = Math.floor((q[1] + e) / S); z <= Math.floor((q[3] - e) / S); z++) for (let x = Math.floor((q[0] + e) / S); x <= Math.floor((q[2] - e) / S); x++) if (x < 0 || z < 0 || x >= w || z >= h || id[z * w + x] !== v) return false; return true; };
  /** put a thing down if there is room. o: v variant, y height, soft: nothing to bump into, over: may stand on something, free: anywhere */
  yield;
  const put = (t, x, z, q = 0, v = HALL, o = {}) => { q = (q % 4 + 4) % 4; const f = foot(t, x, z, q); if (!o.free && (!inside(f, v) || !o.over && (hits(f, keep) || hits(f, box, .03)))) return null; const it = [t, x, z, q, o.v ?? Math.floor(r() * 256), o.y || 0]; items.push(it); if (!o.soft && SIZE[t][2]) { const b = [...f, SIZE[t][2]]; b.it = it; box.push(b); } return it; };
  yield;
  const turn = (q, x, z) => q === 0 ? [x, z] : q === 1 ? [z, -x] : q === 2 ? [-x, -z] : [-z, x];
  yield;
  const seat = (x, z, q, k = {}) => { seats.push({ x, z, yaw: q * Math.PI / 2 + Math.PI, ...k }); return seats[seats.length - 1]; };
  yield;
  const chair = (t, x, z, q, v, k) => put(t, x, z, q, v, k?.soft ? { soft: 1, over: 1 } : {}) && seat(x, z, q, k);
  /** a room seen from its front wall: u runs away from the front, v across it */
  yield;
  const frame = (o, side) => { const x0 = o.q[0] * S, z0 = o.q[1] * S, x1 = o.q[2] * S, z1 = o.q[3] * S, hor = side & 1, U = hor ? x1 - x0 : z1 - z0, V = hor ? z1 - z0 : x1 - x0, F = { U, V, no: o.no, side }; F.p = (u, v) => side === 0 ? [x0 + v, z0 + u] : side === 2 ? [x1 - v, z1 - u] : side === 1 ? [x0 + u, z1 - v] : [x1 - u, z0 + v]; F.put = (t, u, v, q = 0, k) => { const [x, z] = F.p(u, v); return put(t, x, z, side + q, o.no, k); }; F.seat = (u, v, q, k) => { const [x, z] = F.p(u, v); return seat(x, z, side + q, k); }; F.chair = (t, u, v, q, k) => { const [x, z] = F.p(u, v); return chair(t, x, z, side + q, o.no, k); }; return F; };
  yield;
  const big = o => { const m = [], W = o.x1 - o.x0, D = o.z1 - o.z0, Hh = new Int16Array(W + 1); let A = 0, best = [o.x0, o.z0, o.x0 + 1, o.z0 + 1]; for (let z = 0; z < D; z++) { for (let x = 0; x < W; x++) Hh[x] = id[(z + o.z0) * w + x + o.x0] === o.no ? Hh[x] + 1 : 0; Hh[W] = 0; m.length = 0; for (let x = 0; x <= W; x++) { let s = x; while (m.length && m[m.length - 1][1] >= Hh[x]) { const [p, k] = m.pop(); if (k * (x - p) > A) { A = k * (x - p); best = [p + o.x0, z - k + 1 + o.z0, x + o.x0, z + 1 + o.z0]; } s = p; } m.push([s, Hh[x]]); } } return best; };
  /** which side the corridor is on: 0 north, 1 west, 2 south, 3 east (the side whose wall has the door) */
  yield;
  const doorSide = o => { const d = (o.d || [])[0] || room.flatMap(q => q?.d || []).find(d => { const x = d.ax ? d.u : d.v, z = d.ax ? d.v : d.u; return x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1; }); if (!d) return 0; return d.ax ? Math.abs(d.u - o.q[0]) < Math.abs(d.u - o.q[2]) ? 1 : 3 : Math.abs(d.u - o.q[1]) < Math.abs(d.u - o.q[3]) ? 0 : 2; };
  yield;
  const lights = (o, t = 'tube', step = 2.7) => { const x0 = o.q[0] * S, z0 = o.q[1] * S, W = (o.q[2] - o.q[0]) * S, D = (o.q[3] - o.q[1]) * S, a = Math.max(1, Math.round(W / step)), b = Math.max(1, Math.round(D / step)); for (let i = 0; i < a; i++) for (let k = 0; k < b; k++) put(t, x0 + W * (i + .5) / a, z0 + D * (k + .5) / b, W > D ? 1 : 0, o.no, { free: 1, y: L.cei }); };
  yield;
  const wall = (F, t, side, along, k) => F.put(t, side === 0 ? SIZE[t][1] / 2 + .06 : side === 2 ? F.U - SIZE[t][1] / 2 - .06 : along, side === 1 ? SIZE[t][1] / 2 + .06 : side === 3 ? F.V - SIZE[t][1] / 2 - .06 : along, side === 0 ? 2 : side === 2 ? 0 : side === 1 ? 3 : 1, k);

  // ---------------------------------------------------------------- kinds of rooms
  yield;
  const R = {
    class(o, F, busy) {
      const mid = F.V / 2; F.put('stage', .8, mid, 2, { soft: 1, free: 1 }); F.put('board', .07, mid, 2, { soft: 1, free: 1 }); if (F.V > 6.4) F.put('screen', .13, mid + 1.9, 2, { soft: 1, free: 1 }); F.put('lectern', 1.15, mid - 1.7, 0); wall(F, 'ac', 0, .45); if (F.U > 9) F.put('notice', F.U - .05, mid, 0, { soft: 1, free: 1, y: 1.0 }); wall(F, 'bin', 2, .4);
      const cols = Math.max(1, Math.floor((F.V - 1.5) / 1.24)), g = cols > 5 ? 2 : cols > 2 ? 1 : 0, gap = .78, run = cols * 1.24 + g * gap, v0 = (F.V - run) / 2 + .62, rows = Math.floor((F.U - 3.3) / 1.02), sp = [0, Math.ceil(cols / 2), 99], s3 = [Math.floor(cols / 3), Math.ceil(cols * 2 / 3)]; for (let k = 0; k < rows; k++) for (let c = 0; c < cols; c++) { const off = g === 2 ? (c >= s3[0]) + (c >= s3[1]) : g ? c >= sp[1] ? 1 : 0 : 0, u = 3.2 + k * 1.02, v = v0 + c * 1.24 + off * gap; if (F.put('desk', u, v, 0)) for (const e of [-.3, .3]) F.seat(u + .28, v - e, 0, { row: k, cls: o.no, p: busy }); }
      lights(o); for (let i = 1; i < F.U / 3.4; i++) for (const v of F.V > 6 ? [.3, .7] : [.5]) F.put('fan', i * 3.4 - .4, F.V * v, 0, { free: 1, y: L.cei }); o.front = F.p(1.1, mid + .3); o.board = F.p(.1, mid); o.look = F.side; o.busy = busy; if (busy > .4) folk.push({ x: o.front[0], z: o.front[1], yaw: F.side * Math.PI / 2, y: .12, k: 'tutor' });
    },
    pc(o, F) { F.put('screen', .1, F.V / 2, 2, { soft: 1, free: 1 }); F.put('lectern', 1.1, F.V / 2 - 1.4, 0); wall(F, 'ac', 0, .45); const cols = Math.floor((F.V - 1.6) / 1.24), rows = Math.floor((F.U - 3) / 1.5), v0 = (F.V - cols * 1.24 - .7) / 2 + .62; for (let k = 0; k < rows; k++) for (let c = 0; c < cols; c++) { const u = 2.8 + k * 1.5, v = v0 + c * 1.24 + (c >= cols / 2 ? .7 : 0); if (F.put('pcdesk', u, v, 0)) F.chair('ochair', u + .68, v, 0, { p: .35 }); } lights(o); },
    lab(o, F) { const rows = Math.floor((F.U - 2) / 2.6), cols = Math.max(1, Math.floor((F.V - 2.2) / 3.2)); wall(F, 'board', 0, F.V / 2, { soft: 1, free: 1 }); for (let k = 0; k < rows; k++) for (let c = 0; c < cols; c++) { const u = 2.5 + k * 2.6, v = F.V / 2 + (c - (cols - 1) / 2) * 3.2; if (F.put('bench', u, v, 0)) for (const e of [-.8, 0, .8]) { F.chair('stool', u + .95, v + e, 0, { p: .22 }); F.chair('stool', u - .95, v + e, 2, { p: .22 }); } } for (let v = 1; v < F.V - 1; v += 1.75) wall(F, 'hood', 2, v + .5); wall(F, 'cab', 0, .7); lights(o); },
    work(o, F) { for (let u = 1.8; u < F.U - 1.4; u += 2.9) for (let v = 1.6; v < F.V - 1; v += 3.1) F.put(r() < .7 ? 'cnc' : 'bench', u, v, 0); for (let v = .8; v < F.V; v += 1.1) wall(F, 'cab', 2, v); lights(o); if (r() < .7) folk.push({ ...xz(F.p(F.U / 2, .8)), yaw: r() * 6, k: 'student' }); },
    office(o, F) { let k = 0; for (let v = 1.0; v < F.V - .7; v += 1.55) for (let u = 1.5; u < F.U - 1; u += 2.5) if (F.put('odesk', u, v, 0)) { F.chair('ochair', u + .66, v, 0, { p: .4, k: 'tutor' }); k++; } for (let v = .6; v < F.V; v += .95) if (r() < .6) wall(F, 'cab', 2, v); wall(F, 'plant', 0, .4); if (F.U > 6) wall(F, 'sofa', 1, F.U - 1.3); wall(F, 'water', 3, F.U - .6); lights(o); },
    meet(o, F) { F.put('meet', F.U / 2 + .3, F.V / 2, 1); for (let i = -1; i <= 1; i++) { F.chair('ochair', F.U / 2 + .3 + i * 1.1, F.V / 2 - 1.05, 3, { p: .3 }); F.chair('ochair', F.U / 2 + .3 + i * 1.1, F.V / 2 + 1.05, 1, { p: .3 }); } wall(F, 'tv', 0, F.V / 2, { soft: 1, free: 1, y: 1.2 }); wall(F, 'plant', 2, .5); lights(o); },
    dorm(o, F) { // two rows of raised beds with desks below, a balcony door at the end
      const four = F.V >= 2.9, m = Math.min(3, Math.floor((F.U - 1.45) / 2.04)); for (let i = 0; i < m; i++) { const u = 1.45 + 1.02 + i * 2.04; for (const s of four ? [0, 1] : [0]) { const it = F.put('bunk', u, s ? F.V - .55 : .55, s ? 1 : 3); if (it) { const q = F.chair('chair', u + .3, s ? F.V - 1.12 : 1.12, s ? 3 : 1, { p: .28, soft: 1 }); if (q) q.k = 'home'; const [x, z] = F.p(u, s ? F.V - .55 : .55); spots.push({ x, z, r: 1.2, t: 'bed', s: '上床躺平' }); } } } wall(F, 'ward', 1, .75); if (four) wall(F, 'ward', 3, .75); F.put('fan', F.U / 2, F.V / 2, 0, { free: 1, y: L.cei }); F.put('clothes', F.U - .5, F.V / 2, 0, { free: 1, soft: 1, y: Math.min(2.2, L.cei - .1) }); lights(o, 'tube', 4);
    },
    wc(o, F) { for (let v = .6; v < F.V - .45; v += 1.02) wall(F, 'cub', 2, v); wall(F, 'basin', 1, 1.1); if (o.t === 'wc') for (let u = 1; u < F.U - 1.8; u += .65) wall(F, 'urinal', 3, u); lights(o, 'tube', 3); },
    store(o, F) { for (let v = .6; v < F.V - .3; v += 1.05) wall(F, 'cab', 2, v); if (F.U > 3) wall(F, 'parcel', 1, F.U / 2); lights(o, 'tube', 4); lit[o.no] = 0; },
    group(o, F) { F.put('rtable', F.U / 2, F.V / 2, 1); for (const s of [-1, 1]) for (const e of [-.6, .6]) F.chair('chair', F.U / 2 + e, F.V / 2 + s * .9, s < 0 ? 3 : 1, { p: .6 }); wall(F, 'tv', 2, F.V / 2, { soft: 1, free: 1, y: 1.2 }); lights(o); },
    media(o, F) { const mid = F.V / 2; F.put('stage', .9, mid, 2, { soft: 1, free: 1 }); F.put('screen', .1, mid - 1.3, 2, { soft: 1, free: 1 }); F.put('screen', .1, mid + 1.3, 2, { soft: 1, free: 1 }); F.put('lectern', 1.2, mid - 3.2, 0); for (let u = 3.6; u < F.U - 1; u += 1.05) for (let v = 1.7; v < F.V - 1.4; v += 1.7) { if (Math.abs(v - mid) < .7) continue; if (F.put('seat3', u, v, 0)) for (const e of [-.54, 0, .54]) F.seat(u + .05, v + e, 0, { p: .3 }); } lights(o); },
    kitchen(o, F) { for (let u = 1; u < F.U - .8; u += 1.9) { wall(F, 'stove', 3, u); if (F.V > 4) F.put('stove', u, F.V / 2 - .3, 1); } wall(F, 'fridge', 2, F.V / 2); lights(o); for (let i = 0; i < 2; i++) folk.push({ ...xz(F.p(1.2 + i * 2.5, F.V - 1.5)), yaw: r() * 6, k: 'auntie' }); },
    change(o, F) { for (let u = .7; u < F.U; u += 1.02) { wall(F, 'locker', 1, u); wall(F, 'locker', 3, u); } for (let u = 1.6; u < F.U - 1; u += 2) F.put('sit', u, F.V / 2, 1); lights(o); },
    duty(o, F) { F.put('odesk', 1.4, F.V / 2, 0); F.chair('ochair', 2.05, F.V / 2, 0, { p: .9, k: 'guard' }); wall(F, 'bed', 2, F.V / 2 - .2); wall(F, 'cab', 1, F.U - .8); wall(F, 'tv', 0, F.V / 2, { soft: 1, free: 1, y: 1.4 }); lights(o); },
    act(o, F) { F.put('bbtable', F.U / 2, F.V / 2, 1); wall(F, 'sofa', 2, F.V / 2); wall(F, 'tv', 0, F.V / 2, { soft: 1, free: 1, y: 1.2 }); wall(F, 'vend', 1, F.U - .7); lights(o); },
    laundry(o, F) { for (let v = .6; v < F.V - .4; v += .75) wall(F, 'copier', 2, v); wall(F, 'basin', 1, 1.1); F.put('sit', F.U / 2, F.V / 2, 1); lights(o); },
  }; R.self = (o, F) => R.class(o, F, .16); R.wcf = R.wc; const xz = ([x, z]) => ({ x, z });

  // ---- choose what each room is
  yield;
  const free = room.filter(o => o && !o.t && o.a); const near = o => { let d = 1e9; for (const s of L.sh) d = Math.min(d, Math.hypot((o.x0 + o.x1 - s.x - s.x1) / 2, (o.z0 + o.z1 - s.z - s.z1) / 2)); return d; };
  yield;
  if (!P.open && !P.small) {
    const wcs = free.filter(o => o.a >= 24 && o.a <= (kind === 'dorm' ? 130 : 220)).sort((a, b) => near(a) + a.a * .1 - near(b) - b.a * .1); if (wcs.length > 3) { wcs[0].t = 'wc'; wcs[1].t = 'wcf'; if (kind === 'dorm') { wcs[1].t = 'wc'; if (l === 0) { wcs[2].t = 'duty'; if (wcs[3]) wcs[3].t = 'laundry'; } else if (l % 3 === 2) wcs[2].t = 'act'; } }
    for (const o of free) { if (o.t) continue; const m = o.a * S * S, D = Math.min(o.x1 - o.x0, o.z1 - o.z0) * S; const lone = !(o.d || []).length; if (m < 9 || D < 2.4 || lone && m < 20) { o.t = 'store'; continue; }
      o.t = kind === 'dorm' ? m > 46 ? 'act' : 'dorm' : kind === 'teach' ? m > 40 ? r() < .74 ? 'class' : 'self' : m > 24 ? pick(['office', 'meet', 'office']) : 'office' : kind === 'lab' ? m > 34 ? pick(['lab', 'lab', 'pc', 'work', 'class']) : 'office' : kind === 'college' ? m > 60 ? pick(['class', 'pc', 'lab', 'meet']) : pick(['office', 'office', 'meet']) : kind === 'service' ? pick(['office', 'store', 'act', 'meet']) : kind === 'stand' ? pick(['change', 'store', 'act', 'office']) : m > 26 ? pick(['office', 'office', 'meet']) : 'office'; if (kind === 'lab' && l === 0 && m > 60) o.t = 'work'; }
  }
  yield;
  for (const [i, o] of room.entries()) { if (i % 8 === 7) yield; if (!o || !o.a || ['stair', 'lift', 'hall', 'void'].includes(o.t)) continue; o.q = big(o); const ds = doorSide(o), W = o.q[2] - o.q[0], D = o.q[3] - o.q[1]; if (Math.min(W, D) < 4) continue; let side = ds;
    if (['class', 'self', 'pc', 'media'].includes(o.t)) { side = W >= D ? 1 : 0; const d = (o.d || [])[0]; if (d) { const v = d.ax ? d.u : d.v, m = d.ax ? d.u : 0; if (W >= D && !d.ax) side = v < (o.q[0] + o.q[2]) / 2 ? 1 : 3; if (W < D && d.ax) side = d.v < (o.q[1] + o.q[3]) / 2 ? 0 : 2; if (W >= D && d.ax) side = Math.abs(d.u - o.q[0]) < 3 ? 1 : 3; if (W < D && !d.ax) side = Math.abs(d.u - o.q[1]) < 3 ? 0 : 2; } if (Math.min(W, D) < 8) { o.t = 'office'; side = ds; } }
    if (o.t === 'class') R.class(o, frame(o, side), r() < .5 ? .8 : r() < .5 ? .3 : 0); else R[o.t]?.(o, frame(o, side)); if (['class', 'office', 'meet', 'lab', 'pc'].includes(o.t) && r() < .2 && !seats.some(s => s.cls === o.no && s.p > .4)) lit[o.no] = 0; }

  // ---------------------------------------------------------------- halls and corridors
  yield;
  const X = L.wx, Z = L.wz, dist = new Uint8Array(n).fill(255), q = []; for (let i = 0; i < n; i++) if (id[i] === HALL) { const x = i % w; if (!x || x === w - 1 || i < w || i >= n - w || id[i - 1] !== HALL || id[i + 1] !== HALL || id[i - w] !== HALL || id[i + w] !== HALL) { dist[i] = 0; q.push(i); } } for (let a = 0; a < q.length; a++) { const i = q[a]; for (const j of [i - 1, i + 1, i - w, i + w]) if (id[j] === HALL && dist[j] === 255) { dist[j] = Math.min(250, dist[i] + 1); q.push(j); } } L.dist = dist;
  yield;
  const dT = (x, z) => { const i = Math.floor(z / S) * w + Math.floor(x / S); return id[i] === HALL ? dist[i] * S : -1; };
  yield;
  let bx0 = w, bx1 = 0, bz0 = h, bz1 = 0; for (const i of q) { const x = i % w, z = i / w | 0; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x + 1); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z + 1); } const [X0, X1, Z0, Z1] = [bx0 * S, bx1 * S, bz0 * S, bz1 * S], cxm = (X0 + X1) / 2, czm = (Z0 + Z1) / 2;
  // columns on the building's own grid
  yield;
  if (P.open && kind !== 'gym' && kind !== 'pool') { const b = P.b; for (let j = 0; j <= b.ny; j++) for (let i = 0; i <= b.nx; i++) { const x = b.x0 + b.cx * i - P.x0, z = -(b.y0 + b.cy * j) - P.z0; if (dT(x, z) > 2.2) put('col', x, z, 0, HALL, { v: 0 }); } }
  /** hang things on the walls of the hall. Every run of wall is offered to f(x, z, quarter turn, length) */
  yield;
  const walls = f => { for (const [E, ax] of [[X, 1], [Z, 0]]) for (let u = 1; u < (ax ? w : h); u++) for (const s of [0, 1]) { let a = -1; for (let v = 0; v <= (ax ? h : w); v++) { const i = v < (ax ? h : w) ? ax ? v * w + u : u * w + v : -1, st = ax ? 1 : w, me = i < 0 ? 0 : id[s ? i : i - st], ot = i < 0 ? 0 : id[s ? i - st : i], ok = i >= 0 && me === HALL && ot !== HALL && (E[i] === 1 || E[i] === 5 || (!E[i] && !ot && L.m[s ? i - st : i] === 2)); if (ok && a < 0) a = v; if (!ok && a >= 0) { if (v - a >= 3) f(ax ? u * S : (a + v) / 2 * S, ax ? (a + v) / 2 * S : u * S, ax ? s ? 1 : 3 : s ? 2 : 0, (v - a) * S, a * S, v * S, ax, s); a = -1; } } } };
  yield;
  const hang = (t, u, v, ax, s, o) => { const k = SIZE[t][1] / 2 + .04, e = s ? k : -k; return put(t, ax ? u + e : v, ax ? v : u + e, ax ? s ? 3 : 1 : s ? 2 : 0, HALL, o); };
  yield;
  const lamps = (step, t = 'panel') => { for (let x = X0 + step / 2; x < X1; x += step) for (let z = Z0 + step / 2; z < Z1; z += step) if (dT(x, z) >= .5) put(t, x, z, 0, HALL, { free: 1, y: L.cei }); };

  yield;
  if (!P.open && !P.small) {
    let c = ri(0, 3), last = []; walls((x, z, rot, len, a, e, ax, s) => { const u = ax ? x : z; for (let v = a + 1; v < e - .9; v += 3.6) { const p = ax ? [u, v] : [v, u]; if (last.some(g => Math.hypot(g[0] - p[0], g[1] - p[1]) < 4.2)) continue; const t = ['notice', 'hydrant', 'notice', kind === 'dorm' ? 'bin' : 'sit', 'press', 'plant', 'notice', kind === 'dorm' ? 'water' : 'bin'][c++ % 8]; const o = t === 'notice' ? { soft: 1, y: 1.05 } : t === 'press' ? { soft: 1, y: 1.3 } : {}; if (hang(t, u, v, ax, s, o)) last.push(p); } });
    if (l === 0) { const d = P.doors[0]; if (d) { const px = d.x - P.x0 - d.nx * 5.5, pz = d.z - P.z0 - d.nz * 5.5; if (kind === 'dorm') { for (const e of [2.2, -2.2, 3.2, -3.2]) { const x = d.x - P.x0 - d.nx * 3 + d.nz * e, z = d.z - P.z0 - d.nz * 3 + d.nx * e; if (put('kiosk', x, z, 0)) break; } folk.push({ x: px + d.nz * 1.2, z: pz + d.nx * 1.2, yaw: Math.atan2(d.nx, d.nz), k: 'auntie' }); } } }
    const cor = []; for (let i = 0; i < n; i++) if (id[i] === HALL && dist[i] >= 1) cor.push(i); const step = 3.2; const done = []; for (const i of cor) { const x = (i % w + .5) * S, z = ((i / w | 0) + .5) * S; if (dist[i] < Math.max(dist[i - 1], dist[i + 1], dist[i - w], dist[i + w]) && dist[i] < 4) continue; if (done.some(g => Math.hypot(g[0] - x, g[1] - z) < step)) continue; done.push([x, z]); put('tube', x, z, id[i - 6] === HALL && id[i + 6] === HALL ? 1 : 0, HALL, { free: 1, y: L.cei }); }
  }
  yield;
  if (P.small) { const o = { no: HALL, q: big(room[HALL]) }; o.q = big({ ...room[HALL], no: HALL }); o.no = HALL; const d = P.doors.find(d => d.l === l) || P.doors[0]; let side = 0; if (d && l === d.l) side = Math.abs(d.nx) > Math.abs(d.nz) ? d.nx < 0 ? 1 : 3 : d.nz < 0 ? 0 : 2; const F = frame(o, side), t = L.shop = l === 0 ? smallName(P.b.id) : pick(['仓库', '办公室', '自习室']); lights(o);
    if (t === '便利店' || t === '水果店' || t === '文具店' || t === '眼镜店') { for (let u = 3; u < F.U - 1.4; u += 2.1) for (let v = 1.7; v < F.V - 1.2; v += 2.45) F.put('gond', u, v, 0, { v: t === '水果店' ? 200 : ri(0, 150) }); for (let v = 1.1; v < F.V; v += 1.85) wall(F, 'fridge', 2, v); F.put('till', 1.9, F.V - 1.3, 1); folk.push({ ...xz(F.p(2, F.V - .5)), yaw: 0, k: 'auntie' }); }
    else if (t === '快递站') { for (let u = 2.6; u < F.U - .8; u += 1.5) for (let v = 1.2; v < F.V - 1; v += 2.05) F.put('parcel', u, v, 0); F.put('till', 1.5, F.V - 1.3, 1); folk.push({ ...xz(F.p(1.6, F.V - .5)), yaw: 0, k: 'courier' }); spots.push({ ...xz(F.p(1.6, F.V - 1.3)), r: 2, t: 'parcel', s: '取快递' }); }
    else if (t === '打印店') { for (let v = 1; v < F.V - 1; v += 1.1) wall(F, 'copier', 2, v); for (let u = 2.6; u < F.U - 1.8; u += 1.7) if (F.put('pcdesk', u, 1.4, 0)) F.chair('ochair', u + .66, 1.4, 0, { p: .5 }); F.put('till', 1.6, F.V - 1.3, 1); folk.push({ ...xz(F.p(1.8, F.V - .5)), yaw: 0, k: 'student' }); }
    else if (t === '理发店') { for (let u = 1.6; u < F.U - 1; u += 1.7) if (F.put('barber', u, .95, 1)) { F.seat(u, 1.05, 1, { p: .5 }); } wall(F, 'sofa', 3, F.U / 2); folk.push({ ...xz(F.p(F.U / 2, 2)), yaw: 0, k: 'student' }); }
    else if (t === '热干面馆' || t === '奶茶店') { for (let v = 1.7; v < F.V - 1.3; v += 3.05) wall(F, 'stall', 2, v, { v: 1 }); for (let u = 2.4; u < F.U - 3; u += 2.2) for (let v = 1.3; v < F.V - .8; v += 1.9) table4(...F.p(u, v), side); folk.push({ ...xz(F.p(F.U - .55, F.V / 2)), yaw: side * Math.PI / 2 + Math.PI, k: 'auntie' }); spots.push({ ...xz(F.p(F.U - 1.6, F.V / 2)), r: 2.4, t: 'food', s: t === '奶茶店' ? '来杯奶茶' : '来碗热干面' }); }
    else if (t === '自习室') R.self(o, F); else if (t === '仓库') { for (let u = 1; u < F.U; u += 1.6) for (let v = 1.3; v < F.V - .6; v += 2.1) F.put('parcel', u, v, 0); } else R.office(o, F); }
  function table4(x, z, q, v = HALL) { if (!put('table4', x, z, q, v)) return; for (const [a, b, e] of [[-.3, .58, 0], [.3, .58, 0], [-.3, -.58, 2], [.3, -.58, 2]]) { const [i, j] = turn(q, a, b); seat(x + i, z + j, q + e, { p: P.b.id === 74 ? .5 : .42, eat: 1 }); } }

  yield;
  if (kind === 'canteen') { // stalls along the longest walls, tables between
    const ST = []; walls((x, z, rot, len, a, e, ax, s) => { if (len > 7) ST.push([len, ax ? x : z, a, e, ax, s]); }); ST.sort((p, q) => q[0] - p[0]); const outer = []; { // the outer wall counts as well
      for (const [side, len] of [[0, X1 - X0], [2, X1 - X0], [1, Z1 - Z0], [3, Z1 - Z0]]) outer.push([len, side]); outer.sort((a, b) => b[0] - a[0]); } let made = 0; const dn = P.doors.filter(d => d.l === l); for (const [len, side] of outer) { if (made > 13) break; if (dn.some(d => (side === 0 && d.nz < -.7) || (side === 2 && d.nz > .7) || (side === 1 && d.nx < -.7) || (side === 3 && d.nx > .7)) && made === 0 && outer.length > 1 && side !== outer[outer.length - 1][1] && dn.length < 3) continue; for (let v = 3; v < len - 2.6; v += 3.06) { const x = side === 1 ? X0 + 2.1 : side === 3 ? X1 - 2.1 : X0 + v, z = side === 0 ? Z0 + 2.1 : side === 2 ? Z1 - 2.1 : Z0 + v; if (put('stall', x, z, side === 0 ? 2 : side === 2 ? 0 : side === 1 ? 3 : 1, HALL, { v: made })) { const [i, j] = turn(side === 0 ? 2 : side === 2 ? 0 : side === 1 ? 3 : 1, 0, 1.05), [i2, j2] = turn(side === 0 ? 2 : side === 2 ? 0 : side === 1 ? 3 : 1, 0, -1.2); if (made % 2 === 0) folk.push({ x: x + i, z: z + j, yaw: Math.atan2(-i, -j), k: 'auntie' }); spots.push({ x: x + i2, z: z + j2, r: 1.7, t: 'food', s: '打饭：' + ['热干面', '藕汤排骨', '三鲜豆皮', '牛肉粉', '蒜香排骨', '麻辣香锅', '红烧武昌鱼', '蒸笼格格', '面窝豆浆', '糊汤粉', '盖浇饭', '炸藕圆', '水饺', '小炒黄牛肉'][made % 14] }); if (made % 3 === 0) for (let k = 0; k < ri(1, 4); k++) { const [a, b] = turn(side === 0 ? 2 : side === 2 ? 0 : side === 1 ? 3 : 1, 0, -1.5 - k * .8); folk.push({ x: x + a, z: z + b, yaw: Math.atan2(-i2, -j2) + 0, k: 'student', bowl: 1 }); } made++; } } }
    for (let x = X0 + 2.2; x < X1 - 1; x += 2.15) for (let z = Z0 + 5.4; z < Z1 - 1; z += 2.15) { if (Math.floor((x - X0) / 8.6) !== Math.floor((x - X0 + 1.5) / 8.6) || dT(x, z) < 1.2) continue; table4(x, z, 0); } lamps(3.6); for (const o of [[2, 2], [-3, 2]]) put('vend', o[0] > 0 ? X0 + o[0] : X1 + o[0], Z0 + .6, 2); walls((x, z, rot, len, a, e, ax, s) => { if (len > 2.4 && r() < .4) hang('tv', ax ? x : z, (a + e) / 2, ax, s, { soft: 1, y: 2.2 }); }); }
  yield;
  if (kind === 'lib') { lamps(3.4); const spotsW = l === 1;
    if (l === 1) { const d = P.doors.find(d => d.l === 1); if (d) { const gx = d.x - P.x0, gz = d.z - P.z0; for (let k = -4; k <= 4; k++) put('gate', gx + k * .95 + .47, gz - d.nz * 8.5, 0, HALL, { v: k }); put('front', gx - 8, gz - d.nz * 9.5, 3); put('front', gx + 8, gz - d.nz * 9.5, 1); folk.push({ x: gx + 8.9, z: gz - d.nz * 9.5, yaw: -Math.PI / 2, k: 'guard' }, { x: gx - 8.9, z: gz - d.nz * 9.5, yaw: Math.PI / 2, k: 'tutor' }); for (const k of [-3, -2, 2, 3]) put('kiosk', gx + k * 1.6, gz - d.nz * 11.5, 0); for (const k of [-1, 1]) { put('sofa', gx + k * 5, gz - d.nz * 15, d.nz < 0 ? 2 : 0); put('tea', gx + k * 5, gz - d.nz * 16.4, 0); put('sofa', gx + k * 5, gz - d.nz * 17.8, d.nz < 0 ? 0 : 2); } } }
    const md = l === 1 && P.doors.find(d => d.l === 1), y1 = md && md.nz > 0 ? 22 : 0, y0 = l === 1 && !y1 ? 22 : 0, lane = (x, z) => P.doors.some(d => { const u = (d.z - P.z0 - z) * d.nz; return d.l === l && Math.abs(d.nz) > .7 && Math.abs(x - d.x + P.x0) < 2.7 && u > -1 && u < 9; });      // an open hall behind the main entrance, and a way in from every other door
    for (let x = X0 + 2.6; x < X1 - 1.5; x += 3.6) for (let z = Z0 + 2.4 + y0; z < Z1 - 1.5 - y1; z += 3.1) { const D = dT(x, z); if (D < 1.3 || D > 7.2 || lane(x, z)) continue; if (put('rtable', x, z, 0)) for (const e of [-.78, 0, .78]) { chair('chair', x + e, z + .9, 0, HALL, { p: .62, lib: 1 }); chair('chair', x + e, z - .9, 2, HALL, { p: .62, lib: 1 }); } }
    for (let z = Z0 + 9 + y0; z < Z1 - 8 - y1; z += 1.72) for (let x = X0 + 10; x < X1 - 9; x += 4.02) { if (Math.floor((x - X0) / 16.1) !== Math.floor((x - X0 + 4) / 16.1)) continue; const D = dT(x, z); if (D < 8 || dT(x - 2, z) < 7 || dT(x + 2, z) < 7) continue; put('shelf4', x, z, 0); } walls((x, z, rot, len, a, e, ax, s) => { if (len > 2.4) hang(pick(['press', 'notice', 'plant', 'water']), ax ? x : z, (a + e) / 2, ax, s, { soft: 1, y: 1.1 }); }); }
  yield;
  if (kind === 'market') { lamps(3.4); for (let x = X0 + 4; x < X1 - 2; x += 2.5) for (let z = Z0 + 4; z < Z1 - 5; z += 2.25) { if (dT(x, z) < 1.6 || Math.floor((x - X0) / 10) !== Math.floor((x - X0 + 1.6) / 10)) continue; put('gond', x, z, 0); } const d = P.doors[0]; if (d && l === 0) for (let k = -2; k <= 2; k++) { const x = d.x - P.x0 - d.nx * 5.6 + (Math.abs(d.nz) > .7 ? k * 1.9 : 0), z = d.z - P.z0 - d.nz * 5.6 + (Math.abs(d.nx) > .7 ? k * 1.9 : 0); if (put('till', x, z, Math.abs(d.nx) > .7 ? 0 : 1) && k % 2 === 0) folk.push({ x: x + .1, z: z + (Math.abs(d.nx) > .7 ? .7 : 0), yaw: 0, k: 'auntie' }); } walls((x, z, rot, len, a, e, ax, s) => { for (let v = a + 1; v < e - 1; v += 1.86) hang('fridge', ax ? x : z, v, ax, s); }); for (let i = 0; i < 14; i++) folk.push({ x: X0 + r() * (X1 - X0), z: Z0 + r() * (Z1 - Z0), yaw: r() * 6, k: 'student', chk: 1 }); }
  yield;
  if (kind === 'power') { lamps(5, 'tube'); for (let x = X0 + 3; x < X1 - 2; x += 4.2) for (let z = Z0 + 3; z < Z1 - 2; z += 4) if (dT(x, z) > 1.4) put('trans', x, z, 0); walls((x, z, rot, len, a, e, ax, s) => { for (let v = a + .6; v < e - .5; v += 1.0) hang('cab', ax ? x : z, v, ax, s); }); }
  yield;
  if (kind === 'gym') { lamps(7); const c = [cxm, czm + 4]; L.court = [[c[0], c[1], 28, 15]]; put('hoop', c[0] - 13.6, c[1], 3, HALL, { over: 1 }); put('hoop', c[0] + 13.6, c[1], 1, HALL, { over: 1 }); for (const s of [-1, 1]) for (let k = 0; k < 2; k++) for (let i = -3; i <= 3; i++) if (put('bleach', c[0] + i * 6.05, c[1] + s * (12.4 + k * 3.45), s < 0 ? 2 : 0, HALL, { y: k * 1.35 })) for (let m = 0; m < 3; m++) for (let j = -2; j <= 2; j++) if (r() < .5) { const z = c[1] + s * (12.4 + k * 3.45 + (m - 1) * 1.05); seats.push({ x: c[0] + i * 6.05 + j * 1.05, z, yaw: s < 0 ? 0 : Math.PI, p: .5, y: k * 1.35 + .45 + m * .45, no: 1 }); }
    for (let i = 0; i < 6; i++) for (const zz of [Z0 + 9, Z1 - 9]) { const x = X0 + 12 + i * 15; if (dT(x, zz) > 6.6 && !hits([x - 4, zz - 7, x + 4, zz + 7], box)) { put('net', x, zz, 0); L.court.push([x, zz, 6.1, 13.4, 1]); folk.push({ x: x + 1, z: zz - 4, yaw: 0, k: 'sport' }, { x: x - 1, z: zz + 4, yaw: Math.PI, k: 'sport' }); } } for (let i = 0; i < 9; i++) folk.push({ x: c[0] + (r() - .5) * 22, z: c[1] + (r() - .5) * 12, yaw: r() * 6, k: 'sport' }); }
  yield;
  if (kind === 'pool') { lamps(7); const W = Math.min(50, X1 - X0 - 24), D = Math.min(25, Z1 - Z0 - 26); L.pool = [cxm - W / 2, czm - D / 2, cxm + W / 2, czm + D / 2]; box.push([...L.pool, .1]); for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) if (put('bleach', cxm + i * 6.05, czm + s * (D / 2 + 7.5), s < 0 ? 2 : 0)) for (let j = -2; j <= 2; j++) if (r() < .3) seats.push({ x: cxm + i * 6.05 + j, z: czm + s * (D / 2 + 7.5), yaw: s < 0 ? 0 : Math.PI, p: .4, y: .9, no: 1 }); for (let i = 0; i < 5; i++) folk.push({ x: cxm - W / 2 + 4 + i * 9, z: czm - D / 2 - 1.8, yaw: r() * 6, k: 'sport' }); }

  yield;
  { const D = room.flatMap(o => (o?.d || []).map(d => { const a = d.v * S, e = (d.v + d.n) * S, u = d.u * S; return d.ax ? [u - .3, a, u + .3, e] : [a, u - .3, e, u + .3]; })); for (let i = items.length; i--;) { const it = items[i]; if (it[5] > .5 && it[5] < 2.1 && hits(foot(it[0], it[1], it[2], it[3]), D)) items.splice(i, 1); } } // nothing hangs in a doorway
  yield;
  for (const s of L.sh) { const u = s.s > 0 ? s.ax ? s.z : s.x : s.ax ? s.z1 : s.x1, m = (s.ax ? s.x + s.x1 : s.z + s.z1) / 2 * S, y = Math.min(2.45, L.cei - .32); if (!s.side) put('exit', s.ax ? m : u * S - s.s * .12, s.ax ? u * S - s.s * .12 : m, s.ax ? s.s > 0 ? 0 : 2 : s.s > 0 ? 1 : 3, HALL, { free: 1, y }); }
  yield;
  for (const d of P.doors) if (d.l === l) put('exit', d.x - P.x0 - d.nx * (d.d + .2), d.z - P.z0 - d.nz * (d.d + .2), Math.abs(d.nx) > Math.abs(d.nz) ? d.nx > 0 ? 1 : 3 : d.nz > 0 ? 0 : 2, HALL, { free: 1, y: Math.min(2.72, L.cei - .3) });
  yield;
  for (const s of L.li) for (const k of s.two ? [.27, .73] : [.5]) { const e = .1, m = s.ax ? (s.x + (s.x1 - s.x) * k) * S : (s.z + (s.z1 - s.z) * k) * S, u = s.s > 0 ? (s.ax ? s.z : s.x) * S - e : (s.ax ? s.z1 : s.x1) * S + e; put('liftd', s.ax ? m : u, s.ax ? u : m, s.ax ? s.s > 0 ? 0 : 2 : s.s > 0 ? 1 : 3, HALL, { free: 1, v: l }); }
  // ---- lifts: a call plate on every storey
  yield;
  for (const s of L.li) { const e = 1.3, x = s.ax ? (s.x + s.x1) / 2 * S : s.s > 0 ? s.x * S - e : s.x1 * S + e, z = s.ax ? s.s > 0 ? s.z * S - e : s.z1 * S + e : (s.z + s.z1) / 2 * S; spots.push({ x, z, r: s.two ? 2.3 : 1.7, t: 'lift', s: '乘电梯', li: s }); }
  yield;
  for (const s of seats) { if (s.p === undefined) s.p = .3; s.no = at(s.x, s.z) || HALL; } for (const f of folk) f.no = at(f.x, f.z); for (const it of items) if (it[0] === 'water') spots.push({ x: it[1], z: it[2], r: 1.4, t: 'water', s: '接热水' }); else if (it[0] === 'vend') spots.push({ x: it[1], z: it[2], r: 1.7, t: 'vend', s: '买瓶汽水' });
  yield;
  yield* makeWay(P, L); for (const f of folk) if (f.k === 'student' && f.chk && at(f.x, f.z) !== HALL) f.x = -1; L.folk = folk.filter(f => f.x > 0 && !box.some(b => f.x > b[0] - .2 && f.x < b[2] + .2 && f.z > b[1] - .2 && f.z < b[3] + .2));
  yield;
  yield* live_(P, L, { put, foot, hits, keep, inside, at, turn, walls, hang }); return L;
}

/** daylight from the windows and light from the lamps, as a small picture of the storey */
/** nothing may bar a door: take away what stands nearest to it until one can walk into the room */
function* makeWay(P, L) {
  const { w } = P, { id, room, box, items, seats } = L, C = .125, K = 4, by = new Map(); for (const b of box) { const v = id[Math.floor((b[1] + b[3]) / 2 / S) * w + Math.floor((b[0] + b[2]) / 2 / S)]; if (v > HALL && b.it) { let a = by.get(v); if (!a) by.set(v, a = []); a.push(b); } }
  const all = new Map(); for (const o of room) for (const d of o?.d || []) { const i = d.ax ? d.v * w + d.u : d.u * w + d.v; for (const v of [id[i], id[i - (d.ax ? 1 : w)]]) if (v > HALL) { let a = all.get(v); if (!a) all.set(v, a = []); if (!a.includes(d)) a.push(d); } }
  for (const [v, B] of by) {
    yield;
    const o = room[v], ds = all.get(v) || [], d = ds[0]; if (!d || o.t === 'stair' || o.t === 'lift') continue; const X0 = o.x0, Z0 = o.z0, W = (o.x1 - o.x0) * K, H = (o.z1 - o.z0) * K; if (W * H > 60000) continue; const at = ds.map(d => { const u = d.u * S, m = (d.v + d.n / 2) * S; return d.ax ? [u, m, d] : [m, u, d]; }), [dx, dz] = at[0];
    for (let turn = 0; turn < 14; turn++) {
      const G = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (id[(Z0 + (j / K | 0)) * w + X0 + (i / K | 0)] === v) G[j * W + i] = 1; const E = G.slice(), way = new Uint8Array(W * H); for (const [a, b, d] of at) { const r = d.n * S / 2 - .2, rx = d.ax ? .5 : r, rz = d.ax ? r : .5; for (let j = Math.max(0, Math.floor((b - rz - Z0 * S) / C)); j < Math.min(H, (b + rz - Z0 * S) / C); j++) for (let i = Math.max(0, Math.floor((a - rx - X0 * S) / C)); i < Math.min(W, (a + rx - X0 * S) / C); i++) if (Math.abs(X0 * S + (i + .5) * C - a) < rx && Math.abs(Z0 * S + (j + .5) * C - b) < rz) way[j * W + i] = 1; } for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { if (!E[j * W + i] || way[j * W + i]) continue; if (i < 2 || j < 2 || i > W - 3 || j > H - 3 || !E[j * W + i - 2] || !E[j * W + i + 2] || !E[(j - 2) * W + i] || !E[(j + 2) * W + i]) G[j * W + i] = 0; }
      let all = 0; for (const b of B) { const i0 = Math.max(0, Math.ceil((b[0] - .27 - X0 * S) / C - .5)), i1 = Math.min(W - 1, Math.floor((b[2] + .27 - X0 * S) / C - .5)), j0 = Math.max(0, Math.ceil((b[1] - .27 - Z0 * S) / C - .5)), j1 = Math.min(H - 1, Math.floor((b[3] + .27 - Z0 * S) / C - .5)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (G[j * W + i]) G[j * W + i] = 8; } for (const g of G) if (g === 1) all++;
      const q = []; for (let j = Math.max(0, Math.floor((dz - .6 - Z0 * S) / C)); j < Math.min(H, (dz + .6 - Z0 * S) / C); j++) for (let i = Math.max(0, Math.floor((dx - .6 - X0 * S) / C)); i < Math.min(W, (dx + .6 - X0 * S) / C); i++) if (G[j * W + i] === 1 && Math.hypot(X0 * S + (i + .5) * C - dx, Z0 * S + (j + .5) * C - dz) < .55) { G[j * W + i] = 2; q.push(j * W + i); } for (let a = 0; a < q.length; a++) { const i = q[a], x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < G.length && G[j] === 1) { G[j] = 2; q.push(j); } }
      const met = ([a, b]) => { for (let j = Math.max(0, Math.floor((b - .5 - Z0 * S) / C)); j < Math.min(H, (b + .5 - Z0 * S) / C); j++) for (let i = Math.max(0, Math.floor((a - .5 - X0 * S) / C)); i < Math.min(W, (a + .5 - X0 * S) / C); i++) if (G[j * W + i] === 2) return true; return false; }, bad = at.find(p => !met(p)); if (!bad && q.length * C * C > .45 * Math.min(4, all * C * C + .01) && q.length > .3 * all || !B.length) break; const out = new Set();
      if (bad && q.length) { // the way through the fewest things
        const D = new Uint8Array(W * H).fill(255), pv = new Int32Array(W * H).fill(-1); let now = q.slice(), end = -1; for (const c of now) D[c] = 0; for (let c = 0; now.length && end < 0 && c < 12; c++) { const next = []; for (let a = 0; a < now.length; a++) { const i = now[a], x = i % W; if (D[i] !== c) continue; if (Math.hypot(X0 * S + (x + .5) * C - bad[0], Z0 * S + ((i / W | 0) + .5) * C - bad[1]) < .5) { end = i; break; } for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) { if (j < 0 || j >= G.length || !G[j]) continue; const e = c + (G[j] === 8 && G[i] !== 8 ? 1 : 0); if (e < D[j]) { D[j] = e; pv[j] = i; (e > c ? next : now).push(j); } } } now = next; }
        for (let i = end; i >= 0; i = pv[i]) if (G[i] === 8) { const x = X0 * S + (i % W + .5) * C, z = Z0 * S + ((i / W | 0) + .5) * C; for (const b of B) if (x > b[0] - .28 && x < b[2] + .28 && z > b[1] - .28 && z < b[3] + .28) out.add(b); } }
      if (!out.size) { let m = 1e9, k = null; for (const b of B) { const t = Math.hypot(Math.max(b[0] - dx, 0, dx - b[2]), Math.max(b[1] - dz, 0, dz - b[3])); if (t < m) { m = t; k = b; } } out.add(k); }
      for (const b of out) { const k = B.indexOf(b), on = (x, z) => x > b[0] - .02 && x < b[2] + .02 && z > b[1] - .02 && z < b[3] + .02; B.splice(k, 1); box.splice(box.indexOf(b), 1); for (let i = items.length - 1; i >= 0; i--) if (items[i] === b.it || (on(items[i][1], items[i][2]) && items[i][5] < 1.6 && items[i][5] > 0)) items.splice(i, 1); for (let i = seats.length - 1; i >= 0; i--) if (on(seats[i].x, seats[i].z)) seats.splice(i, 1); }
    }
  }
}
export const light = (P, L) => whole(L, 'light', () => light_(P, L));
export function* light_(P, L) {
  const { w, h } = P, n = w * h, { id, wx, wz, m, lit } = L, d = new Float32Array(n).fill(1e9), q = []; for (let i = 0; i < n; i++) if (id[i]) { const x = i % w; for (const [j, ok, e] of [[i - 1, x > 0, wx[i]], [i + 1, x < w - 1, wx[i + 1]], [i - w, i >= w, wz[i]], [i + w, i < n - w, wz[i + w]]]) if (ok && m[j] === 3 && !id[j]) { d[i] = 0; q.push(i); break; } }
  yield;
  for (let a = 0; a < q.length && a < n * 4; a++) { const i = q[a], x = i % w, D = d[i] + 1; if (D > 34) continue; for (const [j, ok, e] of [[i - 1, x > 0, wx[i]], [i + 1, x < w - 1, wx[i + 1]], [i - w, i >= w, wz[i]], [i + w, i < n - w, wz[i + w]]]) if (ok && id[j] && (!e || e === 4 || e === 3) && d[j] > D + (e === 3 ? 6 : 0)) { d[j] = D + (e === 3 ? 6 : 0); q.push(j); } }
  yield;
  let D = new Float32Array(n), A = new Float32Array(n); for (let i = 0; i < n; i++) { D[i] = id[i] ? Math.exp(-d[i] / 8) : 0; A[i] = id[i] ? 1 : 0; } const G = new Uint8Array(n * 4); for (let z = 0; z < h; z++) { if (z % 24 === 23) yield; for (let x = 0; x < w; x++) { const i = z * w + x; let s = 0, c = 0, k = 0, v = id[i], u = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const X = x + a, Z = z + b; if (X < 0 || Z < 0 || X >= w || Z >= h) continue; const j = Z * w + X; if (!id[j]) { u++; continue; } if (v && id[j] !== v) { u += .5; continue; } s += D[j]; k += lit[id[j]] ? 1 : .22; c++; } G[i * 4] = c ? 255 * s / c : 0; G[i * 4 + 1] = c ? 255 * k / c : 0; G[i * 4 + 2] = 255 * Math.max(0, 1 - u / 25); G[i * 4 + 3] = id[i] ? 255 : m[i] >= 2 ? 200 : 0; } }
  // carry the light a little way into thick walls and past the outline, so that nothing at the edge goes black
  yield;
  let edge = []; for (let i = 0; i < n; i++) if (G[i * 4 + 1]) edge.push(i); for (let t = 0; t < 5; t++) { const nx = []; for (const i of edge) { const x = i % w; for (const [j, ok] of [[i - 1, x > 0], [i + 1, x < w - 1], [i - w, i >= w], [i + w, i < n - w]]) if (ok && !G[j * 4 + 1]) { G[j * 4] = G[i * 4]; G[j * 4 + 1] = G[i * 4 + 1]; G[j * 4 + 2] = G[i * 4 + 2]; nx.push(j); } } edge = nx; } return G;
}
