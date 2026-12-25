// what stands lower than a person on the open ground: hedges, planters, kerbed terraces. Read off the drawn shapes once, so that what is seen is what is walked on.
const S = .25, N = 64, T = S * N;      // cells of 25 cm in tiles of 16 m; one byte: height in 2.5 cm, top bit for green
export class Low {
  constructor(world) { this.w = world; this.t = new Map(); }
  key(i, j) { return (i + 512) * 1024 + j + 512; }
  /** quads: x, y, z of four corners each; col: r, g, b, _ of each quad */
  add(pos, col, n) {
    for (let q = 0; q < n; q++) { const o = q * 12; let y1 = -9, y0 = 9; for (let k = 1; k < 12; k += 3) { const y = pos[o + k]; if (y > y1) y1 = y; if (y < y0) y0 = y; } if (y1 < .06) continue; if (y1 - y0 > .5 && (y0 < .5 ? y1 > .6 : y0 < 1.3 && y1 > 1.7)) this.wall(pos, o, y1); if (y1 > 2.3 || y1 - y0 > .5) continue; const c = q * 4, g = col[c + 1] > Math.max(col[c], col[c + 2]) + 3 ? 128 : 0;
      for (const [a, b, d] of [[0, 3, 6], [0, 6, 9]]) this.tri(pos[o + a], pos[o + a + 2], pos[o + b], pos[o + b + 2], pos[o + d], pos[o + d + 2], pos[o + a + 1], pos[o + b + 1], pos[o + d + 1], g); }
  }
  /** an upright face: walls, pillars, posts, seen from above as a line */
  wall(pos, o, y1) { let ax = pos[o], az = pos[o + 2], bx = ax, bz = az, d = 0; for (let a = 0; a < 12; a += 3) for (let b = a + 3; b < 12; b += 3) { const q = (pos[o + a] - pos[o + b]) ** 2 + (pos[o + a + 2] - pos[o + b + 2]) ** 2; if (q > d) { d = q; ax = pos[o + a]; az = pos[o + a + 2]; bx = pos[o + b]; bz = pos[o + b + 2]; } } d = Math.sqrt(d); if (d < .05) return; for (let k = 0; k < 12; k += 3) if (Math.abs((pos[o + k] - ax) * (bz - az) - (pos[o + k + 2] - az) * (bx - ax)) > .12 * d) return;      // not upright
    const n = Math.ceil(d / .15), h = Math.min(100, Math.round(y1 * 40)); for (let q = 0; q <= n; q++) this.put(Math.floor((ax + (bx - ax) * q / n) / S), Math.floor((az + (bz - az) * q / n) / S), h, 0); }
  put(i, j, h, g) { const k = this.key(i >> 6, j >> 6); let t = this.t.get(k); if (!t) this.t.set(k, t = new Uint8Array(N * N)); const m = (j & 63) * N + (i & 63); if (h > (t[m] & 127)) t[m] = h | g; }
  tri(ax, az, bx, bz, cx, cz, ay, by, cy, g) {
    const D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (Math.abs(D) < 1e-4) return; const i0 = Math.floor(Math.min(ax, bx, cx) / S), i1 = Math.floor(Math.max(ax, bx, cx) / S), j0 = Math.floor(Math.min(az, bz, cz) / S), j1 = Math.floor(Math.max(az, bz, cz) / S);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + .5) * S, z = (j + .5) * S, u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / D, v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / D; if (u < -1e-3 || v < -1e-3 || u + v > 1.001) continue; this.put(i, j, Math.min(127, Math.round((ay + u * (by - ay) + v * (cy - ay)) * 40)), g); }
  }
  raw(i, j) { const t = this.t.get(this.key(i >> 6, j >> 6)); return t ? t[(j & 63) * N + (i & 63)] : 0; }
  /** trodden flat by the bird or a car? */
  flat(x, z) { const w = this.w, n = w.sN, i = (x + 800) / 1600 * n | 0, j = (z + 800) / 1600 * n | 0; return w.sD[(j * n + i) * 2] > 100; }
  at(x, z) { const v = this.raw(Math.floor(x / S), Math.floor(z / S)); return v && this.flat(x, z) ? 0 : v; }
  /** height of stone to stand on */
  floor(x, z) { const v = this.at(x, z); return v && v < 128 && v <= 34 ? v / 40 : 0; }
  hedge(x, z) { const v = this.at(x, z); return v > 142 ? (v & 127) / 40 : 0; }
  /** too high to step over from height y: hedges from .66 m, stone steps up to .82 m */
  stop(v, y) { return v > 0 && (v & 127) / 40 > y + (v > 127 ? .5 : .82); }
  hit(x, z, r = 0, y = 0) { for (let j = Math.floor((z - r) / S); j <= Math.floor((z + r) / S); j++) for (let i = Math.floor((x - r) / S); i <= Math.floor((x + r) / S); i++) if (this.stop(this.raw(i, j), y) && !this.flat((i + .5) * S, (j + .5) * S)) return true; return false; }
  /** keep a walker with radius R out of what is too high for him; returns the ground under him, or null when there is no way */
  walk(h, ox, oz, R) {
    if (this.stop(this.at(ox, oz), h.y)) return 0;      // caught in the middle: let him out
    let { x, z } = h; for (let n = 0; n < 3; n++) { let hit = false; const X = Math.floor(x / S), Z = Math.floor(z / S); for (let j = Z - 2; j <= Z + 2; j++) for (let i = X - 2; i <= X + 2; i++) { if (!this.stop(this.raw(i, j), h.y) || this.flat((i + .5) * S, (j + .5) * S)) continue; const px = Math.max(i * S, Math.min(x, i * S + S)), pz = Math.max(j * S, Math.min(z, j * S + S)), dx = x - px, dz = z - pz, d = Math.hypot(dx, dz); if (d >= R) continue; hit = true; if (d < 1e-4) return null; x = px + dx / d * R; z = pz + dz / d * R; } if (!hit) break; }
    if (this.stop(this.at(x, z), h.y)) return null; h.x = x; h.z = z; return (this.at(x, z) & 127) / 40;
  }
}
