// street details for 蒜鸟出动: e-bikes, shared bikes, a small car, the campus shuttle, sorted bins and other kerbside things.
// Same shape code and vertex layout as cars.js (position, normal, aC, aM, uv), so every type here can join Cars as one more
// instanced type, be thrown and crushed like the rest, and block the student like a parked car.
// Axes as in cars.js: nose (or the labelled front) along +X, up +Y, the vehicle's right side is +Z, origin on the ground
// under the middle. Metres. Colours are linear. Paint codes in aM.x: 0 own colour, 1 takes the instance colour, 4 lamp, 5 tail lamp.
import * as T from '../three.module.min.js';
const TAU = Math.PI * 2, lin = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };

/** turn every triangle so that its front agrees with its normals; a lofted body came out inside out and took a grey sheen instead of its paint */
export function face_(P, N, I) { for (let j = 0; j < I.length; j += 3) { const a = I[j] * 3, b = I[j + 1] * 3, c = I[j + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; if ((uy * vz - uz * vy) * (N[a] + N[b] + N[c]) + (uz * vx - ux * vz) * (N[a + 1] + N[b + 1] + N[c + 1]) + (ux * vy - uy * vx) * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) { const t = I[j + 1]; I[j + 1] = I[j + 2]; I[j + 2] = t; } } return I; }
// ---------------------------------------------------------------- the shape builder (cars.js Geo, plus parts and a few shapes)
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.u = []; this.i = []; this.t = []; this.names = ['body']; this.tag = 0; }
  /** later shapes belong to this part (body, steer, wheelF, cab ...); returns this */
  part(name = 'body') { let k = this.names.indexOf(name); if (k < 0) { k = this.names.length; this.names.push(name); } this.tag = k; return this; }
  vert(x, y, z, nx, ny, nz, c, m, r, u = -1, v = 0) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(...c); this.m.push(m, r); this.u.push(u, v); this.t.push(this.tag); return this.p.length / 3 - 1; }
  /** closed rings of points along the body, smooth across and along (as cars.js) */
  loft(R, c, m = 0, r = .3, caps = true) {
    const n = R[0].length, L = R.length, b = this.p.length / 3, N = []; for (let i = 0; i < L; i++) for (let j = 0; j < n; j++) { const a = R[i][(j + 1) % n], d = R[i][(j + n - 1) % n], e = R[Math.min(L - 1, i + 1)][j], f = R[Math.max(0, i - 1)][j]; const ux = a[0] - d[0], uy = a[1] - d[1], uz = a[2] - d[2], vx = e[0] - f[0], vy = e[1] - f[1], vz = e[2] - f[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; N.push([x / l, y / l, z / l]); }
    let cx = 0, cy = 0, cz = 0; for (const o of R) for (const q of o) { cx += q[0]; cy += q[1]; cz += q[2]; } cx /= L * n; cy /= L * n; cz /= L * n; let s = 0; for (let i = 0; i < L; i++) for (let j = 0; j < n; j++) { const q = R[i][j], w = N[i * n + j]; s += (q[1] - cy) * w[1] + (q[2] - cz) * w[2]; } const g = s < 0 ? -1 : 1;
    for (let i = 0; i < L; i++) for (let j = 0; j < n; j++) { const q = R[i][j], w = N[i * n + j]; this.vert(q[0], q[1], q[2], w[0] * g, w[1] * g, w[2] * g, c, m, r); }
    for (let i = 0; i + 1 < L; i++) for (let j = 0; j < n; j++) { const a = b + i * n + j, d = b + i * n + (j + 1) % n; this.i.push(a, d, d + n, a, d + n, a + n); }
    if (caps) for (const [i, k] of [[0, -1], [L - 1, 1]]) { const e = this.p.length / 3; for (const q of R[i]) this.vert(q[0], q[1], q[2], k, 0, 0, c, m, r); for (let j = 1; j + 1 < n; j++) this.i.push(e, e + j, e + j + 1); }
    return this;
  }
  box(x0, x1, y0, y1, z0, z1, c, m = 0, r = .6, t = 0) {      // t narrows the top
    const V = (x, y, z) => [x ? x1 - (y ? t : 0) : x0 + (y ? t : 0), y ? y1 : y0, z ? z1 - (y ? t : 0) : z0 + (y ? t : 0)]; for (const [n, a] of [[[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]], [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]], [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]]]) { const e = this.p.length / 3; for (const q of a) this.vert(...V(...q), ...n, c, m, r); this.i.push(e, e + 1, e + 2, e, e + 2, e + 3); }
    return this;
  }
  /** flat picture from the decal sheet. a: top left corner as seen, u: to the right, v: downward */
  decal(a, u, v, uv, m = 0) { uv = [uv[0] + .003, uv[1] + .004, uv[2] - .003, uv[3] - .004]; const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n), e = this.p.length / 3; for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) this.vert(a[0] + u[0] * s + v[0] * t, a[1] + u[1] * s + v[1] * t, a[2] + u[2] * s + v[2] * t, n[0] / l, n[1] / l, n[2] / l, [1, 1, 1], m, .5, uv[0] + (uv[2] - uv[0]) * s, uv[1] + (uv[3] - uv[1]) * t); this.i.push(e, e + 1, e + 2, e, e + 2, e + 3); return this; }
  cyl(a, b, r0, r1, n, c, m = 0, r = .6, cap = true) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A).normalize(), x = new T.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(), y = d.clone().cross(x), e = this.p.length / 3; for (let i = 0; i <= n; i++) { const t = i / n * TAU, X = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y, Math.sin(t)); for (const [o, q] of [[A, r0], [B, r1]]) this.vert(o.x + X.x * q, o.y + X.y * q, o.z + X.z * q, X.x, X.y, X.z, c, m, r); } for (let i = 0; i < n; i++) { const k = e + i * 2; this.i.push(k, k + 2, k + 3, k, k + 3, k + 1); } if (cap) for (const [o, q, s] of [[A, r0, -1], [B, r1, 1]]) { if (q < .01) continue; const f = this.p.length / 3; for (let i = 0; i < n; i++) { const t = i / n * TAU, X = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y, Math.sin(t)); this.vert(o.x + X.x * q, o.y + X.y * q, o.z + X.z * q, d.x * s, d.y * s, d.z * s, c, m, r); } for (let i = 1; i + 1 < n; i++) this.i.push(f, f + i, f + i + 1); } return this; }
  /** car wheel along z (as cars.js) */
  wheel(x, z, r, w, n, s = Math.sign(z)) { this.cyl([x, r, z - w / 2], [x, r, z + w / 2], r, r, n, BK, 0, .9); if (n > 8) { const o = z + s * (w / 2 + .004); this.cyl([x, r, o - s * .02], [x, r, o], r * .68, r * .62, n, [.50, .51, .53], 0, .3); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, k = [Math.cos(a + .3) * r * .40, Math.sin(a + .3) * r * .40]; this.cyl([x + k[0], r + k[1], o], [x + k[0], r + k[1], o + s * .004], r * .13, r * .13, 6, [.04, .04, .045], 0, .8); } } return this; }
  /** a bent tube through points, smooth at the joints */
  pipe(P, r, n, c, m = 0, rr = .5) { const L = P.length, e = this.p.length / 3, V3 = q => new T.Vector3(...q); let N0 = null; for (let i = 0; i < L; i++) { const t = V3(P[Math.min(L - 1, i + 1)]).sub(V3(P[Math.max(0, i - 1)])).normalize(); if (!N0) { N0 = new T.Vector3(Math.abs(t.y) > .9 ? 1 : 0, Math.abs(t.y) > .9 ? 0 : 1, 0).cross(t).normalize(); } else { N0.sub(t.clone().multiplyScalar(N0.dot(t))).normalize(); } const B = t.clone().cross(N0); for (let j = 0; j <= n; j++) { const a = j / n * TAU, X = N0.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); this.vert(P[i][0] + X.x * r, P[i][1] + X.y * r, P[i][2] + X.z * r, X.x, X.y, X.z, c, m, rr); } } for (let i = 0; i + 1 < L; i++) for (let j = 0; j < n; j++) { const a = e + i * (n + 1) + j; this.i.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } return this; }
  /** ring in the x-y plane round (x, y, z): a tyre or a rim */
  torus(x, y, z, R, r, nR, nr, c, m = 0, rr = .8, sz = 1) { const e = this.p.length / 3; for (let i = 0; i <= nR; i++) { const a = i / nR * TAU, ca = Math.cos(a), sa = Math.sin(a); for (let j = 0; j <= nr; j++) { const b = j / nr * TAU, cb = Math.cos(b), sb = Math.sin(b); this.vert(x + ca * (R + r * cb), y + sa * (R + r * cb), z + r * sb * sz, ca * cb, sa * cb, sb, c, m, rr); } } for (let i = 0; i < nR; i++) for (let j = 0; j < nr; j++) { const a = e + i * (nr + 1) + j, b = a + nr + 1; this.i.push(a, b, a + 1, a + 1, b, b + 1); } return this; }
  ball(x, y, z, r, n, c, m = 0, rr = .6, sy = 1) { const e = this.p.length / 3, h = n >> 1; for (let j = 0; j <= h; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, b = j / h * Math.PI, X = Math.sin(b) * Math.cos(a), Y = Math.cos(b), Z = Math.sin(b) * Math.sin(a); this.vert(x + X * r, y + Y * r * sy, z + Z * r, X, Y, Z, c, m, rr); } for (let j = 0; j < h; j++) for (let i = 0; i < n; i++) { const k = e + j * (n + 1) + i; this.i.push(k, k + n + 2, k + 1, k, k + n + 1, k + n + 2); } return this; }
  /** shapes made inside f() are moved by the matrix M */
  xf(M, f) { const e = this.p.length / 3; f(); const nm = new T.Matrix3().getNormalMatrix(M), v = new T.Vector3(); for (let i = e; i < this.p.length / 3; i++) { v.fromArray(this.p, i * 3).applyMatrix4(M).toArray(this.p, i * 3); v.fromArray(this.n, i * 3).applyMatrix3(nm).normalize().toArray(this.n, i * 3); } return this; }
  /** triangles of the parts that pass keep(name), moved by -at */
  geo(keep = n => n !== 'cab', at = [0, 0, 0]) {
    const map = new Int32Array(this.t.length).fill(-1), P = [], N = [], C = [], M = [], U = [], I = []; let k = 0; const ok = this.names.map(keep);
    for (let j = 0; j < this.i.length; j += 3) { const a = this.i[j], b = this.i[j + 1], c = this.i[j + 2]; if (!ok[this.t[a]] || !ok[this.t[b]] || !ok[this.t[c]]) continue; for (const q of [a, b, c]) { if (map[q] < 0) { map[q] = k++; P.push(this.p[q * 3] - at[0], this.p[q * 3 + 1] - at[1], this.p[q * 3 + 2] - at[2]); N.push(this.n[q * 3], this.n[q * 3 + 1], this.n[q * 3 + 2]); C.push(this.c[q * 3], this.c[q * 3 + 1], this.c[q * 3 + 2]); M.push(this.m[q * 2], this.m[q * 2 + 1]); U.push(this.u[q * 2], this.u[q * 2 + 1]); } I.push(map[q]); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aM', new T.Float32BufferAttribute(M, 2)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(face_(P, N, I)); return g;
  }
  /** what cars.js calls: the whole thing, without the inside of the cab */
  done() { const cab = this.names.includes('cab'); return this.geo(n => n !== 'cab' && !(cab && n === 'wheelS')); }
}
const rotAt = (axis, ang, at) => new T.Matrix4().makeTranslation(...at).multiply(new T.Matrix4().makeRotationAxis(new T.Vector3(...axis).normalize(), ang)).multiply(new T.Matrix4().makeTranslation(-at[0], -at[1], -at[2]));
// a rounded cross-section: half widths at the sill and at the shoulder (cars.js ring)
export const ring = (x, y0, y1, w0, w1, k = .10, n = 3) => { const L = [], h = y1 - y0; k = Math.min(k, h * .45, w1 * .5); for (const [cy, cz, a0, w] of [[y1 - k, w1 - k, 0, 1], [y1 - k, -(w1 - k), 1, 1], [y0 + k * .7, -(w0 - k * .7), 2, .7], [y0 + k * .7, w0 - k * .7, 3, .7]]) for (let i = 0; i <= n; i++) { const s = Math.sin(i / n * Math.PI / 2), c = Math.cos(i / n * Math.PI / 2); L.push([x, cy + (a0 === 0 ? s : a0 === 1 ? c : a0 === 2 ? -s : -c) * k * w, cz + (a0 === 0 ? c : a0 === 1 ? -s : a0 === 2 ? -c : s) * k * w]); } return L; };

// ---------------------------------------------------------------- colours and the decal sheet
const BK = [.022, .022, .024], DK = [.045, .045, .05], GY = [.24, .25, .26], AL = [.55, .56, .58], CH = [.72, .73, .75], W1 = [1, 1, 1], GL = [.028, .036, .044], LMP = [.9, .92, .95], TL = [.45, .02, .02];
const WH = lin('#e9ebe8'), CREAM = lin('#d9d2bf'), RUB = [.03, .03, .032];
export const BIN = { blue: lin('#1f5aa6'), red: lin('#c41f28'), green: lin('#2c8a3c'), grey: lin('#50565c') };
// rows of 128 px on a 1024 sheet; [u0, v0, u1, v1] with v down the canvas
const R = (row, a, b) => [a, row / 8, b, (row + 1) / 8];
export const SHEET = { recy: R(0, 0, .5), harm: R(0, .5, 1), food: R(1, 0, .5), rest: R(1, .5, 1), scan: R(2, 0, .5), tour: R(2, .5, 1), plateE: R(3, 0, .25), plateC: R(3, .25, .5), slow: R(3, .5, 1), charge: R(4, 0, .5), parcel: R(4, .5, 1), deliv: R(5, 0, .5), fire: R(5, .5, .75), rule: R(5, .75, 1), drinks: R(6, 0, 1), qr: [0, .875, .125, 1], sign: [.125, .875, .25, 1], water: R(7, .25, .75), num: R(7, .75, 1) };
/** draws the sheet; pass the browser's document (the game can share it with its other canvases) */
export function sheet(doc = globalThis.document) {
  const c = doc.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d'), F = 'Suan,"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif';
  const cell = (k, bg, fg, txt, size = 76, font = F, edge) => { const [u0, v0, u1, v1] = SHEET[k], X = u0 * 1024, Y = v0 * 1024, W = (u1 - u0) * 1024, H = (v1 - v0) * 1024; x.fillStyle = bg; x.fillRect(X, Y, W, H); if (edge) { x.strokeStyle = edge; x.lineWidth = 6; x.strokeRect(X + 8, Y + 8, W - 16, H - 16); } x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = size; x.font = `${s}px ${font}`; const w = x.measureText(txt).width; if (w > W - 40) { s *= (W - 40) / w; x.font = `${s}px ${font}`; } x.fillText(txt, X + W / 2, Y + H / 2 + 4); };
  cell('recy', '#1f5aa6', '#fff', '可回收物'); cell('harm', '#c41f28', '#fff', '有害垃圾'); cell('food', '#2c8a3c', '#fff', '厨余垃圾'); cell('rest', '#50565c', '#fff', '其他垃圾');
  cell('scan', '#ffffff', '#1d2a36', '扫码骑行', 84); cell('tour', '#f4f6f2', '#1f7a3e', '校园观光车 · 南湖', 70);
  cell('plateE', '#e9f6ee', '#0f5c2e', '鄂A 52T0', 48, '"Arial",sans-serif', '#0f5c2e'); cell('plateC', '#1746a8', '#fff', '鄂A·N7S0D', 46, '"Arial",sans-serif', '#fff');
  cell('slow', '#ffffff', '#c41f28', '校内限速 5 km/h', 62, F, '#c41f28'); cell('charge', '#1e6fc0', '#fff', '充电桩 · 扫码充电', 64); cell('parcel', '#20563a', '#f2f0e6', '快递柜 · 取件请扫码', 60);
  cell('deliv', '#f2b71d', '#2a1a08', '蒜送达 · 外卖', 74); cell('fire', '#c41f28', '#fff', '消防', 74); cell('rule', '#fbfbf6', '#33383d', '垃圾分类', 60, F, '#33383d'); cell('water', '#c41f28', '#fff', '施工 请绕行', 70); cell('num', '#fbfbf6', '#111', '0074', 70, '"Arial",sans-serif');
  // drinks behind the glass: four shelves of bottles and cans
  { const [u0, v0, u1, v1] = SHEET.drinks, X = u0 * 1024, Y = v0 * 1024, W = (u1 - u0) * 1024, H = (v1 - v0) * 1024, P = ['#d8312b', '#f0c419', '#3a9a4a', '#2a6fc0', '#f08a24', '#e8e8e8', '#7a3a1a', '#c2187a']; x.fillStyle = '#cfe6ee'; x.fillRect(X, Y, W, H); for (let r = 0; r < 2; r++) { x.fillStyle = '#9aaab2'; x.fillRect(X, Y + r * 64 + 58, W, 6); for (let k = 0; k < 24; k++) { const bx = X + 10 + k * 42, by = Y + r * 64 + 8, col = P[(k * 5 + r * 3) % P.length], can = (k + r) % 3 === 0; x.fillStyle = col; if (can) x.fillRect(bx, by + 18, 28, 32); else { x.fillRect(bx + 4, by + 12, 22, 38); x.fillRect(bx + 10, by + 2, 10, 12); } x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(bx + 6, by + (can ? 26 : 22), 6, 18); } } }
  // a QR code look (not a real code)
  { const [u0, v0] = SHEET.qr, X = u0 * 1024, Y = v0 * 1024; x.fillStyle = '#fff'; x.fillRect(X, Y, 128, 128); let s = 7; for (let i = 0; i < 25; i++) for (let j = 0; j < 25; j++) { s = (s * 16807) % 2147483647; const f = (i < 7 && j < 7) || (i > 17 && j < 7) || (i < 7 && j > 17); if (f ? ((i % 18 === 0 || i % 18 === 6 || j % 18 === 0 || j % 18 === 6) || (i % 18 > 1 && i % 18 < 5 && j % 18 > 1 && j % 18 < 5)) : s % 2) { x.fillStyle = '#111'; x.fillRect(X + 2 + i * 4.96, Y + 2 + j * 4.96, 5, 5); } } }
  // round speed sign: transparent outside the disc
  { const [u0, v0] = SHEET.sign, X = u0 * 1024 + 64, Y = v0 * 1024 + 64; x.clearRect(X - 64, Y - 64, 128, 128); x.beginPath(); x.arc(X, Y, 62, 0, TAU); x.fillStyle = '#c41f28'; x.fill(); x.beginPath(); x.arc(X, Y, 48, 0, TAU); x.fillStyle = '#fff'; x.fill(); x.fillStyle = '#111'; x.font = 'bold 66px "Arial",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('5', X, Y + 4); }
  const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
// decal on a face that looks along +x, -x, +z or -z: centre (x, y, z), width w, height h
const face = (g, dir, x, y, z, w, h, uv) => { const e = .004; if (dir === 'x') g.decal([x + e, y + h / 2, z + w / 2], [0, 0, -w], [0, -h, 0], uv); else if (dir === '-x') g.decal([x - e, y + h / 2, z - w / 2], [0, 0, w], [0, -h, 0], uv); else if (dir === 'z') g.decal([x - w / 2, y + h / 2, z + e], [w, 0, 0], [0, -h, 0], uv); else if (dir === '-z') g.decal([x + w / 2, y + h / 2, z - e], [-w, 0, 0], [0, -h, 0], uv); else g.decal([x - w / 2, y + e, z - h / 2], [w, 0, 0], [0, 0, h], uv); };

// ---------------------------------------------------------------- two-wheelers
// a spoked or three-spoke wheel in the x-y plane at (x, r), for bikes
function bikeWheel(g, x, r, hi, kind, hub = AL) {
  const nR = hi ? 22 : 9, tyre = kind === 'fat' ? .052 : .024; g.torus(x, r, 0, r - tyre, tyre, nR, hi ? 6 : 3, RUB, 0, .92, kind === 'fat' ? 1.1 : 1);
  if (kind === 'fat') { g.cyl([x, r, -.048], [x, r, .048], r * .62, r * .62, nR, hub, 0, .35); if (hi) { g.torus(x, r, .05, r * .44, .012, 14, 3, hub, 0, .35); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; for (const s of [1, -1]) g.cyl([x + Math.cos(a) * r * .14, r + Math.sin(a) * r * .14, s * .05], [x + Math.cos(a) * r * .44, r + Math.sin(a) * r * .44, s * .05], .014, .014, 4, hub, 0, .4, false); } } g.cyl([x, r, -.085], [x, r, .085], r * .2, r * .2, 10, GY, 0, .5); return; }
  g.torus(x, r, 0, r - tyre * 2 - .01, .011, nR, 3, hub, 0, .3);
  if (kind === 'mag') { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; g.cyl([x + Math.cos(a) * .05, r + Math.sin(a) * .05, 0], [x + Math.cos(a) * (r - .06), r + Math.sin(a) * (r - .06), 0], .022, .014, hi ? 6 : 3, CH, 0, .4, false); } }
  else if (hi) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, s = i % 2 ? 1 : -1; g.cyl([x, r, s * .03], [x + Math.cos(a) * (r - .05), r + Math.sin(a) * (r - .05), 0], .003, .003, 3, CH, 0, .3, false); }
  g.cyl([x, r, -.05], [x, r, .05], .035, .035, 8, AL, 0, .4);
}
/** 电动车: the step-through e-bike every student rides; box: with a delivery box on the back */
function ebike(h, box = false) {
  const g = new Geo(), n = h ? 3 : 1, frame = box ? lin('#2b2f33') : W1, fm = box ? 0 : 1, rx = -.58, fx = .64, r = .25, head = [.47, .98, 0], axle = [fx, r, 0];
  g.part('wheelR'); bikeWheel(g, rx, r, h, 'fat'); g.part('body');
  g.cyl([rx, r, .02], [rx, r, .095], .11, .11, h ? 14 : 6, GY, 0, .5);                                   // hub motor
  // rear body under the seat, floor board, leg shield
  g.loft([[-.86, .54, .70, .07], [-.80, .46, .76, .14], [-.50, .40, .80, .17], [-.16, .38, .78, .16], [-.04, .36, .66, .12]].map(q => ring(q[0], q[1], q[2], q[3], q[3], .05, n)), frame, fm, .28);
  g.box(-.10, .34, .28, .36, -.15, .15, DK, 0, .8); if (h) for (let k = 0; k < 5; k++) g.box(-.06 + k * .08, -.02 + k * .08, .36, .365, -.13, .13, GY, 0, .6);
  g.loft([[.30, .30, .92, .14], [.38, .32, .98, .17], [.46, .44, 1.0, .15], [.50, .62, .96, .10]].map(q => ring(q[0], q[1], q[2], q[3], q[3], .045, n)), frame, fm, .28);
  g.cyl([-.04, .34, 0], [.32, .33, 0], .045, .045, 6, DK);                                                 // keel under the board
  g.loft([[-.74, .76, .85, .11], [-.60, .76, .88, .14], [-.20, .76, .87, .14], [-.06, .75, .82, .10]].map(q => ring(q[0], q[1], q[2], q[3], q[3], .04, n)), DK, 0, .75);   // seat
  for (const s of [1, -1]) g.cyl([rx + .04, r + .02, s * .10], [-.40, .58, s * .12], .018, .016, 6, GY);   // shocks
  g.box(-.98, -.66, .74, .76, -.12, .12, BK); for (const s of [1, -1]) g.cyl([-.98, .75, s * .11], [-.74, .52, s * .12], .012, .012, 4, BK);   // rack
  g.box(-.88, -.84, .58, .66, -.09, .09, TL, 5, .15); face(g, '-x', -.885, .46, 0, .20, .10, SHEET.plateE);
  g.pipe(Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (.95 - i * .1); return [rx + Math.cos(a) * .30, r + Math.sin(a) * .30, 0]; }), .055, n * 2 + 2, frame, fm, .3);   // rear mudguard
  if (h) { g.cyl([-.02, .30, -.17], [-.02, .30, .17], .016, .016, 6, GY); for (const s of [1, -1]) { g.cyl([-.02, .30, s * .17], [-.02 + .12 * s, .20 + .05 * s, s * .17], .012, .012, 4, GY); g.box(-.02 + .12 * s - .05, -.02 + .12 * s + .05, .18 + .05 * s, .21 + .05 * s, s * .17 - .04, s * .17 + .04, BK); } }   // pedals, the rule says it has them
  g.cyl([-.30, .30, -.13], [-.42, .02, -.20], .012, .012, 4, GY);                                         // side stand
  if (box) { g.box(-1.02, -.56, .77, 1.27, -.23, .23, W1, 1, .35, .01); g.box(-1.03, -.55, 1.27, 1.30, -.24, .24, W1, 1, .35); for (const s of [1, -1]) face(g, s > 0 ? 'z' : '-z', -.79, 1.05, s * .23, .42, .12, SHEET.deliv); face(g, '-x', -1.02, 1.05, 0, .42, .12, SHEET.deliv); }
  // steering: column, fork, bars, mirrors, headlamp, basket, front mudguard; front wheel rides on it
  g.part('steer');
  for (const s of [1, -1]) g.cyl([head[0] + .02, head[1] - .20, s * .065], [fx, r, s * .065], .022, .02, 6, AL, 0, .35);
  g.cyl([head[0] - .03, head[1] - .05, 0], [head[0] + .03, head[1] - .30, 0], .04, .04, 8, DK);
  g.loft([[.36, .99, 1.10, .16], [.44, 1.0, 1.13, .18], [.54, .95, 1.06, .13]].map(q => ring(q[0], q[1], q[2], q[3], q[3], .04, n)), frame, fm, .28);
  g.box(.54, .58, .99, 1.06, -.08, .08, LMP, 4, .1, .01);
  g.cyl([.42, 1.11, -.33], [.42, 1.11, .33], .014, .014, 6, BK); for (const s of [1, -1]) { g.cyl([.42, 1.11, s * .24], [.42, 1.11, s * .34], .02, .02, 6, RUB, 0, .9); g.box(.39, .45, 1.08, 1.10, s * .19 - .02, s * .19 + .02, BK); if (h) { g.cyl([.40, 1.12, s * .22], [.36, 1.30, s * .28], .006, .006, 3, BK); g.cyl([.355, 1.33, s * .29], [.375, 1.33, s * .29], .05, .05, 8, BK, 0, .2); } }
  { const x0 = .60, x1 = .86, y0 = .80, y1 = 1.00, w = .17, b = (a, c, d, e, f, k) => g.box(a, c, d, e, f, k, DK, 0, .6); b(x0, x1, y0, y0 + .015, -w, w); if (h) { for (let k = 0; k < 4; k++) { const y = y0 + .05 + k * .05; b(x0, x0 + .012, y, y + .01, -w, w); b(x1 - .012, x1, y, y + .01, -w, w); b(x0, x1, y, y + .01, -w, -w + .012); b(x0, x1, y, y + .01, w - .012, w); } for (const z of [-w, w]) for (const xx of [x0, x1]) b(xx - .006, xx + .006, y0, y1, z - .006, z + .006); b(x0, x0 + .012, y1 - .015, y1, -w, w); b(x1 - .012, x1, y1 - .015, y1, -w, w); b(x0, x1, y1 - .015, y1, -w, -w + .012); b(x0, x1, y1 - .015, y1, w - .012, w); } else { b(x0, x1, y0, y1, -w, -w + .01); b(x0, x1, y0, y1, w - .01, w); b(x1 - .01, x1, y0, y1, -w, w); b(x0, x0 + .01, y0, y1, -w, w); } g.cyl([.52, .96, 0], [x0, .90, 0], .012, .012, 4, DK); }
  g.pipe(Array.from({ length: 6 }, (_, i) => { const a = Math.PI * (.18 + i * .12); return [fx + Math.cos(a) * .29, r + Math.sin(a) * .29, 0]; }), .05, n * 2 + 2, frame, fm, .3);
  g.part('wheelF'); bikeWheel(g, fx, r, h, 'fat'); g.part('body');
  return g;
}
/** 共享单车: the sturdy shared bike, painted in the instance colour */
function bike(h) {
  const g = new Geo(), n = h ? 6 : 3, P = W1, rx = -.52, fx = .54, r = .31, bb = [-.06, .30], st = [-.22, .80], ht = [.40, .90], hb = [.44, .72];
  g.part('wheelR'); bikeWheel(g, rx, r, h, 'mag'); g.part('body');
  for (const s of [1, -1]) { g.cyl([bb[0], bb[1], s * .03], [rx, r, s * .05], .02, .016, n, P, 1, .3); g.cyl([st[0] + .02, st[1] - .08, s * .025], [rx, r, s * .05], .016, .014, n, P, 1, .3); }
  g.pipe([[hb[0], hb[1], 0], [.30, .52, 0], [.12, .34, 0], [bb[0], bb[1], 0]], .036, n + 2, P, 1, .3);    // step-through down tube
  g.cyl([bb[0], bb[1], 0], [st[0], st[1], 0], .032, .03, n + 2, P, 1, .3);
  g.cyl([st[0], st[1] - .05, 0], [st[0] - .03, st[1] + .12, 0], .016, .016, 6, AL, 0, .3);                  // seat post
  g.loft([[-.37, .93, .99, .07], [-.30, .93, 1.0, .09], [-.18, .93, .99, .06], [-.10, .94, .975, .025]].map(q => ring(q[0], q[1], q[2], q[3], q[3], .025, h ? 2 : 1)), DK, 0, .7);
  g.box(-.54, .02, .25, .40, .05, .10, GY, 0, .5);                                                       // chain cover
  g.cyl([bb[0], bb[1], -.07], [bb[0], bb[1], .11], .05, .05, 10, DK);
  if (h) for (const s of [1, -1]) { const a = s > 0 ? .6 : .6 + Math.PI, px = bb[0] + Math.cos(a) * .16, py = bb[1] + Math.sin(a) * .16; g.cyl([bb[0], bb[1], s * .09], [px, py, s * .12], .012, .012, 4, GY); g.box(px - .05, px + .05, py - .012, py + .012, s * .12 - .05, s * .12 + .05, BK); }
  g.pipe(Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (.95 - i * .1); return [rx + Math.cos(a) * .36, r + Math.sin(a) * .36, 0]; }), .03, n, CREAM, 0, .4);
  g.box(-.74, -.40, .70, .79, -.11, .11, WH, 0, .35, .01); face(g, 'y', -.57, .79, 0, .11, .11, SHEET.qr); face(g, '-x', -.741, .74, 0, .12, .055, SHEET.num);   // smart lock
  g.box(-.76, -.72, .60, .66, -.04, .04, TL, 5, .15);
  g.cyl([-.30, .30, .07], [-.40, .03, .16], .012, .012, 4, GY);
  g.part('steer');
  g.cyl([ht[0], ht[1], 0], [hb[0], hb[1], 0], .03, .03, n, P, 1, .3);
  for (const s of [1, -1]) g.cyl([hb[0] + .01, hb[1] + .02, s * .04], [fx, r, s * .05], .018, .016, n, AL, 0, .35);
  g.cyl([ht[0], ht[1], 0], [ht[0] - .02, ht[1] + .12, 0], .02, .02, 6, AL, 0, .3);
  g.pipe([[.36, 1.02, -.30], [.38, 1.03, -.12], [.39, 1.03, 0], [.38, 1.03, .12], [.36, 1.02, .30]], .012, 5, DK, 0, .5); for (const s of [1, -1]) g.cyl([.36, 1.02, s * .22], [.355, 1.02, s * .33], .019, .019, 6, RUB, 0, .9);
  g.box(.38, .41, .96, 1.06, -.05, .05, DK); face(g, '-x', .379, 1.01, 0, .08, .08, SHEET.qr);           // the code faces the rider
  { const x0 = .48, x1 = .76, y0 = .76, y1 = .98, w = .16; g.box(x0, x1, y0, y0 + .02, -w, w, P, 1, .4); g.box(x1 - .02, x1, y0, y1, -w, w, P, 1, .4); g.box(x0, x0 + .02, y0, y1, -w, w, P, 1, .4); for (const s of [1, -1]) g.box(x0, x1, y0, y1, s > 0 ? w - .02 : -w, s > 0 ? w : -w + .02, P, 1, .4); face(g, 'x', x1, .87, 0, .27, .07, SHEET.scan); g.box(x0 - .05, x0 + .01, .90, .94, -.05, .05, LMP, 4, .1); }
  g.pipe(Array.from({ length: 6 }, (_, i) => { const a = Math.PI * (.15 + i * .12); return [fx + Math.cos(a) * .36, r + Math.sin(a) * .36, 0]; }), .03, n, CREAM, 0, .4);
  g.part('wheelF'); bikeWheel(g, fx, r, h, 'mag'); g.part('body');
  return g;
}

// ---------------------------------------------------------------- cars
// cars.js car(), with the wheels and the steering as parts and an optional cab inside for the first-person view
function car(hi, st, cab, wx, wr, o = {}) {
  const g = new Geo(), L = st[st.length - 1][0], B = st[0][0], hw = Math.max(...st.map(s => s[3])), seg = hi ? 3 : 1; g.loft(st.map(([x, a, b, w]) => ring(x, a, b, w * .93, w, .13, seg)), W1, 1, .22);
  g.loft(cab.map(([x, a, b, w0, w1]) => ring(x, a - .04, Math.max(a, b), w0, w1, .10, seg)), GL, 0, .06, true); const rf = cab.filter(c => c[2] > c[1] + .28); g.loft(rf.map(([x, , b, , w1], i) => ring(x + (i ? i === rf.length - 1 ? .02 : 0 : -.02), b - .05, b + .015, w1 * .98, w1 * .96, .035, seg)), o.roof || W1, o.roof ? 0 : 1, .22);
  if (hi) { for (const [x0, x1, y0, y1, z0, z1] of o.pillars || []) for (const s of [1, -1]) g.loft([ring(0, 0, .055, .03, .03, .01, 1).map(q => [x0 + q[1] - .03, y0, s * z0 + q[2]]), ring(0, 0, .055, .03, .03, .01, 1).map(q => [x1 + q[1] - .03, y1, s * z1 + q[2]])], W1, 1, .25); for (const s of [1, -1]) { g.box(o.mir ?? .75, (o.mir ?? .75) + .14, .92, 1.03, s > 0 ? hw - .02 : -hw - .16, s > 0 ? hw + .16 : -hw + .02, W1, 1, .25, .02); for (const x of o.door || []) g.box(x - .006, x + .006, .38, .88, s > 0 ? hw - .02 : -hw - .001, s > 0 ? hw + .001 : -hw + .02, BK); for (const x of (o.door || []).slice(1)) g.box(x + .08, x + .24, .74, .775, s > 0 ? hw - .02 : -hw - .012, s > 0 ? hw + .012 : -hw + .02, GY, 0, .3); } }
  g.box(B - .02, L + .02, st[0][1] - .06, st[0][1] + .10, -hw * .92, hw * .92, BK, 0, .8);
  for (const s of [1, -1]) { for (const x of wx) if (hi) g.cyl([x, wr * 1.02, s * (hw - .035)], [x, wr * 1.02, s * (hw + .002)], wr * 1.20, wr * 1.18, 20, BK, 0, .95); g.box(L - .10, L + .015, st[st.length - 2][1] + .26, st[st.length - 2][1] + .40, s * hw * .70 - .19, s * hw * .70 + .19, LMP, 4, .1, .01); g.box(B - .015, B + .10, .62, .80, s * hw * .72 - .17, s * hw * .72 + .17, TL, 5, .15, .01); }
  if (hi) g.box(L - .05, L + .02, .30, .46, -.48, .48, BK, 0, .5);
  for (const [x, d] of [[L + .024, 1], [B - .024, -1]]) g.decal([x, .56, .22 * d], [0, 0, -.44 * d], [0, -.13, 0], o.plate || SHEET.plateC);
  // wheels as parts: wheelFL (front, left = -z), wheelFR, wheelRL, wheelRR
  for (const [x, f] of [[wx[1], 'F'], [wx[0], 'R']]) for (const s of [-1, 1]) { g.part('wheel' + f + (s < 0 ? 'L' : 'R')); g.wheel(x, s * (hw - .09), wr, .21, hi ? 18 : 7); } g.part('body');
  return g;
}
// the inside you see from the driver's seat (left-hand drive, driver on -z): dash, seats, the steering wheel as its own part
function cab(g, o) {
  const { dx, dy, hw, sx, sy, wz, wh } = o; g.part('cab');
  g.box(dx - .30, dx + .10, dy - .30, dy, -hw + .06, hw - .06, DK, 0, .7); g.box(dx - .32, dx - .26, dy - .05, dy + .02, -hw + .10, hw - .10, GY, 0, .5);   // dash and its lip
  g.box(dx - .30, dx - .29, dy - .26, dy - .10, wz - .14, wz + .14, [.04, .09, .12], 4, .2);                                    // clocks
  for (const z of [wz, -wz]) { g.box(sx - .22, sx + .26, sy - .12, sy, z - .25, z + .25, DK, 0, .9); g.box(sx - .34, sx - .20, sy, sy + .62, z - .24, z + .24, DK, 0, .9); g.box(sx - .32, sx - .24, sy + .66, sy + .82, z - .12, z + .12, DK, 0, .9); }
  g.box(sx - 1.15, sx - .65, sy - .12, sy, -hw + .12, hw - .12, DK, 0, .9); g.box(sx - 1.28, sx - 1.15, sy, sy + .58, -hw + .12, hw - .12, DK, 0, .9);
  g.box(sx + .26, dx - .32, dy - .42, dy - .30, -.10, .10, GY, 0, .6);                                                         // centre console
  g.part('wheelS'); const ax = [wh[0], wh[1], wz], tilt = new T.Matrix4().makeTranslation(...ax).multiply(new T.Matrix4().makeRotationZ(-.45)).multiply(new T.Matrix4().makeRotationY(Math.PI / 2));
  g.xf(tilt, () => { g.torus(0, 0, 0, .18, .018, 24, 6, RUB, 0, .7); g.cyl([0, 0, -.02], [0, 0, .03], .055, .05, 12, DK); for (const a of [0, Math.PI, -Math.PI / 2]) g.cyl([0, 0, 0], [Math.cos(a) * .17, Math.sin(a) * .17, 0], .014, .012, 4, DK); });
  g.cyl([wh[0] + .02, wh[1] - .02, wz], [wh[0] + .22, wh[1] - .13, wz], .03, .035, 8, DK); g.part('body');
}
const hatchSt = [[-1.92, .36, .84, .70], [-1.86, .30, .98, .80], [-1.5, .26, 1.0, .84], [-.5, .25, .98, .86], [.5, .25, .95, .86], [1.22, .26, .88, .84], [1.70, .29, .77, .78], [1.92, .34, .63, .62]], hatchCab = [[-1.88, .97, 1.0, .75, .72], [-1.70, .98, 1.22, .76, .66], [-1.46, .99, 1.40, .77, .63], [-1.05, .99, 1.45, .77, .64], [-.4, .98, 1.46, .78, .64], [.12, .97, 1.43, .78, .63], [1.04, .93, .95, .76, .70]];
/** 两厢小车: a small hatchback, the commonest car on a campus road */
function hatch(h) { const g = car(h, hatchSt, hatchCab, [-1.22, 1.24], .31, { door: [-1.10, -.12, .92], mir: .70, pillars: [[-1.86, -1.48, .99, 1.38, .76, .63], [-1.10, -1.02, .99, 1.44, .77, .64], [-.30, -.30, .99, 1.45, .78, .64], [1.0, .16, .95, 1.42, .76, .63]] }); if (h) { g.box(-1.52, -1.40, 1.37, 1.43, -.55, .55, W1, 1, .25); g.box(-1.93, -1.90, .82, .96, -.40, .40, BK, 0, .3); } cab(g, { dx: .86, dy: .92, hw: .80, sx: -.18, sy: .48, wz: -.38, wh: [.44, .93] }); return g; }
/** 校园观光车: the open electric shuttle that loops the campus */
function shuttle(h) {
  const g = new Geo(), n = h ? 3 : 1, q8 = h ? 8 : 4, q6 = h ? 6 : 3, hw = .70, rows = [.86, .02, -.82, -1.62], SEAT = lin('#7a2a22'), wr = .27;
  g.loft([[-2.28, .30, .56, .64], [-2.22, .24, .60, .70], [1.40, .24, .60, .70], [1.80, .26, .66, .68], [2.16, .30, .70, .58], [2.30, .40, .66, .46]].map(q => ring(q[0], q[1], q[2], q[3], q[3], .07, n)), W1, 1, .3);   // skirt
  g.loft([[1.40, .58, 1.02, .66], [1.70, .60, 1.00, .64], [2.05, .62, .86, .55], [2.22, .64, .76, .44]].map(q => ring(q[0], q[1], q[2], q[3], q[3], .10, n)), W1, 1, .3);   // nose
  g.box(-2.22, 1.40, .58, .62, -hw + .03, hw - .03, DK, 0, .8);                                                                 // floor
  for (const s of [1, -1]) { face(g, s > 0 ? 'z' : '-z', -.6, .43, s * (hw + .002), 1.0, .24, SHEET.tour); g.box(2.05, 2.24, .70, .80, s * .34 - .10, s * .34 + .10, LMP, 4, .1, .01); g.box(-2.30, -2.26, .40, .52, s * .52 - .08, s * .52 + .08, TL, 5, .15); }
  for (const x of rows) { g.box(x - .36, x + .10, .60, .78, -hw + .06, hw - .06, SEAT, 0, .7); g.box(x - .44, x - .32, .78, 1.28, -hw + .06, hw - .06, SEAT, 0, .7); g.box(x - .44, x + .10, .60, .64, -hw + .02, hw - .02, GY); if (x < .5) for (const s of [1, -1]) g.cyl([x + .10, .78, s * (hw - .02)], [x + .10, 1.02, s * (hw - .02)], .015, .015, q6, CH, 0, .3); }
  if (h) for (const x of rows.slice(1)) for (const s of [1, -1]) { g.cyl([x - .30, .98, s * (hw - .02)], [x + .10, .98, s * (hw - .02)], .015, .015, q6, CH, 0, .3); }
  for (const x of [-2.18, -.38, 1.36]) for (const s of [1, -1]) g.cyl([x, .62, s * (hw - .04)], [x - (x > 1 ? .06 : 0), 1.98, s * (hw - .06)], .03, .03, q8, CH, 0, .3);
  g.box(-2.30, 1.48, 1.98, 2.06, -hw - .06, hw + .06, WH, 0, .4); g.box(-2.26, 1.44, 2.06, 2.10, -hw + .04, hw - .04, WH, 0, .4, .04); for (const s of [1, -1]) face(g, s > 0 ? 'z' : '-z', -.4, 2.02, s * (hw + .062), .32, .078, SHEET.tour);
  g.xf(rotAt([0, 0, 1], -.22, [1.40, 1.0, 0]), () => g.box(1.37, 1.40, 1.02, 1.90, -hw + .06, hw - .06, [.16, .21, .24], 0, .05));                // windscreen
  g.cyl([1.30, .62, hw - .2], [1.30, .66, hw - .2], .14, .14, q8, DK);
  // driver: left seat of the front row; wheel as its own part
  g.part('wheelS'); g.xf(new T.Matrix4().makeTranslation(1.20, 1.08, -.34).multiply(new T.Matrix4().makeRotationZ(-.75)).multiply(new T.Matrix4().makeRotationY(Math.PI / 2)), () => { g.torus(0, 0, 0, .17, .016, h ? 22 : 8, h ? 5 : 3, RUB, 0, .7); for (const a of [0, Math.PI, -Math.PI / 2]) g.cyl([0, 0, 0], [Math.cos(a) * .16, Math.sin(a) * .16, 0], .012, .01, 4, DK); }); g.part('body'); g.cyl([1.24, 1.03, -.34], [1.42, .74, -.34], .025, .03, 8, DK);
  for (const [x, f] of [[1.55, 'F'], [-1.52, 'R']]) for (const s of [-1, 1]) { g.part('wheel' + f + (s < 0 ? 'L' : 'R')); g.wheel(x, s * (hw - .12), wr, .18, h ? 16 : 7); } g.part('body');
  return g;
}

// ---------------------------------------------------------------- kerbside things (all can be thrown and crushed like cars)
/** 四分类垃圾桶: the sorting station, four bins under a little roof */
function bins4(h) {
  const g = new Geo(), K = [['recy', BIN.blue], ['harm', BIN.red], ['food', BIN.green], ['rest', BIN.grey]], w = .27;
  g.box(-.42, .42, 0, .06, -1.18, 1.18, lin('#8d8a82'), 0, .9);
  K.forEach(([k, c], i) => { const z = .84 - i * .56; g.box(-.30, .30, .06, .98, z - w, z + w, c, 0, .45, .02); g.box(-.32, .32, .98, 1.04, z - w - .02, z + w + .02, c, 0, .4); g.box(.20, .33, 1.0, 1.02, z - .08, z + .08, BK); face(g, 'x', .30, .78, z, .44, .11, SHEET[k]); if (h) { g.box(.302, .31, .20, .62, z - .18, z + .18, c.map(v => v * .8), 0, .5); g.cyl([.27, .12, z - .2], [.27, .12, z + .2], .035, .035, 8, BK); } });
  if (h) { for (const z of [-1.16, 1.16]) for (const x of [-.40, .38]) g.cyl([x, .06, z], [x, 2.10, z], .03, .03, 8, GY, 0, .4); g.xf(rotAt([0, 0, 1], .12, [0, 2.1, 0]), () => g.box(-.62, .62, 2.08, 2.14, -1.28, 1.28, lin('#3f6f8f'), 0, .35)); g.box(-.36, -.34, 1.2, 1.9, -1.16, 1.16, lin('#d8dcd8'), 0, .6); face(g, 'x', -.338, 1.56, 0, 1.0, .46, SHEET.rule); }
  return g;
}
/** 果皮箱: the steel two-way bin on every path, recyclable and the rest */
function bins2(h) {
  const g = new Geo(), F = lin('#9da2a4');
  for (const [z, c, k] of [[-.23, BIN.blue, 'recy'], [.23, BIN.grey, 'rest']]) { g.box(-.20, .20, .10, .78, z - .20, z + .20, c, 0, .4, .01); g.loft([[-.20, .78, .86, .20], [-.10, .78, .92, .20], [.10, .78, .92, .20], [.20, .78, .86, .20]].map(q => ring(q[0], q[1], q[2], q[3], q[3], .05, h ? 2 : 1).map(p => [p[0], p[1], p[2] + z])), c, 0, .4); g.box(.17, .205, .72, .80, z - .12, z + .12, BK); face(g, 'x', .201, .52, z, .34, .085, SHEET[k]); }
  g.box(-.23, .23, .0, .10, -.47, .47, F, 0, .35); for (const z of [-.46, 0, .46]) g.box(-.22, .22, .08, .90, z - .015, z + .015, F, 0, .35);
  return g;
}
/** 240 升垃圾桶: the wheelie bin, painted in the instance colour */
function bin240(h) {
  const g = new Geo(); g.box(-.34, .30, .06, 1.0, -.27, .27, W1, 1, .5, .04); g.box(-.38, .33, 1.0, 1.07, -.30, .30, W1, 1, .45); g.box(-.42, -.36, .98, 1.05, -.26, .26, BK, 0, .7);
  if (h) for (const z of [-.18, .18]) g.box(-.345, -.30, .30, .95, z - .02, z + .02, W1, 1, .5); face(g, 'x', .30, .72, 0, .40, .10, SHEET.food);
  for (const s of [1, -1]) g.cyl([-.30, .10, s * .27], [-.30, .10, s * .33], .10, .10, h ? 14 : 6, BK, 0, .9); g.cyl([-.30, .10, -.27], [-.30, .10, .27], .015, .015, 4, GY); g.box(.22, .28, 0, .08, -.22, .22, BK);
  return g;
}
/** 充电棚: the e-bike charging shelter, a sloped roof over a row of sockets */
function charger(h) {
  const g = new Geo(), L = 3.0, ST = lin('#c8ccce'), RF = lin('#2f6db5');
  g.box(-1.1, 1.1, 0, .05, -L, L, lin('#8d8a82'), 0, .9);
  for (let z = -L + .1; z <= L; z += 2) { g.cyl([-.95, .05, z], [-.95, 2.55, z], .045, .045, 8, ST, 0, .35); if (h) g.cyl([-.95, 2.30, z], [.95, 2.25, z], .035, .035, 6, ST, 0, .35); }
  g.xf(rotAt([0, 0, 1], -.10, [0, 2.45, 0]), () => { g.box(-1.12, 1.12, 2.42, 2.48, -L - .1, L + .1, RF, 0, .35); if (h) for (let k = -5; k <= 5; k++) g.box(-1.12, 1.12, 2.48, 2.50, k * .55 - .02, k * .55 + .02, RF.map(v => v * .75), 0, .4); });
  g.box(-.98, -.90, 1.05, 1.45, -L + .2, L - .2, ST, 0, .4); for (let k = 0; k < 12; k++) { const z = -L + .5 + k * .46; g.box(-.90, -.86, 1.12, 1.38, z - .12, z + .12, WH, 0, .4); g.box(-.86, -.855, 1.30, 1.36, z - .07, z + .07, [.04, .35, .1], 4, .2); if (h) g.box(-.86, -.85, 1.16, 1.24, z - .05, z + .05, BK); }
  for (const z of [-L + .3, L - .3]) { g.box(-.98, -.62, .05, 1.75, z - .22, z + .22, WH, 0, .4); g.box(-.621, -.61, 1.25, 1.62, z - .15, z + .15, [.05, .12, .16], 4, .1); face(g, 'x', -.608, 1.0, z, .30, .30, SHEET.qr); face(g, 'x', -.608, 1.68, z, .40, .1, SHEET.charge); }
  g.box(-.90, -.852, 1.45, 1.75, -.60, .60, lin('#1e6fc0'), 0, .4); face(g, 'x', -.85, 1.60, 0, 1.12, .28, SHEET.charge);
  return g;
}
/** 路锥 */
function cone(h) { const g = new Geo(), O = lin('#ff5a1a'), n = h ? 16 : 6; g.box(-.18, .18, 0, .04, -.18, .18, BK, 0, .9); g.cyl([0, .04, 0], [0, .70, 0], .13, .025, n, O, 0, .5); if (h) for (const [a, b] of [[.30, .40], [.50, .58]]) g.cyl([0, a, 0], [0, b, 0], .13 - .105 * (a - .04) / .66 + .003, .13 - .105 * (b - .04) / .66 + .003, n, WH, 0, .3, false); return g; }
/** 水马: the red and white plastic water barrier */
function barrier(h) { const g = new Geo(); for (const [x0, x1, c] of [[-.75, -.25, BIN.red], [-.25, .25, WH], [.25, .75, BIN.red]]) g.loft([[x0, 0, .25, .22], [x0 + .02, .02, .78, .14], [x1 - .02, .02, .78, .14], [x1, 0, .25, .22]].map(q => ring(q[0], q[1], q[2], q[3], q[3] * .55, .06, h ? 2 : 1)), c, 0, .55); if (h) for (const s of [1, -1]) face(g, s > 0 ? "z" : "-z", 0, .50, s * .176, .86, .21, SHEET.water); return g; }
/** 石球: the granite ball that keeps cars off the paths */
function bollard(h) { const g = new Geo(), S = lin('#b9b4aa'); g.ball(0, .30, 0, .30, h ? 18 : 8, S, 0, .85); g.cyl([0, 0, 0], [0, .06, 0], .22, .22, h ? 16 : 6, S.map(v => v * .85), 0, .9); return g; }
/** 长椅: wooden slats on cast legs */
function bench(h) { const g = new Geo(), WD = lin('#9a6a3e'), LG = lin('#2c3134'); for (const z of [-.75, .75]) { g.box(-.25, .25, 0, .06, z - .03, z + .03, LG); g.box(-.03, .03, 0, .42, z - .03, z + .03, LG); g.box(-.24, .20, .38, .43, z - .03, z + .03, LG); g.xf(rotAt([0, 0, 1], -.18, [-.24, .43, z]), () => g.box(-.27, -.21, .43, .86, z - .03, z + .03, LG)); } for (let k = 0; k < (h ? 4 : 2); k++) { const x = -.18 + k * (h ? .11 : .22); g.box(x, x + .08, .43, .47, -.9, .9, WD, 0, .7); } g.xf(rotAt([0, 0, 1], -.18, [-.24, .43, 0]), () => { for (let k = 0; k < (h ? 3 : 1); k++) { const y = .54 + k * .11; g.box(-.27, -.235, y, y + .08, -.9, .9, WD, 0, .7); } }); return g; }
/** 消防栓: the red outdoor hydrant with two outlets */
function hydrant(h) { const g = new Geo(), Rd = lin('#c41f28'), n = h ? 14 : 6; g.cyl([0, 0, 0], [0, .06, 0], .16, .16, n, Rd.map(v => v * .8), 0, .5); g.cyl([0, .06, 0], [0, .78, 0], .10, .10, n, Rd, 0, .4); g.cyl([0, .78, 0], [0, .86, 0], .12, .08, n, Rd, 0, .4); g.cyl([0, .86, 0], [0, .92, 0], .04, .04, 6, Rd, 0, .4); for (const s of [1, -1]) { g.cyl([0, .58, 0], [0, .58, s * .20], .05, .05, 10, Rd, 0, .4); g.cyl([0, .58, s * .20], [0, .58, s * .23], .06, .06, 6, CH, 0, .3); } g.cyl([0, .45, 0], [.17, .45, 0], .065, .065, 10, Rd, 0, .4); g.cyl([.17, .45, 0], [.20, .45, 0], .075, .075, 8, CH, 0, .3); if (h) g.box(.099, .105, .64, .74, -.05, .05, WH); return g; }
/** 快递柜: the wall of parcel lockers with a screen in the middle */
function locker(h) {
  const g = new Geo(), Bd = lin('#2a6b48'), Dr = lin('#e8ece8'), W = 1.8;
  g.box(-.30, .30, 0, 2.05, -W, W, Bd, 0, .45); g.box(-.36, .36, 2.05, 2.15, -W - .06, W + .06, Bd, 0, .4); face(g, 'x', .30, 1.80, 0, 1.12, .28, SHEET.parcel);
  const cols = 6, cw = 2 * W / cols; for (let i = 0; i < cols; i++) { const z0 = -W + i * cw + .02, z1 = z0 + cw - .04; if (i === 2 || i === 3) { if (i === 2) { g.box(.30, .32, 1.05, 1.55, -.30, .30, [.04, .10, .14], 4, .1); face(g, 'x', .32, .85, -.18, .22, .22, SHEET.qr); g.box(.30, .34, .55, .70, .05, .28, DK); } continue; } const rowsH = [.15, .25, .25, .35, .35, .35, .25]; let y = .10; for (const rh of rowsH) { if (y + rh > 2.0) break; g.box(.30, .31, y + .01, y + rh - .01, z0, z1, Dr, 0, .4); if (h) g.box(.31, .315, y + rh / 2 - .03, y + rh / 2 + .03, z1 - .06, z1 - .03, GY); y += rh; } }
  return g;
}
/** 自动售货机: glowing front, drinks on shelves */
function vending(h) { const g = new Geo(), Bd = lin('#d33a2c'); g.box(-.40, .40, 0, 1.85, -.55, .55, Bd, 0, .4); g.box(.40, .42, .35, 1.75, -.48, .14, [.1, .12, .13], 0, .1); face(g, 'x', .421, 1.40, -.17, .58, .62, [.002, SHEET.drinks[1], .207, SHEET.drinks[3]]); face(g, 'x', .421, .76, -.17, .58, .62, [.289, SHEET.drinks[1], .494, SHEET.drinks[3]]); g.box(.40, .43, .10, .28, -.45, .10, DK); g.box(.40, .42, .90, 1.50, .22, .48, [.85, .85, .82], 0, .4); g.box(.42, .425, 1.30, 1.45, .26, .44, [.05, .25, .30], 4, .1); face(g, 'x', .42, 1.08, .35, .18, .18, SHEET.qr); if (h) g.box(.42, .43, .95, 1.0, .26, .44, BK); return g; }
/** 限速牌: "5" on a pole, with the school's reminder under it */
function sign5(h) { const g = new Geo(); g.cyl([0, 0, 0], [0, 2.4, 0], .035, .035, h ? 10 : 5, CH, 0, .35); g.box(.036, .052, 1.88, 2.42, -.28, .28, CH, 0, .4); face(g, 'x', .053, 2.15, 0, .52, .52, SHEET.sign); g.box(.036, .050, 1.40, 1.78, -.38, .38, WH, 0, .4); face(g, 'x', .051, 1.59, 0, .74, .2, SHEET.slow); return g; }

// ---------------------------------------------------------------- what the game merges into cars.js
/** builders, (hi) => Geo; cars.js calls .done() on the result */
export const BUILD = { ebike: h => ebike(h), ebikeD: h => ebike(h, true), bike, hatch, shuttle, bins4, bins2, bin240, charger, cone, barrier, bollard, bench, hydrant, locker, vending, sign5 };
/** half length (x), half width (z), height — as cars.js DIM */
export const DIM = { ebike: [.86, .34, 1.33], ebikeD: [1.03, .34, 1.33], bike: [.88, .33, 1.06], hatch: [1.95, .86, 1.50], shuttle: [2.32, .78, 2.10], bins4: [.62, 1.28, 2.14], bins2: [.23, .47, .92], bin240: [.42, .33, 1.07], charger: [1.12, 3.1, 2.55], cone: [.18, .18, .70], barrier: [.75, .22, .78], bollard: [.30, .30, .60], bench: [.27, .90, .86], hydrant: [.21, .23, .92], locker: [.36, 1.86, 2.15], vending: [.43, .55, 1.85], sign5: [.04, .38, 2.42] };
/** instance caps, as cars.js CAP */
export const CAP = { ebike: 160, ebikeD: 40, bike: 240, hatch: 160, shuttle: 6, bins4: 40, bins2: 120, bin240: 80, charger: 16, cone: 120, barrier: 60, bollard: 160, bench: 120, hydrant: 60, locker: 12, vending: 24, sign5: 40 };
/** what each type is, in words the game can show */
export const NAME = { ebike: '电动车', ebikeD: '外卖电动车', bike: '共享单车', hatch: '两厢小车', shuttle: '校园观光车', bins4: '四分类垃圾桶', bins2: '果皮箱', bin240: '240 升垃圾桶', charger: '电动车充电棚', cone: '路锥', barrier: '水马', bollard: '石球', bench: '长椅', hydrant: '消防栓', locker: '快递柜', vending: '自动售货机', sign5: '限速牌' };
/** colours that suit each painted type (sRGB hex; the game converts as it does for parked cars) */
export const PAINT = { ebike: ['#e8e9ea', '#1d2328', '#c8202a', '#2a7fd4', '#f2b71d', '#7cc5a8', '#e7a1b0'], ebikeD: ['#f2b71d', '#2a7fd4', '#f6f6f2'], bike: ['#3c8ad8', '#f5c400', '#26b37a'], hatch: ['#f2f2ef', '#c9ccce', '#2b2f33', '#9b1b1b', '#3466a8', '#7a8a6a'], shuttle: ['#2f9a52', '#f2f2ef'], bin240: ['#2c8a3c', '#50565c', '#1f5aa6'] };
/**
 * Seats, hands and feet for whoever rides or drives, and the moving parts, in the vehicle's own frame.
 * wheels: x, y (= radius, hub height), z, r. steer: pivot and axis the bars or front wheels turn round (cars: each front wheel turns round its own hub, axis +y).
 * wheelS: the steering wheel, pivot and the axis it spins round. eye: first-person camera. exit: where to stand when getting off (left side).
 */
export const RIG = {
  ebike: { seat: [-.40, .87, 0], grip: [[.42, 1.11, -.29], [.42, 1.11, .29]], foot: [[.10, .37, -.10], [.10, .37, .10]], eye: [-.30, 1.62, 0], exit: [-.2, 0, -.75], wheels: [{ n: 'wheelR', x: -.58, y: .25, z: 0, r: .25 }, { n: 'wheelF', x: .64, y: .25, z: 0, r: .25 }], steer: { pivot: [.47, .98, 0], axis: [-.16, .987, 0] }, max: 7.0, lean: .35 },
  ebikeD: null,
  bike: { seat: [-.25, 1.00, 0], grip: [[.36, 1.02, -.28], [.36, 1.02, .28]], foot: [[-.06, .30, -.12], [-.06, .30, .12]], crank: { at: [-.06, .30], r: .16 }, eye: [-.16, 1.72, 0], exit: [-.1, 0, -.7], wheels: [{ n: 'wheelR', x: -.52, y: .31, z: 0, r: .31 }, { n: 'wheelF', x: .54, y: .31, z: 0, r: .31 }], steer: { pivot: [.40, .90, 0], axis: [-.19, .98, 0] }, max: 5.5, lean: .30 },
  hatch: { seat: [-.18, .55, -.38], grip: [[.44, .93, -.55], [.44, .93, -.21]], foot: [[.62, .30, -.42], [.62, .30, -.30]], eye: [-.10, 1.22, -.38], exit: [-.2, 0, -1.45], seats: [[-.18, .55, .38], [-1.05, .55, -.40], [-1.05, .55, .40]], wheels: [{ n: 'wheelFL', x: 1.24, y: .31, z: -.77, r: .31, steer: true }, { n: 'wheelFR', x: 1.24, y: .31, z: .77, r: .31, steer: true }, { n: 'wheelRL', x: -1.22, y: .31, z: -.77, r: .31 }, { n: 'wheelRR', x: -1.22, y: .31, z: .77, r: .31 }], wheelS: { pivot: [.44, .93, -.38], axis: [-Math.cos(.45), Math.sin(.45), 0], turns: 1.5 }, base: 2.46, max: 16, lock: .6 },
  shuttle: { seat: [.66, .80, -.34], grip: [[1.20, 1.08, -.50], [1.20, 1.08, -.18]], foot: [[1.30, .64, -.40], [1.30, .64, -.28]], eye: [.76, 1.52, -.34], exit: [.6, 0, -1.25], seats: [[.66, .80, .34], ...[.02, -.82, -1.62].flatMap(x => [[x - .18, .80, -.40], [x - .18, .80, 0], [x - .18, .80, .40]])], wheels: [{ n: 'wheelFL', x: 1.55, y: .27, z: -.58, r: .27, steer: true }, { n: 'wheelFR', x: 1.55, y: .27, z: .58, r: .27, steer: true }, { n: 'wheelRL', x: -1.52, y: .27, z: -.58, r: .27 }, { n: 'wheelRR', x: -1.52, y: .27, z: .58, r: .27 }], wheelS: { pivot: [1.20, 1.08, -.34], axis: [-Math.cos(.75), Math.sin(.75), 0], turns: 1.5 }, base: 3.07, max: 7, lock: .55 },
};
RIG.ebikeD = { ...RIG.ebike };

/** the material cars.js already uses, wearing this sheet: everything here stays one shader with the rest of the vehicles */
export function skin(base, tex) { const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .4, metalness: .06 }); m.onBeforeCompile = s => { base.onBeforeCompile(s); s.uniforms.tx = { value: tex }; }; m.customProgramCacheKey = () => 'street'; return m; }
/** a stand-in for cars.js's material when the game is not around (the preview page) */
export function carMaterial(tex, uTime = { value: 0 }) {
  const mat = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .4, metalness: .06 }), nm = { uTime, tx: { value: tex } };
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, nm); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC;attribute vec2 aM;attribute vec4 iC;varying vec3 vC;varying vec2 vM,vT;varying float vB;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vC=aM.x>.5&&aM.x<1.5?aC*iC.rgb:aC;vM=aM;vT=uv;vB=iC.a;vO=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC,vO;varying vec2 vM,vT;varying float vB;uniform float uTime;uniform sampler2D tx;float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}')
    .replace('#include <color_fragment>', 'vec3 k=vC;if(vT.x>=0.){vec4 d=texture2D(tx,vT);if(d.a<.3)discard;k=d.rgb;}k=mix(k,vec3(.025,.022,.02)*(.6+hh(floor(vO.xy*7.))),vB*.92);diffuseColor.rgb=k;')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(vM.y,.95,vB);').replace('#include <emissivemap_fragment>', 'if(vB<.5){if(vM.x>3.5&&vM.x<4.5)totalEmissiveRadiance+=vec3(.55,.55,.5);if(vM.x>4.5&&vM.x<5.5)totalEmissiveRadiance+=vec3(.35,.01,.01);}'); };
  return mat;
}
const paintAttr = (g, col, burn = 0) => { const n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([col[0], col[1], col[2], burn], i * 4); g.setAttribute('iC', new T.BufferAttribute(a, 4)); return g; };
/**
 * The player's own vehicle as a Group with moving parts: wheels spin, bars or front wheels steer, the steering wheel turns.
 * col: linear [r, g, b]. Returns the group; call drive(group, dist, steer) every frame (dist: metres moved since last frame, steer: -1..1, left negative).
 * group.userData.cab is the inside of the cab (cars only): show it and hide group.userData.shell in first person.
 */
export function group(type, mat, col = [.8, .8, .8], hi = true) {
  const g = BUILD[type](hi), rig = RIG[type], root = new T.Group(), mk = (geo, name) => { const m = new T.Mesh(paintAttr(geo, col), mat); m.name = name; m.castShadow = m.receiveShadow = true; return m; }, wheelNames = (rig?.wheels || []).map(w => w.n);
  const shell = mk(g.geo(n => n === 'body'), 'shell'); root.add(shell); root.userData = { type, rig, shell, wheels: [], steerNodes: [], spin: 0 };
  if (g.names.includes('cab')) { const c = mk(g.geo(n => n === 'cab'), 'cab'); c.visible = false; root.add(c); root.userData.cab = c; }
  if (!rig) { const rest = mk(g.geo(n => n !== 'body' && n !== 'cab'), 'rest'); root.add(rest); return root; }
  let steer = null; if (rig.steer) { steer = new T.Group(); steer.name = 'steer'; steer.position.set(...rig.steer.pivot); steer.add(mk(g.geo(n => n === 'steer', rig.steer.pivot), 'bars')); root.add(steer); root.userData.steerNodes.push(steer); }
  for (const w of rig.wheels) { const node = new T.Group(); node.name = w.n; const m = mk(g.geo(n => n === w.n, [w.x, w.y, w.z]), w.n + 'Mesh'); node.add(m); if (rig.steer && w.n === 'wheelF') { node.position.set(w.x - rig.steer.pivot[0], w.y - rig.steer.pivot[1], w.z - rig.steer.pivot[2]); steer.add(node); } else if (w.steer) { const k = new T.Group(); k.position.set(w.x, w.y, w.z); k.add(node); root.add(k); root.userData.steerNodes.push(k); } else { node.position.set(w.x, w.y, w.z); root.add(node); } root.userData.wheels.push({ node, r: w.r }); }
  if (rig.wheelS) { const s = new T.Group(); s.position.set(...rig.wheelS.pivot); s.add(mk(g.geo(n => n === 'wheelS', rig.wheelS.pivot), 'wheelS')); (root.userData.cab || root).add(s); root.userData.wheelS = s; }
  return root;
}
const AX = new T.Vector3(), Q0 = new T.Quaternion();
/** turn the wheels and the steering of a group() vehicle */
export function drive(root, dist, steer = 0) {
  const u = root.userData, rig = u.rig; if (!rig) return; for (const w of u.wheels) w.node.rotation.z -= dist / w.r;
  if (rig.steer) { AX.set(...rig.steer.axis).normalize(); u.steerNodes[0].quaternion.setFromAxisAngle(AX, -steer * .6); }
  else { const a = -steer * (rig.lock || .55); for (const k of u.steerNodes) k.rotation.y = a; if (u.wheelS) { AX.set(...rig.wheelS.axis).normalize(); u.wheelS.quaternion.copy(Q0.setFromAxisAngle(AX, -steer * Math.PI * (rig.wheelS.turns || 1.5))); } }
}
/** set the paint of a group() vehicle; burn 0..1 chars it like a wreck */
export function paint(root, col, burn = 0) { root.traverse(o => { if (o.isMesh) paintAttr(o.geometry, col, burn); }); }
