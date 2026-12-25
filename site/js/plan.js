// floor plans: corridors, stairs, lifts and rooms, worked out from the real outline of every storey.
// Everything here is plain arithmetic on a half-metre grid, so it can be checked without a screen.
export const S = .5;
const R1 = (s) => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
export const rng = R1;
const un64 = s => { const b = atob(s), o = new Uint8Array(b.length); for (let i = 0; i < o.length; i++) o[i] = b.charCodeAt(i); return o; };
export const bits64 = un64;
export function runs2(s, n) { const b = un64(s), o = new Uint8Array(n); let p = 0; for (let i = 0; i < b.length; i++) { const v = b[i] >> 6, k = b[i] & 63; o.fill(v, p, p += k); } return o; }
export function runs8(s, n) { const b = un64(s), o = new Uint8Array(n); let p = 0; for (let i = 0; i < b.length; i += 2) o.fill(b[i], p, p += b[i + 1]); return o; }

// Laying out a big building takes a while. The work is written as generators, so that it can be spread over many frames
// while somebody walks up to the door, or done in one go when it is needed at once.
const tick = j => { const r = j.g.next(); if (r.done) { j.done = true; j.v = r.value; j.g = null; } }, job = (o, k, make) => (o.jobs ||= {})[k] ||= { g: make(), done: false, v: undefined };
export const whole = (o, k, make) => { const j = job(o, k, make); while (!j.done) tick(j); return j.v; };
export function* part(o, k, make) { const j = job(o, k, make); while (!j.done) { tick(j); if (!j.done) yield; } return j.v; }

/** what a building is for */
export function kindOf(b) {
  const n = b.name || '', i = b.id; if (i === 74) return 'lib'; if (i === 41) return 'gym'; if (i === 22) return 'pool'; if (n === '学生公寓附2栋') return 'service'; if (/食堂/.test(n)) return 'canteen'; if (/舍|公寓/.test(n)) return 'dorm'; if (/超市/.test(n)) return 'market'; if (/服务楼/.test(n)) return 'service'; if (/变电站/.test(n)) return 'power'; if (/实验中心|实训中心|物理楼|力学楼|化生学院/.test(n)) return 'lab'; if (/博学|立.楼/.test(n)) return 'teach'; if (/塔楼|大厦|办公/.test(n)) return 'office'; if (/学院楼|统计楼/.test(n)) return 'college';
  if (i === 53) return 'lab'; if (i === 55) return 'teach'; if (i === 102) return 'canteen'; if (i === 37 || i === 38) return 'stand'; if ([14, 16, 18, 21, 43, 45].includes(i)) return 'dorm'; if ([23, 24].includes(i)) return 'service'; return 'small';
}
const OPEN = { lib: 1, canteen: 1, market: 1, gym: 1, pool: 1, power: 1 };
// room length along the corridor, corridor width (tiles)
const LEN = { dorm: [7, 4], teach: [22, 6], lab: [20, 5], college: [13, 5], office: [13, 5], service: [12, 4], stand: [14, 5], small: [12, 4] };

// ---- grid helpers
export const lab = (m, w, h, f) => { const L = new Int32Array(w * h), A = [0], q = new Int32Array(w * h); let n = 0; for (let s = 0; s < m.length; s++) { if (L[s] || !f(s)) continue; let a = 0, b = 1; q[0] = s; L[s] = ++n; while (a < b) { const c = q[a++], x = c % w; if (x > 0 && !L[c - 1] && f(c - 1)) L[q[b++] = c - 1] = n; if (x < w - 1 && !L[c + 1] && f(c + 1)) L[q[b++] = c + 1] = n; if (c >= w && !L[c - w] && f(c - w)) L[q[b++] = c - w] = n; if (c < w * (h - 1) && !L[c + w] && f(c + w)) L[q[b++] = c + w] = n; } A.push(b); } return { L, A, n }; };
class Sum { constructor(w, h, f) { const s = this.s = new Int32Array((w + 1) * (h + 1)); this.w = w; this.h = h; for (let z = 0; z < h; z++) { let r = 0; for (let x = 0; x < w; x++) { r += f(z * w + x) ? 1 : 0; s[(z + 1) * (w + 1) + x + 1] = s[z * (w + 1) + x + 1] + r; } } } at(x0, z0, x1, z1) { if (x0 < 0 || z0 < 0 || x1 > this.w || z1 > this.h) { x0 = Math.max(0, x0); z0 = Math.max(0, z0); x1 = Math.min(this.w, x1); z1 = Math.min(this.h, z1); if (x1 <= x0 || z1 <= z0) return 0; } const s = this.s, W = this.w + 1; return s[z1 * W + x1] - s[z0 * W + x1] - s[z1 * W + x0] + s[z0 * W + x0]; } }
/** largest rectangle of set tiles */
function bigRect(m, w, h, minD = 1) { const H = new Int16Array(w + 1); let best = null, A = 0; const st = []; for (let z = 0; z < h; z++) { for (let x = 0; x < w; x++) H[x] = m[z * w + x] ? H[x] + 1 : 0; H[w] = 0; st.length = 0; for (let x = 0; x <= w; x++) { let s = x; while (st.length && st[st.length - 1][1] >= H[x]) { const [p, k] = st.pop(); if (k >= minD && x - p >= minD && k * (x - p) > A) { A = k * (x - p); best = [p, z - k + 1, x, z + 1]; } s = p; } st.push([s, H[x]]); } } return best; }
const grow = (m, w, h, r) => { let a = m; for (let i = 0; i < r; i++) { const o = a.slice(); for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const c = z * w + x; if (a[c]) continue; if ((x && a[c - 1]) || (x < w - 1 && a[c + 1]) || (z && a[c - w]) || (z < h - 1 && a[c + w])) o[c] = 1; } a = o; } return a; };
const close = (m, w, h, r) => { const g = grow(m, w, h, r), inv = g.map(v => v ? 0 : 1), e = grow(inv, w, h, r); return e.map((v, i) => v && !m[i] ? 0 : 1); };

// ---------------------------------------------------------------- one building
export const plan = (b, rec) => { const g = plan_(b, rec); let r; do r = g.next(); while (!r.done); return r.value; };
export function* plan_(b, rec) {
  const [x0, z0, w, h] = rec.g, n = w * h, kind = kindOf(b), r = R1(b.id * 131 + 7), P = { b, kind, x0, z0, w, h, lv: [], sh: [], lifts: [], doors: rec.d.map(d => ({ ...d })) }, area = [];
  yield;
  for (const l of rec.lv) { const m = l.r === undefined ? runs2(l.m, n) : P.lv[l.r].m; P.lv.push({ y0: l.y[0], y1: l.y[1], k0: l.k[0], k1: l.k[1], m }); }
  yield;
  const open = !!OPEN[kind]; let small = false;
  yield;
  for (const l of P.lv) { let a = 0; for (let i = 0; i < n; i++) if (l.m[i] === 1) a++; area.push(a); l.area = a * S * S; } if (!P.lv.length) return P; small = kind === 'small' || area[0] < 760 && !open && kind !== 'dorm';
  yield;
  const T = (x, z) => [Math.floor((x - x0) / S), Math.floor((z - z0) / S)];
  // ---- some buildings have a facade running through the inside, too: open a passage where it cuts a storey in two
  yield;
  P.pass = (rec.ps || []).map(([x0, z0, x1, z1, ax, ls]) => ({ x0, z0, x1, z1, ax, ls: [...ls] })); { const did = new Map(); for (const [l, L] of P.lv.entries()) { let q = did.get(L.m); if (!q) { did.set(L.m, q = rec.ps ? opened(L.m, l) : through(L.m)); yield; } L.cut = q.cut; if (!rec.ps) for (const p of q.use) p.ls.push(l); } } P.ps = P.pass.map(p => [p.x0, p.z0, p.x1, p.z1, p.ax, [...p.ls]]);
  function opened(m, l) { const cut = new Uint8Array(n); for (const p of P.pass) if (p.ls.includes(l)) for (let z = p.z0; z < p.z1; z++) for (let x = p.x0; x < p.x1; x++) if (m[z * w + x] !== 1) m[z * w + x] = cut[z * w + x] = 1; return { cut }; } // found beforehand, see test/plan.mjs
  /** the part of a mask where there is room to walk */
  function wide(k) { const o = new Uint8Array(n); for (let z = 1; z < h - 1; z++) for (let x = 1; x < w - 1; x++) { const i = z * w + x; if (k[i] === 1 && k[i - 1] === 1 && k[i + 1] === 1 && k[i - w] === 1 && k[i + w] === 1 && k[i - w - 1] === 1 && k[i - w + 1] === 1 && k[i + w - 1] === 1 && k[i + w + 1] === 1) o[i] = 1; } return o; }
  function through(real) {
    const m = real.slice(), H = lab(m, w, h, i => !m[i]); for (let i = 0; i < n; i++) if (!m[i] && H.A[H.L[i]] < 60) m[i] = 2; // cavities inside a wall count as wall
    const cut = new Uint8Array(n), use = [], N = 5, at = (ax, u, v) => ax ? u * w + v : v * w + u;
    for (let guard = 0; guard < 12; guard++) {
      const E = wide(m), C = lab(E, w, h, i => E[i]), big = a => C.A[a] >= 80; for (let it = 0; it < 2; it++) { const o = C.L.slice(); for (let i = w; i < n - w; i++) if (m[i] === 1 && !C.L[i]) o[i] = C.L[i - 1] || C.L[i + 1] || C.L[i - w] || C.L[i + w]; C.L = o; } let k = 0; for (let a = 1; a <= C.n; a++) if (big(a)) k++; if (k < 2) break;
      const joins = p => { const F = new Set(); for (let z = p.z0; z < p.z1; z++) for (let x = p.x0; x < p.x1; x++) { const i = z * w + x; if (!m[i]) return false; if (m[i] === 1 && big(C.L[i])) F.add(C.L[i]); else for (const j of [i - 1, i + 1, i - w, i + w]) if (m[j] === 1 && big(C.L[j])) F.add(C.L[j]); } return F.size > 1; };
      let best = P.pass.find(p => !use.includes(p) && joins(p)), bs = -1e9;
      if (!best) for (const ax of [0, 1]) { const NU = ax ? h : w, NV = ax ? w : h, rows = []; for (let v = 0; v < NV; v++) { const R = []; for (let u = 1; u < NU - 1; u++) { if (m[at(ax, u, v)] < 2 || m[at(ax, u - 1, v)] !== 1) continue; let e = u; while (e < NU && m[at(ax, e, v)] >= 2) e++; const a = C.L[at(ax, u - 1, v)], b = e < NU ? C.L[at(ax, e, v)] : 0; if (e - u <= 7 && b && a !== b && big(a) && big(b)) R.push({ u, e, a, b, n: 0 }); u = e; } for (const q of R) { const o = v ? rows[v - 1].find(o => o.a === q.a && o.b === q.b && Math.abs(o.u - q.u) < 4) : null; q.n = o ? o.n + 1 : 1; q.o = o; } rows.push(R); }
        for (let v = NV - 1; v >= 0; v--) for (const q of rows[v]) { if (q.o) q.o.r = (q.r || 0) + 1; if (q.n < N) continue; let u0 = q.u, u1 = q.e, o = q; for (let i = 1; i < N; i++) { o = o.o; u0 = Math.min(u0, o.u); u1 = Math.max(u1, o.e); } if (u1 - u0 > 13) continue; const box = ax ? { x0: v - N + 1, z0: u0, x1: v + 1, z1: u1 } : { x0: u0, z0: v - N + 1, x1: u1, z1: v + 1 }; let ok = true, free = 0; for (let i = 0; i < N && ok; i++) for (let u = u0; u < u1; u++) if (!m[at(ax, u, v - i)]) { ok = false; break; } if (!ok) continue; for (let i = 0; i < N; i++) for (let k = 1; k < 5; k++) { if (m[at(ax, u0 - k, v - i)] === 1) free++; if (m[at(ax, u1 - 1 + k, v - i)] === 1) free++; } const sc = free - (u1 - u0) * 2 + Math.min(10, q.n - N, q.r || 0) * .8 - Math.min(40, ...P.doors.map(d => Math.hypot((d.x - x0) / S - (box.x0 + box.x1) / 2, (d.z - z0) / S - (box.z0 + box.z1) / 2))) * .4; if (sc > bs) { bs = sc; best = { ...box, ax, ls: [] }; } } }
      if (!best) break; if (!P.pass.includes(best)) { if (P.pass.length >= 14) break; P.pass.push(best); } use.push(best); for (let z = best.z0; z < best.z1; z++) for (let x = best.x0; x < best.x1; x++) { const i = z * w + x; if (m[i] >= 2) { m[i] = real[i] = 1; cut[i] = 1; } }
    } return { cut, use };
  }
  // ---- storeys with the same outline share one layout
  yield;
  const GR = []; for (let l = 0; l < P.lv.length; l++) { const m = P.lv[l].m, g = GR[GR.length - 1]; if (g) { let i = 0, u = 0; for (let c = 0; c < n; c++) { const p = g.k[c], q = m[c] === 1; if (p && q) i++; if (p || q) u++; } if (i / u > .84) { for (let c = 0; c < n; c++) if (m[c] !== 1) g.k[c] = 0; g.l1 = l; P.lv[l].g = g; continue; } } const g2 = { k: Uint8Array.from(m, v => v === 1 ? 1 : 0), l0: l, l1: l }; GR.push(g2); P.lv[l].g = g2; }
  // ---- corridors
  yield;
  P.co = []; for (const [i, g] of GR.entries()) { g.D = P.doors.filter(d => d.l >= g.l0 && d.l <= g.l1); g.c = open || small ? new Uint8Array(n) : rec.co ? runs2(rec.co[i], n) : corridors(g); if (!rec.co && !open && !small) P.co.push(g.c.slice()); yield; }
  function corridors(g) {
    const c = new Uint8Array(n), K = close(g.k, w, h, 2), free = K.slice(), W = []; const [, cw] = LEN[kind] || LEN.office; for (let it = 0; it < 14; it++) { const q = bigRect(free, w, h, 7); if (!q || (q[2] - q[0]) * (q[3] - q[1]) < 130) break; W.push(q); for (let z = q[1]; z < q[3]; z++) free.fill(0, z * w + q[0], z * w + q[2]); }
    const put = (a, e, d, f) => { for (let z = Math.max(0, e); z < Math.min(h, f); z++) for (let x = Math.max(0, a); x < Math.min(w, d); x++) if (g.k[z * w + x]) c[z * w + x] = 1; }, D = new Sum(w, h, i => c[i]), B = [];
    for (const [a, e, d, f] of W) { const L = d - a, Q = f - e, hor = L >= Q, len = hor ? L : Q, dep = hor ? Q : L; if (dep < 11 || len < 16) continue; const bar = (o, k, s = 0, t = len) => { const q = hor ? [a + s, e + o, a + t, e + o + k] : [a + o, e + s, a + o + k, e + t]; put(...q); B.push({ q, hor }); };
      if (dep >= 58) { const o = Math.min(20, Math.round(dep * .24)), v = dep - o - cw, s = Math.min(20, Math.round(len * .2)); bar(o, cw, s, len - s); bar(v, cw, s, len - s); const E = hor ? [[a + s, e + o, a + s + cw, e + v + cw], [d - s - cw, e + o, d - s, e + v + cw]] : [[a + o, e + s, a + v + cw, e + s + cw], [a + o, f - s - cw, a + v + cw, f - s]]; for (const q of E) { put(...q); B.push({ q, hor: !hor }); } }
      else if (dep >= 23) bar(Math.floor((dep - cw) / 2), cw);
      else { let side = 0; const near = o => { let s = 1e9; for (const p of g.D) { const [tx, tz] = T(p.x, p.z), v = hor ? tz - e : tx - a, u = hor ? tx - a : tz - e; if (u > -4 && u < len + 4) s = Math.min(s, Math.abs(v - o)); } return s; }; side = near(dep) < near(0) ? 1 : 0; bar(side ? dep - 4 : 0, 4); } }
    // run every corridor on until it meets the next one
    for (const { q, hor } of B) for (const s of [-1, 1]) { let u = s < 0 ? (hor ? q[0] : q[1]) - 1 : hor ? q[2] : q[3]; const v0 = hor ? q[1] : q[0], v1 = hor ? q[3] : q[2], cell = (u, v) => hor ? v * w + u : u * w + v, lim = hor ? w : h; let k = 0, hit = false; for (; k < 60 && u >= 0 && u < lim; k++, u += s) { let ok = 0, cc = 0; for (let v = v0; v < v1; v++) { if (g.k[cell(u, v)]) ok++; if (c[cell(u, v)]) cc++; } if (cc >= 2) { hit = true; break; } if (ok < 3) break; } if (hit && k) { const u0 = s < 0 ? u : u - k; for (let i = 0; i < k; i++) for (let v = v0; v < v1; v++) { const e = cell(u0 + i + (s < 0 ? 1 : 0), v); if (g.k[e]) c[e] = 1; } } }
    if (!c.some(v => v)) { const q = bigRect(g.k, w, h, 6); if (q) put(...(q[2] - q[0] > q[3] - q[1] ? [q[0], Math.round((q[1] + q[3]) / 2) - 2, q[2], Math.round((q[1] + q[3]) / 2) + 2] : [Math.round((q[0] + q[2]) / 2) - 2, q[1], Math.round((q[0] + q[2]) / 2) + 2, q[3]])); }
    // one network per block of the building
    const M = lab(g.k, w, h, i => g.k[i]); for (let guard = 0; guard < 24; guard++) { const C = lab(c, w, h, i => c[i]); let done = true; const first = {}; for (let i = 0; i < n && done; i++) if (c[i]) { const a = M.L[i]; if (!first[a]) first[a] = C.L[i]; else if (first[a] !== C.L[i]) { done = false; carve(g.k, c, j => C.L[j] === C.L[i], j => c[j] && C.L[j] !== C.L[i]); } } if (done) break; }
    for (const p of P.pass) if (p.ls.some(l => l >= g.l0 && l <= g.l1)) { const a = p.ax ? 0 : 5, e = p.ax ? 5 : 0; for (let z = Math.max(0, p.z0 - e); z < Math.min(h, p.z1 + e); z++) for (let x = Math.max(0, p.x0 - a); x < Math.min(w, p.x1 + a); x++) if (g.k[z * w + x]) c[z * w + x] = 1; } return c;
  }
  /** shortest way inside mask k from one set to another, painted two metres wide into c */
  function carve(k, c, from, to, r = 2) { const e = wide(k); return carve1(k, c, from, to, r, i => e[i]) || carve1(k, c, from, to, r, i => k[i]); }
  function carve1(k, c, from, to, r, pass) { const pv = new Int32Array(n).fill(-1), q = new Int32Array(n); let a = 0, b = 0; for (let i = 0; i < n; i++) if (from(i)) { pv[i] = i; q[b++] = i; } while (a < b) { const e = q[a++], x = e % w; if (to(e)) { for (let i = e; ; i = pv[i]) { const X = i % w, Z = i / w | 0; for (let z = Z - r + 1; z <= Z + r; z++) for (let y = X - r + 1; y <= X + r; y++) if (z >= 0 && y >= 0 && z < h && y < w && k[z * w + y]) c[z * w + y] = 1; if (pv[i] === i) return true; } } for (const [o, ok] of [[e - 1, x > 0], [e + 1, x < w - 1], [e - w, e >= w], [e + w, e < n - w]]) if (ok && pv[o] < 0 && k[o] && (pass(o) || to(o))) { pv[o] = e; q[b++] = o; } } return false; }
  // ---- a way in from every entrance
  yield;
  for (const [di, d] of P.doors.entries()) { const g = P.lv[d.l].g; d.w = d.W || (P.kind === 'gym' || P.kind === 'pool' ? 3.2 : area[0] < 700 ? 1.7 : 2.4); if (open || small) continue; const [tx, tz] = T(d.x - d.nx * (d.d / 2 + .8), d.z - d.nz * (d.d / 2 + .8)), k = di === 0 || d.w > 3 ? 5 : 3, ax = Math.abs(d.nx) > Math.abs(d.nz), sx = -Math.sign(ax ? d.nx : 0), sz = -Math.sign(ax ? 0 : d.nz); let hit = -1; for (let s = 0; s < 60; s++) { const x = tx + sx * s, z = tz + sz * s; if (x < 0 || z < 0 || x >= w || z >= h || !g.k[z * w + x]) { if (s > 3) break; continue; } if (g.c[z * w + x]) { hit = s; break; } }
    if (hit >= 0) for (let s = -3; s <= hit; s++) for (let v = -k; v < k; v++) { const x = tx + sx * s + (ax ? 0 : v), z = tz + sz * s + (ax ? v : 0); if (x >= 0 && z >= 0 && x < w && z < h && g.k[z * w + x]) g.c[z * w + x] = 1; } else carve(g.k, g.c, i => Math.abs(i % w - tx) < 3 && Math.abs((i / w | 0) - tz) < 3 && g.k[i], i => g.c[i], 3); }
  // ---- stairs. Every block of an upper storey needs one, and one flight of stairs serves as many storeys as it can
  yield;
  const comp = P.lv.map(l => lab(l.m, w, h, i => l.m[i] === 1)), got = P.lv.map(() => new Set()), taken = new Uint8Array(n), tiles = H => Math.ceil((H * .70 + 2.55) / S);
  yield;
  for (const d of P.doors) { const [tx, tz] = T(d.x - d.nx * (d.d / 2 + .6), d.z - d.nz * (d.d / 2 + .6)); for (let q = 0; q < 25; q++) { const i = (tz + (q / 5 | 0) - 2) * w + tx + q % 5 - 2; if (comp[d.l].L[i]) { got[d.l].add(comp[d.l].L[i]); break; } } }
  yield;
  const place = (l0, c0, c1, want, far) => {      // find the best spot for a stair from storey l0 up, inside block c0 below and c1 above
    let A = new Uint8Array(n), top = l0 + 1; for (let i = 0; i < n; i++) A[i] = comp[l0].L[i] === c0 && comp[l0 + 1].L[i] === c1 && !taken[i] ? 1 : 0; let res = null; const L0 = P.lv[l0];
    for (;;) { const f = find(A, l0, top, want, far); if (!f) break; res = { ...f, l0, l1: top }; if (top + 1 >= P.lv.length) break; const B = A.slice(), nx = P.lv[top + 1].m; let any = 0; for (let i = 0; i < n; i++) { if (nx[i] !== 1) B[i] = 0; any += B[i]; } if (any < 90) break; A = B; top++; } return res;
  };
  function find(A, l0, l1, want, far) {
    let H = 0; for (let l = l0; l < l1; l++) H = Math.max(H, P.lv[l].y1 - P.lv[l].y0); const L = tiles(H), W = 7, sA = new Sum(w, h, i => A[i]), G = [P.lv[l0].g, P.lv[l1].g], opn = open || small, cs = G.map(g => new Sum(w, h, i => opn ? g.k[i] && !taken[i] : g.c[i])), cc = new Sum(w, h, i => G.some(g => g.c[i])); let best = null, bs = -1e9;
    for (let ln = L; ln <= L + 5; ln++) for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { const a = ax ? W : ln, e = ax ? ln : W; for (let z = 1; z + e < h - 1; z++) for (let x = 1; x + a < w - 1; x++) { if (sA.at(x, z, x + a, z + e) !== a * e || cc.at(x, z, x + a, z + e) > (opn ? 0 : 0)) continue; // the near landing opens on the corridor
        const E = ax ? (s > 0 ? [x, z - 2, x + a, z] : [x, z + e, x + a, z + e + 2]) : s > 0 ? [x - 2, z, x, z + e] : [x + a, z, x + a + 2, z + e], F = ax ? (s > 0 ? [x, z + e, x + a, z + e + 1] : [x, z - 1, x + a, z]) : s > 0 ? [x + a, z, x + a + 1, z + e] : [x - 1, z, x, z + e]; const fr = Math.min(...cs.map(q => q.at(...E))); if (fr < 12) continue; const back = sA.at(...F); const cx = x + a / 2, cz = z + e / 2; let sc = fr * .4 - (ln - L) * .7 + (back === 0 ? 9 : 0); if (opn) { const sd = ax ? sA.at(x - 1, z, x, z + e) + 0 : sA.at(x, z - 1, x + a, z), se = ax ? sA.at(x + a, z, x + a + 1, z + e) : sA.at(x, z + e, x + a, z + e + 1); sc += (sd === 0 || se === 0 ? 5 : 0); } if (want) { const D = Math.hypot(cx - want[0], cz - want[1]); sc -= Math.abs(D - 14) * .22; } if (far) { let D = 1e9; for (const q of far) D = Math.min(D, Math.hypot(cx - q[0], cz - q[1])); sc += Math.min(D, 150) * .16; }
        if (sc > bs) { bs = sc; best = { x, z, x1: x + a, z1: z + e, ax, s, ln }; } } }
    if (!best && !opn) for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { const a = ax ? W : L, e = ax ? L : W; for (let z = 1; z + e < h - 1; z++) for (let x = 1; x + a < w - 1; x++) { if (sA.at(x, z, x + a, z + e) !== a * e || cc.at(x, z, x + a, z + e)) continue; const c0 = ax ? (s > 0 ? z : z1_(z, e)) : s > 0 ? x : z1_(x, a), Q = ax ? [[x - 2, c0, x, c0 + 3, 'a'], [x + a, c0, x + a + 2, c0 + 3, 'b']] : [[c0, z - 2, c0 + 3, z, 'a'], [c0, z + e, c0 + 3, z + e + 2, 'b']]; for (const q of Q) { const fr = Math.min(...cs.map(k => k.at(q[0], q[1], q[2], q[3]))); if (fr < 4) continue; const sc = fr + (want ? -Math.hypot(x + a / 2 - want[0], z + e / 2 - want[1]) * .05 : 0); if (sc > bs) { bs = sc; best = { x, z, x1: x + a, z1: z + e, ax, s, ln: L, side: q[4] }; } } } }
    return best;
  }
  function z1_(z, e) { return z + e - 3; }
  yield;
  const doorAt = l => { const d = P.doors.find(d => d.l === l) || P.doors[0]; return d ? T(d.x, d.z) : null; };
  yield;
  const seat = s => { if (!s) return false; P.sh.push(s); for (let z = s.z; z < s.z1; z++) taken.fill(1, z * w + s.x, z * w + s.x1); // leave room in front of the landing
    for (let l = s.l0; l <= s.l1; l++) got[l].add(comp[l].L[(s.z + 2) * w + s.x + 2]); return true; };
  yield;
  if (rec.sh) { for (const s of rec.sh) seat({ ...s }); for (const s of rec.li) { P.lifts.push({ ...s }); for (let z = s.z; z < s.z1; z++) taken.fill(1, z * w + s.x, z * w + s.x1); } }
  else for (let l = 0; l < P.lv.length - 1; l++) { for (let c1 = 1; c1 <= comp[l + 1].n; c1++) { if (P.sh.some(s => s.l0 <= l && s.l1 > l && comp[l + 1].L[(s.z + 2) * w + s.x + 2] === c1) || comp[l + 1].A[c1] < 150) continue; const cnt = {}; for (let i = 0; i < n; i++) if (comp[l + 1].L[i] === c1 && comp[l].L[i]) cnt[comp[l].L[i]] = (cnt[comp[l].L[i]] || 0) + 1; for (const [c0] of Object.entries(cnt).sort((a, b) => b[1] - a[1])) if (got[l].has(+c0) && seat(place(l, +c0, c1, l === 0 ? doorAt(0) : null, l ? P.sh.map(s => [(s.x + s.x1) / 2, (s.z + s.z1) / 2]) : null))) break; }
    if (l === 0 || P.lv[l].g !== P.lv[l + 1].g) for (let c1 = 1; c1 <= comp[l + 1].n; c1++) { // long buildings get more than one
      let X0 = w, X1 = 0, Z0 = h, Z1 = 0; for (let i = 0; i < n; i++) if (comp[l + 1].L[i] === c1) { const x = i % w, z = i / w | 0; X0 = Math.min(X0, x); X1 = Math.max(X1, x); Z0 = Math.min(Z0, z); Z1 = Math.max(Z1, z); } const ext = Math.hypot(X1 - X0, Z1 - Z0), want = comp[l + 1].A[c1] < 700 ? 1 : ext > 230 ? 4 : ext > 150 ? 3 : ext > 78 ? 2 : 1; for (let k = 0; k < 4; k++) { const have = P.sh.filter(s => s.l0 <= l && s.l1 > l && comp[l + 1].L[(s.z + 2) * w + s.x + 2] === c1); if (!have.length || have.length >= want) break; const c0 = comp[l].L[(have[0].z + 2) * w + have[0].x + 2]; if (!seat(place(l, c0, c1, null, have.map(s => [(s.x + s.x1) / 2, (s.z + s.z1) / 2])))) break; } } }
  // a wing of the ground floor with a door of its own gets stairs of its own, too
  yield;
  if (!rec.sh && P.lv.length > 1) for (let c0 = 1; c0 <= comp[0].n; c0++) { if (comp[0].A[c0] < 700 || !got[0].has(c0) || P.sh.some(s => s.l0 === 0 && comp[0].L[(s.z + 2) * w + s.x + 2] === c0)) continue; const cnt = {}; for (let i = 0; i < n; i++) if (comp[0].L[i] === c0 && comp[1].L[i]) cnt[comp[1].L[i]] = (cnt[comp[1].L[i]] || 0) + 1; const c1 = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]; if (c1 && c1[1] > 300) seat(place(0, c0, +c1[0], null, null)); }
  // ---- lifts beside the stairs of tall buildings
  yield;
  if (!rec.sh) for (const s of P.sh.slice()) { if (s.l1 - s.l0 < 5 || P.lifts.length >= 3) continue; const two = s.l1 - s.l0 > 9, W = two ? 9 : 5; let best = null, bs = -1e9; const A = new Uint8Array(n); for (let i = 0; i < n; i++) { let ok = !taken[i]; for (let l = s.l0; ok && l <= s.l1; l++) ok = P.lv[l].m[i] === 1; A[i] = ok ? 1 : 0; } const sA = new Sum(w, h, i => A[i]), gs = [...new Set(P.lv.slice(s.l0, s.l1 + 1).map(l => l.g))], cs = gs.map(g => new Sum(w, h, i => open ? g.k[i] && !taken[i] : g.c[i])); for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { const a = ax ? W : 5, e = ax ? 5 : W; for (let z = 1; z + e < h - 1; z++) for (let x = 1; x + a < w - 1; x++) { if (Math.abs(x - s.x) + Math.abs(z - s.z) > 44 || sA.at(x, z, x + a, z + e) !== a * e || cs.some(c => !open && c.at(x, z, x + a, z + e))) continue; const E = ax ? (sg > 0 ? [x, z - 3, x + a, z] : [x, z + e, x + a, z + e + 3]) : sg > 0 ? [x - 3, z, x, z + e] : [x + a, z, x + a + 3, z + e]; if (cs.some(c => c.at(...E) < W * 3)) continue; const sc = -Math.hypot(x + a / 2 - (s.x + s.x1) / 2, z + e / 2 - (s.z + s.z1) / 2) - (open && ax !== s.ax ? 6 : 0) - (open && sg !== s.s ? 4 : 0); if (sc > bs) { bs = sc; best = { x, z, x1: x + a, z1: z + e, ax, s: sg, l0: s.l0, l1: s.l1, two }; } } } if (best) { P.lifts.push(best); for (let z = best.z; z < best.z1; z++) taken.fill(1, z * w + best.x, z * w + best.x1); } }
  yield;
  P.reach = got; P.comp = comp; P.small = small; P.open = open; P.taken = taken;
  yield;
  while (P.lv.length > 1 && !got[P.lv.length - 1].size) P.lv.pop(); for (const p of P.pass) p.ls = p.ls.filter(l => l < P.lv.length); return P;
}

// ---------------------------------------------------------------- one storey, made when somebody comes near
export const HALL = 1; // room number of corridors, lobbies and open halls
/** edge values: 0 open, 1 wall, 2 doorway, 3 wall with high windows, 4 glass, 5 outer wall that the model lacks */
export const storey = (P, l) => whole(P.lv[l], 'storey', () => storey_(P, l));
export function* storey_(P, l) {
  const L = P.lv[l], { w, h, kind, open, small } = P, n = w * h, g = L.g, r = R1(P.b.id * 977 + l * 31 + 3), id = L.id = new Uint16Array(n), room = L.room = [null, { t: 'hall', x0: 0, z0: 0, x1: w, z1: h }], own = i => L.m[i] === 1 && P.reach[l].has(P.comp[l].L[i]);
  yield;
  const rect = (q, v) => { for (let z = q.z; z < q.z1; z++) id.fill(v, z * w + q.x, z * w + q.x1); }; const add = o => { room.push(o); return room.length - 1; };
  yield;
  for (let i = 0; i < n; i++) if (own(i) && (open || small || g.c[i])) id[i] = HALL;
  yield;
  L.sh = P.sh.filter(s => s.l0 <= l && s.l1 >= l); L.li = P.lifts.filter(s => s.l0 <= l && s.l1 >= l); for (const s of L.sh) rect(s, s.no = add({ t: 'stair', s })); for (const s of L.li) rect(s, s.no = add({ t: 'lift', s }));
  // ---- rooms
  yield;
  const [len0] = LEN[kind] || LEN.office, rest = new Uint8Array(n); for (let i = 0; i < n; i++) rest[i] = own(i) && !id[i] && g.k[i] ? 1 : 0;
  yield;
  const cut = (q, T) => { const W = q[2] - q[0], D = q[3] - q[1], hc = new Sum(w, h, i => id[i] === HALL), sx = hc.at(q[0], q[1] - 1, q[2], q[1]) + hc.at(q[0], q[3], q[2], q[3] + 1), sz = hc.at(q[0] - 1, q[1], q[0], q[3]) + hc.at(q[2], q[1], q[2] + 1, q[3]), ax = sx === sz ? W >= D : sx > sz, len = ax ? W : D, k = Math.max(1, Math.round(len / T)); for (let i = 0; i < k; i++) { const a = Math.round(len * i / k), e = Math.round(len * (i + 1) / k), v = add({ t: '' }); for (let z = ax ? q[1] : q[1] + a; z < (ax ? q[3] : q[1] + e); z++) for (let x = ax ? q[0] + a : q[0]; x < (ax ? q[0] + e : q[2]); x++) if (rest[z * w + x]) { id[z * w + x] = v; rest[z * w + x] = 0; } } };
  yield;
  if (!open && !small) for (let it = 0; it < 60; it++) { if (it % 3 === 2) yield; const q = bigRect(rest, w, h, 4); if (!q || (q[2] - q[0]) * (q[3] - q[1]) < 24) break; const D = Math.min(q[2] - q[0], q[3] - q[1]), ln = Math.max(q[2] - q[0], q[3] - q[1]); let T = len0; if (kind === 'teach') T = D > 26 ? 30 : ln < 34 ? 16 : [18, 22, 26][(l + it) % 3]; if (kind === 'dorm' && D > 22) T = 12; cut(q, T); }
  yield;
  if (open || small) service();
  // left-over tiles join a neighbour
  yield;
  for (let it = 0; it < 60; it++) { yield; const set = []; for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const i = z * w + x; if (id[i] || !own(i)) continue; let v = 0; for (const u of [x && id[i - 1], x < w - 1 && id[i + 1], z && id[i - w], z < h - 1 && id[i + w]]) if (u && room[u].t !== 'stair' && room[u].t !== 'lift') v = Math.max(v, u); if (v) set.push(i, v); } if (!set.length) break; for (let k = 0; k < set.length; k += 2) id[set[k]] = set[k + 1]; }
  /** open halls: a few closed rooms along the edge */
  function service() {
    if (small) { return; } const A = i => id[i] === HALL && g.k[i], M = Uint8Array.from({ length: n }, (_, i) => A(i) ? 1 : 0), sM = new Sum(w, h, i => M[i]), sh = new Sum(w, h, i => P.taken[i]); const want = kind === 'lib' ? l === 1 ? ['wc', 'wcf', 'office'] : l === 0 ? ['wc', 'wcf', 'media', 'media'] : ['wc', 'wcf', 'group', 'group', 'group'] : kind === 'canteen' ? ['wc', 'wcf', 'kitchen', 'kitchen'] : kind === 'market' ? ['store'] : kind === 'gym' || kind === 'pool' ? ['wc', 'wcf', 'change', 'change'] : ['duty'];
    const DM = P.doors.filter(d => d.l === l).map(d => [(d.x - P.x0) / S, (d.z - P.z0) / S]); for (const t of want) { const W = t === 'kitchen' ? 34 : t === 'media' ? 34 : t === 'group' ? 11 : t === 'change' ? 20 : 12, D = t === 'kitchen' ? 13 : t === 'media' ? 24 : t === 'group' ? 9 : 11; let best = null, bs = -1e9; for (const [a, e] of [[W, D], [D, W]]) for (let z = 0; z + e < h; z++) for (let x = 0; x + a < w; x++) { if (sM.at(x, z, x + a, z + e) !== a * e) continue; const left = sM.at(x - 1, z, x, z + e), right = sM.at(x + a, z, x + a + 1, z + e), up = sM.at(x, z - 1, x + a, z), dn = sM.at(x, z + e, x + a, z + e + 1); const back = a > e ? Math.min(up, dn) : Math.min(left, right), front = a > e ? Math.max(sM.at(x, z - 6, x + a, z), sM.at(x, z + e, x + a, z + e + 6)) : Math.max(sM.at(x - 6, z, x, z + e), sM.at(x + a, z, x + a + 6, z + e)); if (back > 1 || front < Math.max(a, e) * 5) continue; let sc = (a > e ? (left === 0) + (right === 0) : (up === 0) + (dn === 0)) * 6 + r() * 5; for (const [k, q3, len] of [[left, sM.at(x - 3, z, x, z + e), e], [right, sM.at(x + a, z, x + a + 3, z + e), e], [up, sM.at(x, z - 3, x + a, z), a], [dn, sM.at(x, z + e, x + a, z + e + 3), a]]) if (k && q3 < len * 2.4) sc -= 14; let dd = 1e9; for (const p of DM) dd = Math.min(dd, Math.hypot(x + a / 2 - p[0], z + e / 2 - p[1])); if (dd < 16) sc -= 40; sc += Math.min(dd, 80) * .05; if (t.startsWith('wc')) { let ds = 1e9; for (const s of L.sh) ds = Math.min(ds, Math.hypot(x + a / 2 - (s.x + s.x1) / 2, z + e / 2 - (s.z + s.z1) / 2)); if (ds < 1e8) sc -= ds * .12; } for (const s of [...L.sh, ...L.li]) if (x < s.x1 + 6 && x + a > s.x - 6 && z < s.z1 + 6 && z + e > s.z - 6 && !(back === 0)) sc -= 30; if (sc > bs) { bs = sc; best = { x, z, x1: x + a, z1: z + e }; } }
      if (best && bs > -20) { const v = add({ t }); rect(best, v); for (let z = best.z; z < best.z1; z++) M.fill(0, z * w + best.x, z * w + best.x1); sM.s = new Sum(w, h, i => M[i]).s; } }
  }
  // ---- walls stand between tiles of different rooms
  yield;
  const X = L.wx = new Uint8Array(n), Z = L.wz = new Uint8Array(n), cls = (a, b) => { if (a === b) return 0; const A = room[a], B = room[b]; if (A.t === 'stair' || B.t === 'stair') return 1; if (a === HALL || b === HALL) return kind === 'teach' || kind === 'college' || kind === 'lab' ? 3 : A.t === 'group' || B.t === 'group' || (kind === 'office' && (a + b + l) % 3) ? 4 : 1; return 1; };
  yield;
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const i = z * w + x, a = id[i]; if (x && (a || id[i - 1])) { const c = id[i - 1]; X[i] = a && c ? cls(a, c) : L.m[a ? i - 1 : i] >= 2 ? L.cut?.[a ? i : i - 1] ? 1 : 0 : 5; } if (z && (a || id[i - w])) { const c = id[i - w]; Z[i] = a && c ? cls(a, c) : L.m[a ? i - w : i] >= 2 ? L.cut?.[a ? i : i - w] ? 1 : 0 : 5; } }
  yield;
  for (const s of L.sh) { const f = (x, z, v) => { const i = z * w + x; (v ? X : Z)[i] = 0; }, A = (x, z) => id[z * w + x] === HALL; if (s.side) { const c0 = s.s > 0 ? (s.ax ? s.z : s.x) : (s.ax ? s.z1 : s.x1) - 3; for (let k = c0; k < c0 + 3; k++) s.ax ? f(s.side === 'a' ? s.x : s.x1, k, 1) : f(k, s.side === 'a' ? s.z : s.z1, 0); } else if (s.ax) { const z = s.s > 0 ? s.z : s.z1; for (let x = s.x; x < s.x1; x++) if (A(x, s.s > 0 ? z - 1 : z)) f(x, z, 0); } else { const x = s.s > 0 ? s.x : s.x1; for (let z = s.z; z < s.z1; z++) if (A(s.s > 0 ? x - 1 : x, z)) f(x, z, 1); } }
  // outer walls the model lacks must not close the entrances
  yield;
  for (const d of P.doors) if (d.l === l) { for (let k = -8; k <= 8; k++) for (let u = -Math.ceil(d.w); u <= Math.ceil(d.w); u++) { const x = d.x + d.nx * k * .25 - d.nz * u * .5, z = d.z + d.nz * k * .25 + d.nx * u * .5, tx = Math.floor((x - P.x0) / S), tz = Math.floor((z - P.z0) / S), i = tz * w + tx; if (Math.abs(u * .5) <= d.w / 2 + .1) { if (X[i] === 5) X[i] = 0; if (Z[i] === 5) Z[i] = 0; if (X[i + 1] === 5) X[i + 1] = 0; if (Z[i + w] === 5) Z[i + w] = 0; } } }
  // ---- room sizes and what they are for
  yield;
  const box = room.map(() => [w, h, 0, 0, 0]); for (let i = 0; i < n; i++) if (id[i]) { const q = box[id[i]], x = i % w, z = i / w | 0; q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], z); q[2] = Math.max(q[2], x + 1); q[3] = Math.max(q[3], z + 1); q[4]++; } room.forEach((o, v) => { if (o) { [o.x0, o.z0, o.x1, o.z1, o.a] = box[v]; o.no = v; } });
  // ---- doorways: first from the corridor, then from room to room until everything can be reached
  yield;
  const link = room.map(() => new Set()), RN = new Map(); const scan = (E, st, ax) => { const key = (a, b) => a < b ? a * 4096 + b : b * 4096 + a; for (let u = 0; u < (ax ? w : h); u++) { let run = null; for (let v = 0; v <= (ax ? h : w); v++) { const i = v < (ax ? h : w) ? ax ? v * w + u : u * w + v : -1, a = i >= 0 ? id[i] : 0, b = i >= 0 ? id[i - st] || 0 : 0, ok = i >= 0 && a && b && a !== b && E[i] && room[a].t !== 'stair' && room[b].t !== 'stair' && room[a].t !== 'lift' && room[b].t !== 'lift', k = ok ? key(a, b) : 0; if (run && run.k !== k) { if (run.n >= 3) { if (!RN.has(run.k)) RN.set(run.k, []); RN.get(run.k).push(run); } run = null; } if (ok) { run ||= { k, u, v0: v, n: 0, ax }; run.n++; } } } }; scan(X, 1, true); scan(Z, w, false);
  yield;
  const door = (a, b, k = 1) => { const R = RN.get(a < b ? a * 4096 + b : b * 4096 + a); if (!R) return false; const room4 = c => { const st = c.ax ? 1 : w, m = c.v0 + (c.n >> 1), i = c.ax ? m * w + c.u : c.u * w + m, s = id[i] === Math.min(a, b) ? 1 : -1; for (let k = 0; k < 3; k++) if (id[i + (s > 0 ? k : -1 - k) * st] !== Math.min(a, b)) return .1; return 1; }, q = R.reduce((p, c) => c.n * room4(c) > p.n * room4(p) ? c : p), E = q.ax ? X : Z, o = room[Math.max(a, b)], big = o.a > 200, dw = big && q.n > 6 ? 3 : 2; const put = s => { for (let v = s; v < s + dw; v++) E[q.ax ? v * w + q.u : q.u * w + v] = 2; o.d ||= []; o.d.push({ ax: q.ax, u: q.u, v: s, n: dw }); }; const e = Math.min(2, (q.n - dw) >> 1), flip = o.no % 2; put(flip && k === 1 ? q.v0 + q.n - dw - e : q.v0 + e); if (k > 1 && q.n > 15) put(q.v0 + q.n - dw - e); link[a].add(b); link[b].add(a); return true; };
  yield;
  const seen = new Set([HALL]); for (let v = 2; v < room.length; v++) if (room[v].a && !['stair', 'lift'].includes(room[v].t) && door(HALL, v, 2)) seen.add(v); for (let ch = true; ch;) { ch = false; for (let v = 2; v < room.length; v++) if (!seen.has(v) && room[v].a && !['stair', 'lift'].includes(room[v].t)) for (const u of seen) if (u !== HALL && door(u, v)) { seen.add(v); ch = true; break; } }
  // ---- walk it once: whatever still cannot be reached from the entrances and stairs gets another doorway
  yield;
  { const thin = new Uint8Array(n).fill(1); for (let z = 1; z < h; z++) for (let x = 1; x < w; x++) { const i = z * w + x, v = id[i]; if (v && id[i - 1] === v && id[i - w] === v && id[i - w - 1] === v && !X[i] && !X[i - w] && !Z[i] && !Z[i - 1]) thin[i] = thin[i - 1] = thin[i - w] = thin[i - w - 1] = 0; } // too narrow to pass
    const shut = Uint8Array.from(room, (o, v) => !v || o.t === 'stair' || o.t === 'lift' ? 1 : 0), no = v => shut[v], groups = [], spot = (x, z, r) => { const open = []; groups.push(open); for (let j = Math.floor(z - r); j <= z + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (i >= 0 && j >= 0 && i < w && j < h && !no(id[j * w + i])) open.push(j * w + i); };
    for (const d of P.doors) if (d.l === l) spot((d.x - P.x0 - d.nx * (d.d + .6)) / S, (d.z - P.z0 - d.nz * (d.d + .6)) / S, 1.6); for (const s of L.sh) { const open = []; groups.push(open); for (let z = s.z - 1; z <= s.z1; z++) for (let x = s.x - 1; x <= s.x1; x++) { const i = z * w + x; if (no(id[i])) continue; const e = x < s.x ? X[i + 1] : x >= s.x1 ? X[i] : z < s.z ? Z[i + w] : Z[i]; if (e === 0 && (x < s.x || x >= s.x1) !== (z < s.z || z >= s.z1)) open.push(i); } }
    const R = new Uint8Array(n), q = []; const seed = () => { while (groups.length) { const g = groups.shift().filter(i => !R[i]); if (!g.length) continue; for (const i of g) { R[i] = 1; q.push(i); } return true; } return false; }; const pour = () => { while (q.length) { const i = q.pop(), x = i % w; for (let k = 0; k < 4; k++) { let j, e; if (k === 0) { if (!x) continue; j = i - 1; e = X[i]; } else if (k === 1) { if (x === w - 1) continue; j = i + 1; e = X[j]; } else if (k === 2) { if (i < w) continue; j = i - w; e = Z[i]; } else { if (i >= n - w) continue; j = i + w; e = Z[j]; } if (!R[j] && !thin[j] && (e === 0 || e === 2) && !shut[id[j]]) { R[j] = 1; q.push(j); } } } };
    // an edge between tiles i and j can hold a doorway of one metre together with the edge beside it
    const pair = (i, j) => { const ax = Math.abs(i - j) === 1, c = Math.max(i, j), E = ax ? X : Z, s = ax ? w : 1; for (const k of [s, -s]) if (id[i + k] === id[i] && id[j + k] === id[j] && E[c + k] && E[c + k] !== 2) return [E, c, c + k, ax]; return null; };
    yield; if (seed()) { pour(); for (let guard = 0; guard < 60; guard++) { yield; const D = new Int32Array(n).fill(1e9), pv = new Int32Array(n).fill(-1); let now = [], end = -1; for (let i = 0; i < n; i++) if (R[i]) { D[i] = 0; now.push(i); } for (let c = 0; now.length && end < 0 && c < 5; c++) { const next = []; for (let a = 0; a < now.length && end < 0; a++) { const i = now[a], x = i % w; if (D[i] !== c) continue; if (!R[i]) { end = i; break; } for (const [j, ok, e] of [[i - 1, x > 0, X[i]], [i + 1, x < w - 1, X[i + 1]], [i - w, i >= w, Z[i]], [i + w, i < n - w, Z[i + w]]]) { if (!ok || thin[j] || no(id[j])) continue; if (e === 0 || e === 2) { if (D[j] > c) { D[j] = c; pv[j] = i; now.push(j); } } else if (D[j] > c + 1 && pair(i, j)) { D[j] = c + 1; pv[j] = i; next.push(j); } } } now = next; } if (end < 0) { if (!seed()) break; pour(); continue; }
        for (let i = end; pv[i] >= 0; i = pv[i]) { const j = pv[i], ax = Math.abs(i - j) === 1, c = Math.max(i, j), e = (ax ? X : Z)[c]; if (e && e !== 2) { const f = pair(i, j); if (f) { f[0][f[1]] = f[0][f[2]] = 2; const o = room[Math.max(id[i], id[j])], m = Math.min(f[1], f[2]); (o.d ||= []).push({ ax, u: ax ? m % w : m / w | 0, v: ax ? m / w | 0 : m % w, n: 2 }); } } } R[end] = 1; q.push(end); pour(); } }
    const got = new Set(); for (let i = 0; i < n; i++) if (R[i]) got.add(id[i]); room.forEach((o, v) => { if (o && v > HALL && !got.has(v) && !['stair', 'lift'].includes(o.t)) o.t = 'void'; }); }
  return L;
}

/** height of a staircase under a point; y picks the flight */
export function stairY(P, s, x, z, y) {      // x, z in tiles
  const c = s.ax ? (s.s > 0 ? z - s.z : s.z1 - z) : s.s > 0 ? x - s.x : s.x1 - x, v = s.ax ? x - s.x : z - s.z, len = s.ln, a = 2.4, e = len - 2.6; let best = P.lv[s.l0].y0, bd = 1e9; const t = Math.min(1, Math.max(0, (c - a) / (e - a))), first = v < 3.5; const tryY = q => { const d = Math.abs(q - y); if (d < bd) { bd = d; best = q; } };
  for (let l = s.l0; l <= s.l1; l++) { const y0 = P.lv[l].y0, H = (l < s.l1 ? P.lv[l + 1].y0 : y0) - y0; if (c <= a) { tryY(y0); continue; } if (l === s.l1) continue; if (c >= e) { tryY(y0 + H / 2); continue; } tryY(first ? y0 + t * H / 2 : y0 + H - t * H / 2); } return best;
}
