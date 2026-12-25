// finding the way outdoors: a two-metre grid of the campus, distances from the goal, green arrows on the ground and a line on the map
import * as T from '../three.module.min.js';
import { G } from './core.js';

const C = 2, X0 = -700, Z0 = -720, W = 650, H = 770, MX = new T.Matrix4(), SC = new T.Matrix4();
const S = G.S;
let cost = null, job = null, dist = null, goal = null, mesh = null, t = 0, gt = 0; export let path = null;
const cell = (x, z) => Math.floor((z - Z0) / C) * W + Math.floor((x - X0) / C), cx = i => X0 + (i % W + .5) * C, cz = i => Z0 + ((i / W | 0) + .5) * C;

/** what each cell costs to cross: 0 cannot, 10 road, 12 path, 21 lawn. Made in small portions */
function* survey() {
  const c = new Uint8Array(W * H), E = G.world.W.edge; for (let j = 0; j < H; j++) { const z = Z0 + (j + .5) * C, q = []; for (let a = 0, b = E.length - 1; a < E.length; b = a++) if ((E[a][1] > z) !== (E[b][1] > z)) q.push(E[a][0] + (z - E[a][1]) / (E[b][1] - E[a][1]) * (E[b][0] - E[a][0])); q.sort((a, b) => a - b); for (let k = 0; k + 1 < q.length; k += 2) for (let i = Math.max(0, Math.ceil((q[k] - X0) / C + .5)); i < Math.min(W, (q[k + 1] - X0) / C - 1.5); i++) c[j * W + i] = 21; } yield;
  const line = (p, r, v) => { for (let k = 1; k < p.length; k++) { const [ax, az] = p[k - 1], [bx, bz] = p[k], n = Math.ceil(Math.hypot(bx - ax, bz - az) / C); for (let s = 0; s <= n; s++) { const x = ax + (bx - ax) * s / n, z = az + (bz - az) * s / n; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const q = cell(x + i * C, z + j * C); if (c[q] > v) c[q] = v; } } } };
  for (const e of G.crowd.foot.e) line(e.p, 1, 12); for (const e of G.crowd.road.e) line(e.p, 2, 10); for (let z = -180; z < -60; z += C) for (let x = -40; x < 40; x += C) c[cell(x, z)] = 12; yield;
  const L = G.world.lk, lx = L.map(p => p[0]), lz = L.map(p => p[1]); for (let z = Math.min(...lz) - 3; z < Math.max(...lz) + 3; z += C) for (let x = Math.min(...lx) - 3; x < Math.max(...lx) + 3; x += C) if (G.world.inLake(x, z) || G.world.inLake(x + 2, z) || G.world.inLake(x - 2, z) || G.world.inLake(x, z + 2) || G.world.inLake(x, z - 2)) c[cell(x, z)] = 0; yield;
  let n = 0; for (const b of G.ruin.B) { const R = b.R + 5; for (let z = b.z - R; z <= b.z + R; z += C) for (let x = b.x - R; x <= b.x + R; x += C) { const q = cell(x, z); if (c[q] && (G.inner.wall(cx(q), cz(q), .9) || !b.rec && G.ruin.solid(cx(q), cz(q), .9, .4, 1.7, k => !k.rec))) c[q] = 0; } if (++n % 3 === 0) yield; }
  for (let i = W; i < c.length - W; i++) if (c[i] && (!c[i - 1] || !c[i + 1] || !c[i - W] || !c[i + W])) c[i] += 14; cost = c;
}
/** distances from the goal over the whole campus, a slice each frame */
function* spread(x, z) {
  while (!cost) yield; const d = new Uint32Array(W * H).fill(4e9), B = Array.from({ length: 64 }, () => []), D = [[1, 1], [-1, 1], [W, 1], [-W, 1], [W + 1, 1.414], [W - 1, 1.414], [-W + 1, 1.414], [-W - 1, 1.414]]; let left = 0, best = 1e9, seed = -1; for (let r = 0; r < 9 && seed < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const q = cell(x + i * C, z + j * C), m = i * i + j * j; if (cost[q] && m < best) { best = m; seed = q; } } if (seed < 0) return; d[seed] = 0; B[0].push(seed); left = 1;
  for (let v = 0, n = 0; left > 0; v++) { const L = B[v & 63]; for (let k = 0; k < L.length; k++) { const i = L[k]; left--; if (d[i] !== v) continue; for (const [o, w] of D) { const j = i + o, c = cost[j]; if (!c) continue; if (w > 1 && (!cost[i + (Math.abs(o) > W ? Math.sign(o) * W : o > 0 ? W : -W)] || false)) continue; const e = v + Math.round(c * w); if (e < d[j]) { d[j] = e; B[e & 63].push(j); left++; } } if (++n % 26000 === 0) yield; } B[v & 63] = []; } dist = d;
}
const run = g => { const e = performance.now() + 2.5; for (;;) { const r = g.next(); if (r.done) return true; if (performance.now() > e) return false; } };
export function reset() { cost = null; job = null; dist = null; goal = null; path = null; if (mesh) mesh.visible = false; }

/** called every frame */
export function guide(dt, h) {
  t += dt; let m = null; if (S.mode === 'human' && !G.inner.in && !G.cine) for (const q of G.marks) if (!q.y && !q.in && (!m || Math.hypot(q.x - h.x, q.z - h.z) < Math.hypot(m.x - h.x, m.z - h.z))) m = q;
  if (!m || Math.hypot(m.x - h.x, m.z - h.z) < 9) { if (mesh) mesh.visible = false; path = null; gt = 0; return; }
  if (!goal || Math.hypot(m.x - goal[0], m.z - goal[1]) > 3) { goal = [m.x, m.z]; dist = null; path = null; const g = goal; job = (function* () { if (!cost) yield* survey(); yield* spread(g[0], g[1]); })(); }
  if (job && run(job)) job = null; if (!dist) return;
  if (m.via) { const to = p => Math.hypot(p[0] - m.x, p[1] - m.z), d = Math.hypot(h.x - m.x, h.z - m.z); if (d < to(m.via[0]) + 18) { path = [[h.x, h.z], ...m.via.filter(v => to(v) < d - .5), [m.x, m.z]]; gt = 0; } }      // the last stretch is laid by hand: up steps, round what stands before the door
  if (!(m.via && path && gt === 0) && (gt -= dt) < 0) { gt = .35; let i = cell(h.x, h.z), b = i; for (let r = 1; r < 6 && dist[b] >= 4e9; r++) for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) if (dist[i + z * W + x] < dist[b]) b = i + z * W + x; const R = [[h.x, h.z]]; i = b; if (dist[i] >= 4e9) { path = null; return; } for (let n = 0; n < 900 && dist[i] > 0; n++) { let k = i; for (const o of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) if (dist[i + o] < dist[k]) k = i + o; if (k === i) break; i = k; R.push([cx(i), cz(i)]); } R.push([m.x, m.z]); if (R.length > 3) R.splice(1, 1); for (let k = 0; k < 6; k++) for (let j = 1; j < R.length - 1; j++) { const x = (R[j - 1][0] + R[j][0] * 2 + R[j + 1][0]) / 4, z = (R[j - 1][1] + R[j][1] * 2 + R[j + 1][1]) / 4; if (cost[cell(x, z)]) R[j] = [x, z]; } path = R; }
  if (!mesh) { const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute([-.16, 0, -.10, 0, 0, .10, 0, 0, -.01, .16, 0, -.10], 3)); s.setIndex([0, 1, 2, 2, 1, 3]); mesh = new T.InstancedMesh(s, new T.MeshBasicMaterial({ color: new T.Color(.62, 1.05, .22), transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide, fog: false }), 28); mesh.frustumCulled = false; mesh.renderOrder = 3; G.scene.add(mesh); }
  let n = 0; if (path) { const far = !!S.ride, gap = far ? 4.4 : 2.2, k = far ? 4.6 : 2.6, ph = t * (far ? 1.4 : 1) % 1; let d = -ph * gap - (far ? 3 : 1.2), px = h.x, pz = h.z; for (let i = 1; i < path.length && n < 26; i++) { const [x, z] = path[i], l = Math.hypot(x - px, z - pz); let a = 0; while (d + l - a >= gap && n < 26) { a += gap - d; d = 0; const f = a / l; MX.makeRotationY(Math.atan2(x - px, z - pz)).multiply(SC.makeScale(k, 1, k * 1.7)).setPosition(px + (x - px) * f, .09 + Math.max(G.inner.floor(px + (x - px) * f, pz + (z - pz) * f, 160), G.inner.floor(px + (x - px) * f + (x - px) / l * .4, pz + (z - pz) * f + (z - pz) / l * .4, 160)), pz + (z - pz) * f); mesh.setMatrixAt(n++, MX); } d += l - a; px = x; pz = z; } }
  mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true;
}
