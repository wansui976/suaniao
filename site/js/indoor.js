// the small things that make a campus room look lived in: thermos flasks, bed curtains, book stacks, trays of rice, a clock on the wall.
// Written for props.js: every entry of MORE takes props.js's Shape and draws with its own box / tube / face, so it joins MAKE as one more
// kind of furniture and is drawn by the same instanced, room-lit material. Same rules as props.js: metres, origin on the floor under the
// middle, the front looks towards -z (someone using it stands or sits on the +z side looking -z), things on the ceiling hang down from y = 0,
// things on a wall have their back at about z = +0.05. Surface kinds as props.js: 0 matt, 1 metal, 2 books, 3 goods, 4 lamp, 8 wood, 9 glass.
const TAU = Math.PI * 2, hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const STEEL = '#b9c0c6', DARK = '#3a3f46', WHITE = '#eceae4', CHROME = '#d4d8db', BLACK = '#202326';

// ---------------------------------------------------------------- shapes props.js has no word for, drawn through s.face
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** a tube from a to b along any axis, radius r0 at a and r1 at b */
export function cyl(s, a, b, r0, r1, n, col, k = 0, cap = true) {
  const d = norm(sub(b, a)), x = norm(cross(Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d)), y = cross(d, x), c = hex(col), P = (o, r, t) => add(add(o, x, Math.cos(t) * r), y, Math.sin(t) * r);
  for (let i = 0; i < n; i++) { const t0 = i / n * TAU, t1 = (i + 1) / n * TAU, m = add([0, 0, 0], add(add([0, 0, 0], x, Math.cos((t0 + t1) / 2)), y, Math.sin((t0 + t1) / 2))); s.face([P(a, r0, t0), P(a, r0, t1), P(b, r1, t1), P(b, r1, t0)], m, c, k); if (cap) { if (r1 > .004) s.face([b, b, P(b, r1, t0), P(b, r1, t1)], d, c, k); if (r0 > .004) s.face([a, a, P(a, r0, t1), P(a, r0, t0)], [-d[0], -d[1], -d[2]], c, k); } }
  return s;
}
/** a ball, squashed by sy */
export function ball(s, o, r, n, col, k = 0, sy = 1, half = false) { const c = hex(col), h = n >> 1, Q = (i, j) => { const a = i / n * TAU, b = j / h * Math.PI; return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; }; for (let j = 0; j < (half ? h >> 1 : h); j++) for (let i = 0; i < n; i++) { const v = [Q(i, j), Q(i + 1, j), Q(i + 1, j + 1), Q(i, j + 1)], m = norm(v.reduce((p, q) => add(p, q), [0, 0, 0])); s.face(v.map(q => [o[0] + q[0] * r, o[1] + q[1] * r * sy, o[2] + q[2] * r]), m, c, k); } return s; }
/** a box turned freely: centre, three half axes */
export function obox(s, o, ax, ay, az, col, k = 0) { const c = hex(col), V = (i, j, l) => add(add(add(o, ax, i), ay, j), az, l); for (const [n, q] of [[ax, [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]], [ax.map(v => -v), [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]], [ay, [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]], [ay.map(v => -v), [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]], [az, [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [az.map(v => -v), [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]]]) s.face(q.map(p => V(...p)), norm(n), c, k); return s; }
/** a bent rod through points */
export function rod(s, P, r, n, col, k = 1) { for (let i = 0; i + 1 < P.length; i++) cyl(s, P[i], P[i + 1], r, r, n, col, k, i === 0 || i === P.length - 2); return s; }

// ---------------------------------------------------------------- the things
export const MORE = {
  // ---- dorm
  /** 暖水壶: the flowered thermos flask every dorm fills at the boiler room */
  flask: s => { const sh = '#d4483c'; cyl(s, [0, 0, 0], [0, .02, 0], .068, .068, 12, '#8e2a22'); cyl(s, [0, .02, 0], [0, .29, 0], .066, .066, 12, sh); cyl(s, [0, .29, 0], [0, .34, 0], .066, .04, 12, sh); cyl(s, [0, .34, 0], [0, .37, 0], .036, .036, 10, CHROME, 1); cyl(s, [0, .37, 0], [0, .405, 0], .032, .028, 10, '#e6dcc2'); s.box(0, .05, -.066, .07, .2, .004, '#f3e7c8'); rod(s, [[.066, .26, 0], [.10, .25, 0], [.10, .10, 0], [.066, .09, 0]], .009, 5, '#8e2a22', 0); },
  /** 脸盆和水桶: the plastic washbasin on its bucket, towel over the edge */
  pail: s => { cyl(s, [0, 0, 0], [0, .30, 0], .13, .16, 14, '#2f6fb5', 0); cyl(s, [0, .30, 0], [0, .31, 0], .165, .165, 14, '#285e9c', 0); cyl(s, [0, .31, 0], [0, .40, 0], .17, .24, 16, '#d8433a', 0, false); cyl(s, [0, .312, 0], [0, .316, 0], .17, .17, 16, '#c23a32', 0); cyl(s, [0, .40, 0], [0, .41, 0], .245, .245, 16, '#c23a32', 0, false); s.box(-.10, .30, -.24, .16, .11, .01, '#f0e6c8').box(-.10, .405, -.13, .16, .008, .22, '#f0e6c8'); rod(s, [[-.15, .29, 0], [0, .36, 0], [.15, .29, 0]], .006, 4, '#e8e8e2'); },
  /** 行李箱: the suitcase standing by the wardrobe, handle out */
  suitcase: s => { const c = '#3c5c80'; s.box(0, .06, 0, .40, .62, .24, c); for (const x of [-.12, 0, .12]) s.box(x, .08, -.121, .05, .58, .006, '#34506f'); s.box(0, .66, 0, .14, .02, .05, BLACK).box(0, .36, .121, .02, .14, .02, BLACK); for (const x of [-.06, .06]) s.box(x, .68, .08, .015, .14, .015, CHROME, 1); s.box(0, .82, .08, .14, .02, .025, BLACK); for (const x of [-.16, .16]) for (const z of [-.09, .09]) cyl(s, [x - .012, .03, z], [x + .012, .03, z], .03, .03, 8, BLACK); },
  /** 床帘: curtains round the top bunk, gathered back at the ladder end (-x). Stands on the same spot and turn as the bunk */
  bunkC: s => { const C = ['#8fa7c9', '#9fb5d4'], y0 = 1.70, y1 = 2.10, F = (x0, z0, x1, z1, n, k) => { for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, w = (i % 2 ? .025 : -.025), X0 = x0 + (x1 - x0) * a, X1 = x0 + (x1 - x0) * b, Z0 = z0 + (z1 - z0) * a, Z1 = z0 + (z1 - z0) * b, nx = z1 - z0 ? 1 : 0, nz = x1 - x0 ? 1 : 0; s.face([[X0 + w * nx, y0, Z0 + w * nz * -1], [X1 - w * nx, y0, Z1 - w * nz * -1], [X1 - w * nx, y1, Z1 - w * nz * -1], [X0 + w * nx, y1, Z0 + w * nz * -1]], [nx ? 1 : 0, 0, nz ? -1 : 0], hex(C[i % 2]), k); } };
    F(-.42, -.48, .99, -.48, 14, 0); s.box(-.80, y0, -.48, .36, y1 - y0, .08, C[0]);    // front, gathered back at the ladder end (-x, as props.js bunk)
    F(-.99, .48, .99, .48, 18, 0); F(-1.0, -.48, -1.0, .48, 8, 0); F(1.0, -.48, 1.0, .48, 8, 0);
    s.box(0, 2.10, -.48, 2.0, .02, .02, STEEL, 1).box(0, 2.10, .48, 2.0, .02, .02, STEEL, 1).box(-1.0, 2.10, 0, .02, .02, .96, STEEL, 1).box(1.0, 2.10, 0, .02, .02, .96, STEEL, 1); },
  /** 鞋: a pair of slippers and a pair of trainers under the bed */
  shoes: s => { for (const x of [-.38, -.27]) { s.box(x, 0, 0, .09, .02, .25, '#3d6fb0').box(x, .02, -.05, .09, .03, .05, '#3d6fb0'); } for (const x of [.12, .25]) { s.box(x, 0, 0, .10, .03, .28, WHITE).box(x, .03, .02, .095, .07, .22, '#2d3036').box(x, .03, -.10, .09, .04, .06, '#2d3036'); s.box(x, .07, .03, .06, .012, .08, WHITE); } },
  /** 笔记本电脑: open, its screen facing whoever sits on the +z side */
  laptop: s => { s.box(0, 0, 0, .34, .018, .24, '#9aa0a6', 1).box(0, .018, .03, .30, .002, .12, '#2b2e33').box(0, .018, .10, .10, .002, .05, '#7c8288', 1); const h = [0, .02, -.115], a = -.22; obox(s, add(h, [0, Math.cos(a) * .11, Math.sin(a) * .11]), [.17, 0, 0], [0, Math.cos(a) * .11, Math.sin(a) * .11], [0, Math.sin(a) * -.006, Math.cos(a) * .006], '#8d939a', 1); obox(s, add(h, [0, Math.cos(a) * .11 + Math.sin(a) * .007, Math.sin(a) * .11 + Math.cos(a) * .007]), [.155, 0, 0], [0, Math.cos(a) * .095, Math.sin(a) * .095], [0, 0, .001], '#1d3a52', 4); },
  /** 泡面: three cups of instant noodles, one opened with the fork in it */
  snack: s => { const P = [[-.04, 0, '#c8302a'], [.05, 0, '#e8a020'], [.0, .11, '#c8302a']]; for (const [x, y, c] of P) { cyl(s, [x, y, .02], [x, y + .11, .02], .045, .058, 12, c); cyl(s, [x, y + .11, .02], [x, y + .112, .02], .06, .06, 12, '#f3efe4'); s.box(x, y + .04, -.032, .05, .03, .006, '#fff3c8'); } },
  // ---- study
  /** 书堆: textbooks lying on a desk */
  books: s => { const B = [[.26, .19, .025, '#2f5d8a', 0], [.24, .18, .03, '#a8382c', .02], [.21, .15, .02, '#e2c35a', -.03], [.25, .18, .035, '#3f7a52', .015], [.19, .13, .015, '#e8e4da', -.01]]; let y = 0; for (const [w, d, h, c, o] of B) { s.box(o, y, o * .6, w, h, d, c).box(o + .004, y + .003, o * .6, w - .012, h - .006, d + .002, '#f4f1e8'); y += h; } },
  /** 书包: a school backpack standing on the floor, front pocket to -z */
  bag: s => { const c = '#2d3e56'; s.box(0, 0, 0, .30, .40, .15, c); cyl(s, [-.15, .40, 0], [.15, .40, 0], .075, .075, 10, c); s.box(0, .04, -.09, .24, .18, .05, '#384c68'); s.box(0, .23, -.077, .18, .01, .01, '#c8a040'); s.box(0, .46, 0, .05, .04, .02, BLACK); for (const x of [-.09, .09]) s.box(x, .06, .085, .05, .38, .02, '#22303f'); for (const x of [-.155, .155]) s.box(x, .05, 0, .02, .16, .10, '#384c68'); cyl(s, [-.17, .05, 0], [-.17, .22, 0], .028, .028, 8, '#7fb6d8'); },
  /** 保温杯: the steel vacuum cup on every desk */
  cup: s => { cyl(s, [0, 0, 0], [0, .18, 0], .036, .036, 12, '#6f8f8a', 1); cyl(s, [0, .18, 0], [0, .215, 0], .037, .037, 12, CHROME, 1); },
  /** 台灯: the folding desk lamp of every library and dorm desk */
  lamp: s => { cyl(s, [0, 0, .04], [0, .025, .04], .075, .07, 14, WHITE); rod(s, [[0, .025, .04], [0, .26, .08], [0, .40, -.06]], .011, 6, WHITE, 0); cyl(s, [0, .40, -.06], [0, .35, -.13], .025, .07, 12, WHITE, 0, false); cyl(s, [0, .352, -.128], [0, .348, -.135], .055, .055, 10, '#fff4dc', 4); },
  /** 挂钟: the red-rimmed clock above the board; origin at its bottom, back on the wall */
  clock: s => { const y = .17; cyl(s, [0, y, .045], [0, y, .005], .17, .17, 24, '#b9312a'); cyl(s, [0, y, .004], [0, y, .003], .15, .15, 24, '#f6f3ea'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 3 ? .13 : .125; s.box(Math.sin(a) * r, y + Math.cos(a) * r - .008, 0, i % 3 ? .006 : .01, .016, .002, BLACK); } obox(s, [Math.sin(1.2) * .04, y + Math.cos(1.2) * .04, -.001], [.006, 0, 0].map((v, i) => i === 0 ? Math.cos(1.2) * .006 : i === 1 ? -Math.sin(1.2) * .006 : 0), [Math.sin(1.2) * .045, Math.cos(1.2) * .045, 0], [0, 0, .002], BLACK); obox(s, [Math.sin(-.4) * .06, y + Math.cos(-.4) * .06, -.003], [Math.cos(-.4) * .004, -Math.sin(-.4) * .004, 0], [Math.sin(-.4) * .065, Math.cos(-.4) * .065, 0], [0, 0, .002], BLACK); },
  /** 投影仪: hangs from the ceiling (origin at the ceiling), lens towards -z */
  projector: s => { s.box(0, -.03, 0, .2, .03, .2, WHITE).tube(0, -.48, 0, .02, .45, STEEL, 1, 6).box(0, -.50, 0, .16, .03, .12, STEEL, 1); s.box(0, -.63, 0, .36, .12, .30, '#e9e9e4'); cyl(s, [.08, -.57, -.15], [.08, -.57, -.17], .038, .034, 12, BLACK); cyl(s, [.08, -.57, -.17], [.08, -.57, -.171], .028, .028, 10, '#c8d8ff', 4); s.box(-.08, -.53, -.151, .1, .02, .002, '#5a6066'); s.box(.13, -.60, -.151, .01, .01, .002, '#4cff7a', 4); },
  /** 还书车: the library's return trolley, two shelves of books each side */
  cart: s => { const f = '#8a949c'; s.box(0, .08, 0, .86, .02, .44, f, 1).box(0, .42, 0, .86, .02, .44, f, 1).box(0, .76, 0, .86, .02, .44, f, 1); for (const x of [-.42, .42]) for (const z of [-.2, .2]) s.box(x, .06, z, .025, .8, .025, f, 1); for (const x of [-.42, .42]) for (const z of [-.18, .18]) { cyl(s, [x, .035, z - .015], [x, .035, z + .015], .035, .035, 8, BLACK); } s.box(0, .1, 0, .84, .3, .02, '#c8ccd0'); for (const y of [.105, .445]) for (const z of [-.105, .105]) s.box(0, y, z, .82, .25, .19, '#8a6f58', 2); for (let i = 0; i < 5; i++) s.box(-.3 + i * .14, .78, 0, .03 + i % 2 * .01, .22, .17, ['#2f5d8a', '#a8382c', '#3f7a52', '#e2c35a', '#5a4a7a'][i]); rod(s, [[.42, .76, -.2], [.52, .92, -.2], [.52, .92, .2], [.42, .76, .2]], .012, 6, f); },
  // ---- canteen
  /** 餐盘: a steel tray of rice and two dishes, soup and chopsticks */
  tray: s => { s.box(0, 0, 0, .36, .008, .27, CHROME, 1); for (const [x, z, w, d] of [[0, -.132, .36, .008], [0, .132, .36, .008], [-.176, 0, .008, .27], [.176, 0, .008, .27], [0, .01, .34, .006], [-.04, -.07, .006, .12]]) s.box(x, .008, z, w, .022, d, CHROME, 1); ball(s, [.09, .02, .065], .075, 10, '#f4f1e8', 0, .45, true); s.box(-.11, .008, -.07, .12, .02, .1, '#4a8a3a').box(.04, .008, -.07, .14, .02, .1, '#9a4a26'); for (let i = 0; i < 4; i++) s.box(.02 + i * .03, .028, -.08 + i % 2 * .02, .022, .012, .022, '#d8a030'); cyl(s, [-.09, .008, .065], [-.09, .06, .065], .045, .055, 12, WHITE); cyl(s, [-.09, .05, .065], [-.09, .052, .065], .05, .05, 12, '#c89a4a'); for (const x of [.16, .175]) s.box(x, .03, 0, .007, .007, .24, '#c8a070'); },
  /** 餐盘回收车: the trolley where trays go back, three left on its rails */
  trayrack: s => { const f = CHROME; for (const x of [-.48, .48]) for (const z of [-.26, .26]) s.box(x, .06, z, .03, 1.34, .03, f, 1); for (let i = 0; i < 9; i++) { const y = .2 + i * .14; for (const x of [-.465, .465]) s.box(x, y, 0, .02, .01, .52, f, 1); } s.box(0, 1.4, 0, 1.0, .03, .56, f, 1).box(0, .06, 0, 1.0, .03, .56, f, 1); for (const x of [-.46, .46]) for (const z of [-.24, .24]) cyl(s, [x, .035, z - .015], [x, .035, z + .015], .035, .035, 8, BLACK); for (const i of [0, 1, 3, 4, 7]) { const y = .21 + i * .14; s.box(0, y, 0, .9, .008, .5, '#c8ccd0', 1); if (i % 3 === 1) ball(s, [.15, y + .008, .08], .07, 8, '#f4f1e8', 0, .35, true); if (i === 3) s.box(-.2, y + .008, -.1, .12, .012, .1, '#9a4a26'); } },
  /** 汤桶: the steel soup urn with a tap, free soup in every canteen */
  urn: s => { cyl(s, [0, 0, 0], [0, .06, 0], .16, .16, 14, DARK, 1); cyl(s, [0, .06, 0], [0, .50, 0], .2, .2, 18, CHROME, 1); cyl(s, [0, .50, 0], [0, .54, 0], .205, .18, 18, CHROME, 1); cyl(s, [0, .54, 0], [0, .58, 0], .03, .03, 8, BLACK); cyl(s, [0, .12, -.2], [0, .12, -.27], .018, .018, 8, CHROME, 1); s.box(0, .10, -.27, .03, .05, .03, BLACK); for (const x of [-.2, .2]) s.box(x, .42, 0, .03, .02, .08, BLACK); },
  // ---- corridors, labs, gym, office
  /** 灭火器箱: the red cabinet in every corridor, two extinguishers behind the glass */
  ext: s => { const R = '#c0281f'; s.box(0, 0, .09, .46, .62, .02, R).box(-.22, 0, 0, .02, .62, .2, R).box(.22, 0, 0, .02, .62, .2, R).box(0, .6, 0, .46, .02, .2, R).box(0, 0, 0, .46, .02, .2, R).box(0, .02, -.095, .42, .14, .01, R).box(0, .16, -.097, .42, .42, .006, '#6f8a96', 9).box(0, .45, -.101, .26, .05, .002, '#f6efd8'); for (const x of [-.1, .1]) { cyl(s, [x, .02, .01], [x, .44, .01], .07, .07, 12, '#d8302a'); cyl(s, [x, .44, .01], [x, .48, .01], .03, .03, 8, BLACK); s.box(x, .47, .01, .08, .02, .02, BLACK); cyl(s, [x + .02, .46, -.02], [x + .03, .46, -.05], .012, .012, 6, '#e0e4e8', 1); } },
  /** 拖把和水桶: the cleaner's corner: a bucket with a wringer and a mop against the wall */
  mop: s => { cyl(s, [0, 0, 0], [0, .30, 0], .15, .18, 14, '#e8b820'); s.box(0, .30, -.08, .30, .08, .08, '#d8a818'); rod(s, [[-.05, .02, .05], [-.12, 1.32, .14]], .014, 6, '#8a9aa6'); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; rod(s, [[-.05, .12, .05], [-.05 + Math.cos(a) * .07, .02, .05 + Math.sin(a) * .07]], .012, 4, '#d6d0c0', 0); } cyl(s, [0, .30, 0], [0, .28, 0], .175, .175, 14, '#5a8ab8'); },
  /** 玻璃器皿: a beaker, a conical flask and a rack of test tubes on the lab bench */
  glass: s => { cyl(s, [-.15, 0, 0], [-.15, .12, 0], .045, .045, 12, '#a8c4cc', 9, false); cyl(s, [-.15, .002, 0], [-.15, .07, 0], .042, .042, 12, '#c8e05a'); cyl(s, [-.03, 0, 0], [-.03, .10, 0], .06, .018, 12, '#a8c4cc', 9, false); cyl(s, [-.03, .10, 0], [-.03, .15, 0], .016, .016, 8, '#a8c4cc', 9, false); cyl(s, [-.03, .002, 0], [-.03, .05, 0], .057, .04, 12, '#3a7ad8'); s.box(.13, 0, 0, .2, .015, .07, '#e8e4da').box(.13, .09, 0, .2, .012, .07, '#e8e4da').box(.04, 0, 0, .012, .1, .07, '#e8e4da').box(.22, 0, 0, .012, .1, .07, '#e8e4da'); const L = ['#d84a3a', '#3a7ad8', '#e8c040', '#5ab05a', '#e8e4da']; for (let i = 0; i < 5; i++) { const x = .07 + i * .03; cyl(s, [x, .015, 0], [x, .14, 0], .009, .009, 6, '#a8c4cc', 9, false); cyl(s, [x, .016, 0], [x, .06 + i % 3 * .015, 0], .008, .008, 6, L[i]); } },
  /** 显微镜: eyepieces towards whoever sits on the +z side */
  micro: s => { const W = '#e8e6e0'; s.box(0, 0, 0, .18, .03, .24, W).box(0, .03, .08, .07, .26, .06, W).box(0, .28, .04, .06, .06, .14, W).box(0, .13, -.02, .14, .012, .12, BLACK); cyl(s, [0, .27, -.02], [0, .24, -.02], .03, .03, 10, BLACK); cyl(s, [0, .24, -.02], [0, .20, -.02], .008, .006, 6, CHROME, 1); for (const x of [-.022, .022]) cyl(s, [x, .32, .06], [x, .40, .12], .014, .014, 8, BLACK); for (const x of [-1, 1]) cyl(s, [x * .035, .09, .08], [x * .055, .09, .08], .025, .025, 10, BLACK); },
  /** 篮球车: the PE store's ball cage, a dozen basketballs */
  balls: s => { const f = STEEL; for (const x of [-.42, .42]) for (const z of [-.24, .24]) s.box(x, .06, z, .025, .84, .025, f, 1); for (const y of [.12, .5, .88]) { s.box(0, y, -.24, .86, .015, .015, f, 1).box(0, y, .24, .86, .015, .015, f, 1).box(-.42, y, 0, .015, .015, .5, f, 1).box(.42, y, 0, .015, .015, .5, f, 1); } for (let i = 0; i < 8; i++) s.box(-.35 + i * .1, .12, -.245, .008, .76, .008, f, 1); s.box(0, .12, 0, .84, .015, .48, f, 1); for (const x of [-.4, .4]) for (const z of [-.22, .22]) cyl(s, [x, .04, z - .015], [x, .04, z + .015], .04, .04, 8, BLACK); for (let i = 0; i < 10; i++) { const top = i >= 8, x = top ? -.1 + (i - 8) * .22 : -.3 + (i % 4) * .2, z = top ? 0 : i < 4 ? -.11 : .11, y = top ? .45 : .25; ball(s, [x, y, z], .12, 8, '#d8642a'); } },
  /** 文件盒: a row of magazine files on a desk or shelf */
  files: s => { for (let i = 0; i < 6; i++) { const x = -.21 + i * .084, c = i % 3 === 2 ? '#e8e4da' : '#3a6aa8'; s.box(x, 0, 0, .075, .3, .24, c); s.box(x, .14, -.121, .05, .09, .002, '#f6f3ea'); } },
};
/** footprint (x, z) and height of each, as rooms.js SIZE */
export const MORE_SIZE = { flask: [.2, .14, .41], pail: [.5, .5, .42], suitcase: [.42, .26, .84], bunkC: [2.0, .95, 2.2], shoes: [.75, .3, .12], laptop: [.34, .26, .24], snack: [.3, .14, .23], books: [.3, .22, .13], bag: [.36, .22, .5], cup: [.08, .08, .22], lamp: [.16, .26, .45], clock: [.34, .05, .34], projector: [.36, .32, 0], cart: [1.06, .46, 1.0], tray: [.36, .27, .08], trayrack: [1.0, .58, 1.43], urn: [.42, .55, .58], ext: [.46, .22, .62], mop: [.5, .4, 1.35], glass: [.45, .12, .16], micro: [.18, .26, .42], balls: [.9, .52, .9], files: [.5, .24, .3] };
/** names, for the HUD */
export const MORE_NAME = { flask: '暖水壶', pail: '脸盆和水桶', suitcase: '行李箱', bunkC: '床帘', shoes: '鞋', laptop: '笔记本电脑', snack: '泡面', books: '书堆', bag: '书包', cup: '保温杯', lamp: '台灯', clock: '挂钟', projector: '投影仪', cart: '还书车', tray: '餐盘', trayrack: '餐盘回收车', urn: '汤桶', ext: '灭火器箱', mop: '拖把和水桶', glass: '玻璃器皿', micro: '显微镜', balls: '篮球车', files: '文件盒' };
/**
 * Where each goes, in rooms.js terms. on: what it stands on ('floor', or a kind it sits on top of, at that kind's top height y);
 * at: where in the room; rooms: which room kinds. A suggestion for furnish_, not a rule.
 */
export const WHERE = {
  flask: { rooms: ['dorm'], on: 'floor', at: 'under the desk of a bunk, or by the door; 1 or 2 a room', y: 0 },
  pail: { rooms: ['dorm', 'laundry'], on: 'floor', at: 'under a bunk or by the balcony door', y: 0 },
  suitcase: { rooms: ['dorm'], on: 'floor', at: 'beside a wardrobe, or on top of it (y 2.0)', y: 0 },
  bunkC: { rooms: ['dorm'], on: 'bunk', at: 'same x, z and turn as the bunk it hangs on; about half of the bunks', y: 0 },
  shoes: { rooms: ['dorm'], on: 'floor', at: 'under a bunk, front edge', y: 0 },
  laptop: { rooms: ['dorm', 'self', 'office', 'group'], on: 'desk / odesk / rtable / bunk desk', at: 'on the desk top; screen faces the seat', y: .75 },
  snack: { rooms: ['dorm'], on: 'bunk desk', at: 'corner of the desk top', y: .76 },
  books: { rooms: ['class', 'self', 'lecture', 'dorm', 'office'], on: 'desk / rtable', at: 'on a desk top, a few per room; turn freely', y: .765 },
  bag: { rooms: ['class', 'self', 'lecture', 'dorm'], on: 'floor or chair', at: 'beside a seat (floor) or on a chair (y .465)', y: 0 },
  cup: { rooms: ['class', 'self', 'office', 'dorm'], on: 'desk / rtable / odesk', at: 'on a desk top', y: .765 },
  lamp: { rooms: ['self', 'dorm'], on: 'rtable / bunk desk', at: 'far edge of the desk', y: .76 },
  clock: { rooms: ['class', 'self', 'lecture', 'office', 'meet'], on: 'wall', at: 'back wall or above the board, y about 2.6', y: 2.6 },
  projector: { rooms: ['class', 'lecture', 'meet', 'media'], on: 'ceiling', at: 'a third of the way back, lens to the screen', y: 'cei' },
  cart: { rooms: ['self'], on: 'floor', at: 'end of a row of shelves', y: 0 },
  tray: { rooms: ['canteen'], on: 'table4', at: 'on the table top in front of a seat', y: .755 },
  trayrack: { rooms: ['canteen'], on: 'floor', at: 'by the exit or a column', y: 0 },
  urn: { rooms: ['canteen'], on: 'floor / stall', at: 'end of the serving counter (y .98) or by a column', y: 0 },
  ext: { rooms: ['hall'], on: 'floor', at: 'against a corridor wall, every 15 m or so', y: 0 },
  mop: { rooms: ['wc', 'wcf', 'store', 'hall'], on: 'floor', at: 'a corner', y: 0 },
  glass: { rooms: ['lab'], on: 'bench', at: 'on the bench top', y: .83 },
  micro: { rooms: ['lab'], on: 'bench', at: 'on the bench top, eyepieces to the stool', y: .83 },
  balls: { rooms: ['gym', 'store'], on: 'floor', at: 'by a wall of the hall', y: 0 },
  files: { rooms: ['office'], on: 'odesk / cab', at: 'back of the desk top', y: .75 },
};

// ---------------------------------------------------------------- for the preview page: props.js's Shape, as it is there
export class Shape {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.q = []; this.x = []; }
  face(V, n, c, k, uv, cell = [0, 1]) { const o = this.p.length / 3; V.forEach((v, i) => { this.p.push(...v); this.n.push(...n); this.c.push(...c, k); this.u.push(...(uv ? uv[i] : [0, 0])); this.q.push(...cell); }); this.x.push(o, o + 1, o + 2, o, o + 2, o + 3); return this; }
  box(x, y, z, w, h, d, col, k = 0) { const a = x - w / 2, b = x + w / 2, e = y, f = y + h, g = z - d / 2, i = z + d / 2, c = hex(col); this.face([[a, e, i], [b, e, i], [b, f, i], [a, f, i]], [0, 0, 1], c, k); this.face([[b, e, g], [a, e, g], [a, f, g], [b, f, g]], [0, 0, -1], c, k); this.face([[b, e, i], [b, e, g], [b, f, g], [b, f, i]], [1, 0, 0], c, k); this.face([[a, e, g], [a, e, i], [a, f, i], [a, f, g]], [-1, 0, 0], c, k); this.face([[a, f, i], [b, f, i], [b, f, g], [a, f, g]], [0, 1, 0], c, k); if (e > .02) this.face([[a, e, g], [b, e, g], [b, e, i], [a, e, i]], [0, -1, 0], c, k); return this; }
  tube(x, y, z, r, h, col, k = 0, n = 8, r2 = r) { const c = hex(col); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)], m = [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)]; this.face([[x + B[0] * r, y, z + B[1] * r], [x + A[0] * r, y, z + A[1] * r], [x + A[0] * r2, y + h, z + A[1] * r2], [x + B[0] * r2, y + h, z + B[1] * r2]], m, c, k); this.face([[x, y + h, z], [x + B[0] * r2, y + h, z + B[1] * r2], [x + A[0] * r2, y + h, z + A[1] * r2], [x, y + h, z]], [0, 1, 0], c, k); } return this; }
  legs(w, d, h, col = DARK, t = .035, z0 = 0) { for (const a of [-1, 1]) for (const b of [-1, 1]) this.box(a * (w / 2 - t), 0, z0 + b * (d / 2 - t), t, h, t, col, 1); return this; }
}
/** plain arrays of one kind, for the preview page (props.js builds its own geometry from the same Shape) */
export const build = t => { const s = new Shape(); MORE[t](s); return s; };
