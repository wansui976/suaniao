// the garlic armoury: a spring onion, six kinds of toy gun that fire cloves, and how they look in the hand. Barrels point along -z.
import * as T from '../three.module.min.js';
import { cloveGeo } from './play.js';
const C = new T.Color(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), TAU = Math.PI * 2;
export const CREAM = '#f3ead8', PUR = '#8a5786', PUR2 = '#5b2f59', LEAF = '#97c64a', LEAF2 = '#56872f', DARK = '#2b2530', WOOD = '#96613a', GOLD = '#e8b63c', PINK = '#d9596b';

/** several simple shapes as one mesh with colours in its corners */
export function weld(L) {
  const p = [], n = [], c = []; for (const [g0, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx] of L) {
    const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal, o = new T.Vector3(); M.compose(o.set(x, y, z).clone(), Q.setFromEuler(E.set(rx, ry, rz)), new T.Vector3(sx, sy, sz)); const nm = new T.Matrix3().getNormalMatrix(M); C.set(col); const two = g.userData.tip && new T.Color(g.userData.tip);
    for (let i = 0; i < P.count; i++) { const t = two ? Math.min(1, Math.max(0, g.userData.at(P.getX(i), P.getY(i), P.getZ(i)))) : 0; o.fromBufferAttribute(P, i).applyMatrix4(M); p.push(o.x, o.y, o.z); o.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); n.push(o.x, o.y, o.z); c.push(C.r + (two ? (two.r - C.r) * t : 0), C.g + (two ? (two.g - C.g) * t : 0), C.b + (two ? (two.b - C.b) * t : 0)); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeBoundingSphere(); return g;
}
const box = (w, h, d) => new T.BoxGeometry(w, h, d), tube = (r, l, r2 = r, n = 14) => new T.CylinderGeometry(r2, r, l, n).rotateX(-Math.PI / 2), ring = (r, t) => new T.TorusGeometry(r, t, 8, 22);
/** a whole head of garlic, purple towards the root, six cloves showing */
export function bulb(r) { const g = new T.SphereGeometry(r, 30, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) / r, z = p.getZ(i), a = Math.atan2(z, x), k = (1 + .09 * Math.abs(Math.cos(a * 3)) - .05) * (y > .55 ? 1 - (y - .55) * 1.35 : 1); p.setXYZ(i, x * k, (y > .55 ? y + (y - .55) * 1.1 : y * .88) * r, z * k); } g.computeVertexNormals(); g.userData = { tip: PUR, at: (x, y) => (.25 - y / r) * .75 }; return g; }
const stalk = (r, l, r2) => { const g = tube(r, l, r2); g.userData = { tip: LEAF2, at: (x, y, z) => .5 - z / l }; return g; };
const leaf = (l, r) => { const g = new T.ConeGeometry(r, l, 7).translate(0, l / 2, 0); g.scale(1, 1, .35); g.userData = { tip: LEAF2, at: (x, y) => y / l }; return g; };

export const SHAPE = {
  leek: () => { const L = [[(() => { const g = tube(.026, .62, .024); g.userData = { tip: LEAF, at: (x, y, z) => (-z - .05) * 4 }; return g; })(), '#fbf8ee', 0, 0, -.18], [bulb(.036), '#fbf8ee', 0, 0, .14, -Math.PI / 2]]; for (let i = 0; i < 6; i++) L.push([new T.ConeGeometry(.003, .07, 4), '#e6dcc0', Math.cos(i) * .012, Math.sin(i * 2) * .012, .19, Math.PI / 2 + Math.sin(i) * .4, 0, Math.cos(i) * .4]); for (const [a, b, l] of [[0, 0, .62], [.24, .5, .55], [-.26, -.4, .58], [.1, -.55, .46]]) L.push([leaf(l, .030), LEAF, 0, 0, -.46, -Math.PI / 2 + a, 0, b]); return weld(L); },
  pistol: () => weld([[box(.036, .040, .205), CREAM, 0, .030, -.085], [box(.030, .018, .19), PUR, 0, .004, -.075], [stalk(.0115, .075), LEAF, 0, .030, -.215], [box(.030, .115, .046), PUR2, 0, -.052, .002, -.24], [ring(.022, .0045), DARK, 0, -.018, -.052, 0, Math.PI / 2], [cloveGeo, CREAM, 0, .045, .012, .5, 0, 0, .052], [box(.007, .012, .007), DARK, 0, .055, -.18], [bulb(.021), CREAM, 0, -.115, .018], ...[-.03, -.06, -.09].map(z => [box(.038, .026, .005), PUR, 0, .030, z + .06])]),
  smg: () => weld([[box(.050, .068, .27), PUR, 0, .012, -.06], [box(.040, .040, .16), CREAM, 0, .018, -.265], [stalk(.0135, .20, .012), LEAF, 0, .022, -.42], [bulb(.066), CREAM, 0, -.085, -.10], [box(.032, .11, .044), PUR2, 0, -.075, .040, -.22], [tube(.0065, .20), DARK, .014, .02, .165], [tube(.0065, .20), DARK, -.014, .02, .165], [box(.036, .10, .018), PUR2, 0, -.006, .265], [box(.010, .026, .010), DARK, 0, .058, -.31], [box(.012, .020, .10), DARK, 0, .056, -.04], ...[-.22, -.26, -.30].map(z => [ring(.030, .005), LEAF2, 0, .018, z])]),
  shot: () => weld([[stalk(.0165, .50, .0155), LEAF2, .0175, .030, -.40], [stalk(.0165, .50, .0155), LEAF2, -.0175, .030, -.40], [box(.052, .066, .19), PUR2, 0, .018, -.07], [box(.062, .046, .16), CREAM, 0, -.008, -.33], [box(.040, .066, .25), WOOD, 0, -.022, .125, -.16], [box(.044, .096, .030), WOOD, 0, -.046, .245, -.10], [ring(.026, .005), DARK, 0, -.028, -.03, 0, Math.PI / 2], [bulb(.030), CREAM, 0, .060, -.06], ...[-.28, -.32, -.36].map(z => [box(.065, .010, .010), PUR, 0, -.030, z])]),
  tube: () => weld([[tube(.066, .86), CREAM, 0, .02, 0], [tube(.092, .10, .068), PUR, 0, .02, .47], [tube(.074, .05), PUR, 0, .02, -.40], [tube(.072, .035), PUR, 0, .02, -.10], [tube(.072, .035), PUR, 0, .02, .22], [box(.030, .13, .040), PUR2, 0, -.10, -.12], [box(.030, .11, .040), PUR2, 0, -.09, -.32], [box(.02, .06, .09), DARK, -.075, .07, -.18], [tube(.021, .10), LEAF2, -.090, .105, -.18], [tube(.058, .02), DARK, 0, .02, .515]]),
  head: () => weld([[bulb(.082), CREAM, 0, 0, 0, -Math.PI / 2], [leaf(.12, .02), LEAF, 0, 0, .06, Math.PI / 2 + .35, 0, 0], [leaf(.12, .02), LEAF, 0, 0, .06, Math.PI / 2 - .35, 0, 0], [leaf(.12, .02), LEAF, 0, 0, .06, Math.PI / 2, 0, .4]]),
  bomb: () => weld([[bulb(.052), CREAM, 0, 0, 0], [new T.CylinderGeometry(.010, .012, .035, 10), LEAF2, 0, .070, 0], [ring(.017, .003), GOLD, .018, .082, 0], [box(.006, .05, .014), DARK, -.016, .060, 0, 0, 0, .35]]),
  gat: () => weld([[tube(.074, .20), PUR, 0, .01, .02], [tube(.080, .024), GOLD, 0, .01, -.09], [tube(.080, .024), GOLD, 0, .01, .12], [bulb(.100), CREAM, -.125, -.055, .02], [box(.10, .03, .05), PUR2, -.07, -.02, .02], [box(.024, .024, .20), DARK, 0, .14, -.02], [box(.020, .07, .022), DARK, 0, .10, .06], [box(.020, .07, .022), DARK, 0, .10, -.09], [box(.032, .12, .044), PUR2, 0, -.10, .09, -.2], [tube(.05, .05), DARK, 0, .01, .16]]),
  spin: () => { const L = [[tube(.012, .44), DARK, 0, 0, -.22], [tube(.056, .016), GOLD, 0, 0, -.41], [tube(.056, .016), GOLD, 0, 0, -.16]]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; L.push([stalk(.0125, .46), LEAF, Math.cos(a) * .040, Math.sin(a) * .040, -.23]); } return weld(L); },
  vest: () => weld([[bulb(.13), CREAM, 0, 0, 0], [ring(.135, .012), GOLD, 0, -.01, 0, Math.PI / 2], [leaf(.16, .03), LEAF, 0, .12, 0, .3], [leaf(.15, .03), LEAF, 0, .12, 0, -.3, 0, .3]]),
  cash: () => weld([[box(.20, .035, .10), PINK, 0, 0, 0], [box(.052, .038, .103), CREAM, 0, 0, 0], [box(.19, .030, .095), '#e88494', .01, .032, .004, 0, .2]]),
};
export const gunMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: 0 });
const kept = {}; export const shape = k => kept[k] ||= SHAPE[k]();

// name, how it hits, magazine, pause between shots, spread, time to reload, what one finds with it
export const ARM = {
  fist: { n: '拳头', melee: 1, dmg: 1, reach: 1.55, gap: .30, i: 1 },
  leek: { n: '山东大葱', melee: 1, dmg: 2, reach: 2.3, gap: .52, i: 2 },
  pistol: { n: '蒜瓣手枪', clip: 12, pack: 36, gap: .16, dmg: 1.6, spread: .010, rel: 1.1, kick: .6, i: 3 },
  smg: { n: '蒜苗冲锋枪', clip: 30, pack: 90, gap: .085, dmg: .8, spread: .030, rel: 1.5, kick: .28, auto: 1, two: 1, i: 4 },
  shot: { n: '蒜末霰弹枪', clip: 6, pack: 18, gap: .78, dmg: .75, n8: 8, spread: .065, rel: 2.0, kick: 1.3, two: 1, i: 5 },
  tube: { n: '蒜头火箭筒', clip: 1, pack: 4, gap: .4, rel: 1.7, kick: 1.5, two: 1, fly: 46, i: 6 },
  bomb: { n: '蒜瓣雷', clip: 1, pack: 5, gap: .75, rel: .45, kick: 0, toss: 1, i: 7 },
  gat: { n: '加特蒜', clip: 200, pack: 400, gap: .048, dmg: .7, spread: .040, rel: 3.0, kick: .16, auto: 1, two: 1, spin: .45, i: 8 },
};
export const ORDER = Object.keys(ARM);
