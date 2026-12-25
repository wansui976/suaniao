// what people leave about: books on the desks, trays on the tables, thermos flasks beside the hot water, slippers under the bunks.
// Runs last on a storey, with dice of its own, so that the furniture and the seats stand exactly where they stood without it.
import { S, HALL, rng } from './plan.js';

/** C: the tools of furnish_ (rooms.js) */
export function* live_(P, L, C) {
  const { put, foot, hits, keep, inside, at, turn, walls, hang } = C, { items, seats, box, room } = L, { w, h, kind } = P, l = P.lv.indexOf(L), r = rng(P.b.id * 977 + l * 131 + 5), ch = p => r() < p, near = (a, b) => a + r() * (b - a);
  for (let i = 0; i < 6; i++) r(); const had = items.slice();
  // who is in today decides what lies on the desks
  seats.forEach((s, i) => { s.on = (Math.imul(i + 1 + l * 131 + P.b.id * 7, 2654435761) >>> 8) % 1000 / 1000 < s.p; });
  /** put down without asking: things on a table need no room on the floor. a: turned a little, by hand */
  const set = (t, x, z, q, y = 0, a = 0) => { const it = [t, x, z, (q % 4 + 4) % 4, Math.floor(r() * 251), y, a]; items.push(it); return it; };
  /** on or beside a piece of furniture, in its own axes */
  const on = (k, t, x, z, q, y, a) => { const [i, j] = turn(k[3], x, z); return set(t, k[1] + i, k[2] + j, k[3] + q, y, a); };
  /** in front of a seat; the one who sits there looks towards -z. The seat remembers it, so that it can be cleared */
  const by = (s, t, x, z, q, y, a) => { const e = Math.round((s.yaw - Math.PI) / (Math.PI / 2)) & 3, [i, j] = turn(e, x, z), it = set(t, s.x + i, s.z + j, e + q, y, a); (s.its ||= []).push(it); return it; };
  /** what the wall behind the back of a thing is made of; d: how far it is away */
  const wallAt = (k, d) => { const [i, j] = turn(k[3], 0, d), x = k[1] + i, z = k[2] + j; return k[3] & 1 ? L.wx[Math.floor(z / S) * w + Math.round(x / S)] : L.wz[Math.round(z / S) * w + Math.floor(x / S)]; };
  /** stand it on the floor if nothing is there */
  const free = (t, x, z, q, v, solid) => { const f = foot(t, x, z, q); if (!inside(f, v) || hits(f, keep) || hits(f, box, .01)) return null; return put(t, x, z, q, v, { v: Math.floor(r() * 251), soft: solid ? 0 : 1 }); };
  const wide = (x, z, a) => !hits([x - a, z - a, x + a, z + a], box);
  const sat = new Map(), key = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2); for (const s of seats) { const k = key(s.x, s.z); let a = sat.get(k); if (!a) sat.set(k, a = []); a.push(s); }
  const seatAt = (k, x, z) => { const [i, j] = turn(k[3], x, z), X = k[1] + i, Z = k[2] + j; for (const dx of [-.5, 0, .5]) for (const dz of [-.5, 0, .5]) for (const s of sat.get(key(X + dx, Z + dz)) || []) if (Math.hypot(s.x - X, s.z - Z) < .3) return s; return null; };
  yield;

  // ---- desks and tables, seat by seat
  for (let i = 0; i < seats.length; i++) {
    if (i % 60 === 59) yield; const s = seats[i]; if (s.y) continue;
    if (s.eat) { if (L.shop === '奶茶店') continue; if (s.on ? ch(.92) : ch(.06)) by(s, 'tray', 0, -.39, 0, .755, near(-.10, .10)); continue; }
    if (s.cls) { // two to a desk: each keeps to the outer side, the lamp goes between
      const study = room[s.cls]?.t === 'self', m = [seats[i - 1], seats[i + 1]].find(o => o && o.cls === s.cls && Math.abs(Math.hypot(o.x - s.x, o.z - s.z) - .6) < .02); let e = 1; if (m) { const q = Math.round((s.yaw - Math.PI) / (Math.PI / 2)) & 3, [a] = turn(-q & 3, m.x - s.x, m.z - s.z); e = Math.sign(a) || 1; }
      if (s.on) { const x = r(); if (x < .60) by(s, 'books', e * .02, -.51, 0, .765, near(-.3, .3)); else if (x < (study ? .92 : .74)) by(s, 'laptop', 0, -.50, 0, .765, near(-.08, .08)); if (ch(.42)) by(s, 'cup', -e * .215, near(-.62, -.50), 0, .765); if (study && ch(.25)) by(s, 'lamp', e * .30, -.62, 0, .765); if (m && !m.on && !m.bag && ch(.5)) { by(m, 'bag', 0, -.01, 0, .46, near(-.12, .12)); m.bag = 1; } }
      else if (!s.bag && ch(study ? .15 : .03)) { by(s, 'books', e * .02, -.51, 0, .765, near(-.4, .4)); if (ch(.5)) by(s, 'cup', -e * .215, -.55, 0, .765); } continue;
    }
    if (s.lib || room[s.no]?.t === 'group') { // the long tables: a place is held with a book
      if (s.on) { const x = r(); if (x < .42) by(s, 'laptop', 0, -.52, 0, .76, near(-.1, .1)); else if (x < .90) by(s, 'books', -.02, -.50, 0, .76, near(-.35, .35)); if (ch(.45)) by(s, 'cup', .24, near(-.66, -.48), 0, .76); if (ch(.10)) by(s, 'lamp', -.28, -.70, 0, .76); if (s.lib && ch(.28)) by(s, 'bag', .39, .02, 1, 0, near(-.1, .1)); }
      else if (s.lib && ch(.14)) { by(s, 'books', -.02, -.50, 0, .76, near(-.4, .4)); if (ch(.5)) by(s, 'cup', .24, -.56, 0, .76); if (ch(.35)) { by(s, 'bag', 0, -.03, 0, .465, near(-.1, .1)); s.bag = 1; } }
    }
  }
  yield;

  // ---- things that belong to a piece of furniture
  let n = 0; const cols = [], ends = [];
  for (const k of had) {
    if (++n % 90 === 0) yield; const R = room[at(k[1], k[2])], t = R?.t;
    switch (k[0]) {
      case 'bunk': { // whoever works at the desk under the bed sits on its open side and looks at the wall
        if (ch(.5)) set('bunkC', k[1], k[2], k[3]); if (ch(.72)) on(k, 'shoes', -.55, -.42, 0, 0, near(-.1, .1)); if (ch(.55)) on(k, 'flask', near(.42, .55), .25, 0, 0, near(-1, 1)); if (ch(.36)) on(k, 'pail', -.08, .17, 0, 0, near(-1.5, 1.5));
        const s = seatAt(k, .3, -.57), q = r(), its = []; if (q < .34) its.push(on(k, 'laptop', .70, -.02, 2, .76, near(-.12, .12))); else if (q < .78) its.push(on(k, 'books', .70, .0, 2, .76, near(-.3, .3))); if (ch(.30)) on(k, 'snack', .70, .27, 2, .76); if (ch(.42)) on(k, 'lamp', -.22, .06, 2, .76); else if (ch(.6)) its.push(on(k, 'cup', -.2, -.04, 2, .76)); if (s) s.its = its; break;
      }
      case 'ward': if (t === 'dorm') { if (ch(.6)) for (const e of ch(.5) ? [.56, -.56] : [-.56, .56]) { const [i, j] = turn(k[3], e, -.03); if (free('suitcase', k[1] + i, k[2] + j, k[3] + 1, R.no)) break; } } break;
      case 'odesk': { const s = seatAt(k, 0, .66), me = s?.on; if (ch(.45)) on(k, 'files', -.53, -.03, 1, .75); else if (ch(.4)) on(k, 'books', -.53, .08, 1, .75, near(-.25, .25)); if (ch(me ? .8 : .35)) on(k, 'cup', near(.24, .34), .22, 0, .75); if (me && ch(.3)) on(k, 'bag', .50, .52, 0, 0, near(-.4, .4)); break; }
      case 'cab': if (kind !== 'power' && t !== 'hall' && ch(t === 'office' ? .6 : .3)) on(k, 'files', near(-.16, .16), 0, 0, 1.85); break;
      case 'pcdesk': { const s = seatAt(k, 0, .68); if (s?.on) { if (ch(.45)) on(k, 'cup', -.47, .10, 0, .75); if (ch(.25)) on(k, 'bag', -.45, .66, 0, 0, near(-.3, .3)); } break; }
      case 'bench': if (t !== 'lab') break; if (ch(.8)) on(k, 'glass', .30, .42, 0, .83, near(-.2, .2)); if (ch(.6)) on(k, 'micro', -.95, .42, 0, .83, near(-.15, .15)); if (ch(.6)) on(k, 'micro', .10, -.42, 2, .83, near(-.15, .15)); if (ch(.55)) on(k, 'glass', -.32, -.42, 2, .83, near(-.2, .2)); break;
      case 'meet': for (let i = -1; i <= 1; i++) for (const e of [-1, 1]) { const s = seatAt(k, i * 1.1, e * 1.05); if (s?.on && ch(.7)) on(k, 'laptop', i * 1.1 - .27, e * .47, e > 0 ? 0 : 2, .76, near(-.08, .08)); } break;
      case 'till': if (ch(.6)) on(k, 'cup', .02, .16, 0, .89); break;
      case 'front': on(k, 'cup', .25, -.05, 0, 1.10); on(k, 'books', 1.32, -.1, 0, 1.10, .2); break;
      case 'water': if (kind === 'dorm') for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { if (ch(.3)) continue; const [a, b] = turn(k[3], e * (.44 + i * .19), .13 + r() * .03); if (!free('flask', k[1] + a, k[2] + b, k[3], HALL)) break; } break;
      case 'sit': if (t === 'laundry') { if (ch(.8)) on(k, 'pail', near(-.4, .4), 0, 0, .46, r() * 3); } else if (ch(.08)) on(k, ch(.5) ? 'bag' : 'books', near(-.5, .5), 0, 2, .46, near(-.3, .3)); break;
      case 'copier': if (t === 'laundry' && ch(.3)) { const [a, b] = turn(k[3], 0, -.62); free('pail', k[1] + a, k[2] + b, k[3], R.no); } break;
      case 'board': if ((t === 'class' || t === 'self') && L.cei > 2.72 && wallAt(k, .07)) on(k, 'clock', 0, -.036, 0, Math.min(2.56, L.cei - .42)); break;
      case 'tv': if (['meet', 'duty', 'act', 'group'].includes(t) && L.cei > 2.72 && wallAt(k, .11) === 1) on(k, 'clock', 0, .004, 0, Math.min(2.5, L.cei - .42)); break;
      case 'col': cols.push(k); break;
      case 'shelf4': ends.push(k); break;
      case 'screen': { // the projector hangs a third of the way back, clear of fans and lamps, and looks at its screen
        if (!R?.q || !['class', 'pc', 'media', 'self'].includes(t)) break; const U = (k[3] & 1 ? R.q[2] - R.q[0] : R.q[3] - R.q[1]) * S; let best = null, m = .45; for (let u = U * .30; u < U * .55; u += .15) { const [i, j] = turn(k[3], 0, -u), x = k[1] + i, z = k[2] + j; let d = 9; for (const o of had) { const e = o[0] === 'fan' ? .62 : o[0] === 'tube' ? .12 : -1; if (e >= 0 && Math.abs(o[1] - x) < 3 && Math.abs(o[2] - z) < 3) d = Math.min(d, Math.hypot(o[1] - x, o[2] - z) - e); } if (d > m) { m = d; best = [x, z]; if (d > .8) break; } }
        if (best) set('projector', best[0], best[1], k[3] + 2, L.cei); break;
      }
    }
  }
  yield;

  // ---- a mop where the water is, and one behind the door of the store
  for (const o of room) {
    if (!o?.q || !['wc', 'wcf', 'store'].includes(o.t) || !ch(o.t === 'store' ? .45 : .85)) continue; const [x0, z0, x1, z1] = o.q.map(v => v * S), e = .31, C4 = [[x0 + e, z0 + .27, 2], [x1 - e, z0 + .27, 2], [x0 + e, z1 - .27, 0], [x1 - e, z1 - .27, 0], [x0 + .27, (z0 + z1) / 2, 3], [x1 - .27, (z0 + z1) / 2, 1]], a = Math.floor(r() * 4); for (let i = 0; i < 6; i++) { const [x, z, q] = C4[i < 4 ? (i + a) % 4 : i]; if (free('mop', x, z, q, o.no)) break; }
    if (o.t === 'store' && kind === 'stand') for (const [x, z, q] of [[x0 + .6, z1 - .4, 0], [x1 - .6, z1 - .4, 0], [x0 + .6, z0 + .4, 2], [x1 - .6, z0 + .4, 2]]) if (free('balls', x, z, q, o.no)) break;
  }
  yield;

  if (kind === 'gym') { let k = 0; const done = []; walls((x, z, q, len, a, e, ax, s) => { const u = ax ? x : z; for (let v = a + 1.2; v < e - 1 && k < 4; v += 2.5) { const X = ax ? u : v, Z = ax ? v : u; if (done.some(g => Math.hypot(g[0] - X, g[1] - Z) < 16)) continue; if (hang('balls', u, v, ax, s, { v: 0 })) { done.push([X, Z]); k++; } } }); }
  // the canteen: where the trays go back, and the free soup
  if (kind === 'canteen') {
    const done = [], spot = (t, d, max, f) => { let k = 0; const one = (x, z, q, solid) => { if (k >= max || done.some(g => Math.hypot(g[0] - x, g[1] - z) < 9)) return; const [i, j] = turn(q, 0, -.95); if (hits([x + i - .45, z + j - .45, x + i + .45, z + j + .45], box)) return; const it = free(t, x, z, q, HALL, solid); if (it) { done.push([x, z]); k++; f?.(it); } }; for (const c of cols) for (let q = 0; q < 4; q++) { const [i, j] = turn(q, 0, -(.33 + d)); one(c[1] + i, c[2] + j, q, 1); } walls((x, z, q, len, a, e, ax, s) => { const u = ax ? x : z; for (let v = a + 1; v < e - .8; v += 1.5) { const m = d + .04; one(ax ? u + (s ? m : -m) : v, ax ? v : u + (s ? m : -m), ax ? s ? 3 : 1 : s ? 2 : 0, 1); } }); };
    spot('tea', .28, 3, it => { on(it, 'urn', -.24, 0, 0, .42); on(it, 'urn', .24, 0, 0, .42); }); spot('trayrack', .30, 4);
  }
  // the library: a trolley at the end of a row of shelves, its books waiting to go back
  if (kind === 'lib') { const done = []; for (const k of ends) for (const e of [1, -1]) { const x = k[1] + turn(k[3], e * 2.62, 0)[0], z = k[2] + turn(k[3], e * 2.62, 0)[1]; if (done.length > 5 || done.some(g => Math.hypot(g[0] - x, g[1] - z) < 11) || ch(.4)) continue; const [i, j] = turn(k[3], e * 3.75, 0); if (!wide(k[1] + i, k[2] + j, .45)) continue; if (free('cart', x, z, k[3], HALL, 1)) done.push([x, z]); } }
  yield;
  // ---- corridors and halls: a red cabinet every fifteen metres
  { const done = [], far = P.small ? 40 : 14.5; walls((x, z, q, len, a, e, ax, s) => { const u = ax ? x : z; for (let v = a + .8; v < e - .5; v += .9) { const X = ax ? u : v, Z = ax ? v : u; if (done.some(g => Math.hypot(g[0] - X, g[1] - Z) < far)) continue; if (!wide(X, Z, .42)) continue; if (hang('ext', u, v, ax, s, { soft: 1, v: 0 })) done.push([X, Z]); } }); }
}

/** nothing of anybody else's in front of this seat */
export const clear = (L, s) => { if (!s?.its) return; const K = new Set(s.its); L.items = L.items.filter(i => !K.has(i)); s.its = null; };
