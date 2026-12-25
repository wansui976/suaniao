// what the E key does: talk, ride, drive, sit down, take the lift, buy something
import { G, $, clamp, rnd, pick, touch, store, fmt } from './core.js';
import { hero } from './play.js';
import { POSE, LOOK, BOWL } from './people.js';
import { passer, nameOf, saysOf } from './who.js';
import { speak, line, screen, goal, hush } from './ui.js';
const { S, view } = G;
const TALK = {
  tutor: ['先坐下听课，问题下课再问。', '同学，走错教室了吧？来都来了，坐。', '论文发我邮箱，今晚发，算了，明早发。'],
  auntie: ['打饭不要手抖的窗口？我就是。', '伢，多吃点，瘦得像根蒜苗。', '热干面拌快点，坨了莫怪我。'],
  courier: ['取件码报一下。', '你这件是到付的。', '同学，帮忙把纸箱踩扁一下，谢了。'],
  guard: ['进楼请刷卡。算了，你进来吧。', '电动车莫推进来充电，抓到就锁。', '晚上十一点关门，莫又翻窗户。'],
  student: ['这里有人，他去接水了。', '帮我占个座，下次我帮你占。', '你也来自习？那我压力又大了。', '早八的教室，永远只有后排是满的。'],
  sport: ['来一局？三缺一。', '等我把这组做完。', '别看我，我也是第一次来。'],
};
const STUDY = ['这一页，看懂了。上一页，算了。', '旁边那个人已经写了三张草稿纸了。', '高数课本的第一页，是全书翻得最旧的一页。', '靠窗的座，光正好，人有点困。', '手机翻过去，屏幕朝下。再坚持十五分钟。', '概率论说，考到没复习的那章，概率是一。'];
const FOOD = { '来杯奶茶': ['三分糖，少冰，加珍珠。', '一杯奶茶'], '来碗热干面': ['芝麻酱多一点，莫放香菜。', '一碗热干面'] }, DISH = [['一份豆皮', '四块'], ['一碗热干面', '五块'], ['藕汤配米饭', '九块'], ['番茄炒蛋盖饭', '八块'], ['武昌鱼', '十二块'], ['蒜蓉菜薹', '三块']], DRINK = ['冰峰汽水', '北冰洋', '大白兔酸奶', '东湖矿泉水'];
const PARCEL = ['一箱大蒜。寄件人：外婆。', '五本二手高数，没人翻过。', '一床凉席，十二月才到。', '抽纸，四十八包。室友的。'];
let sips = 0;

/** the one thing within reach that E would do */
export function around() {
  if (S.mode !== 'human' || S.paused || S.mount) return null; const d = G.drive, inn = G.inner, h = hero, c = Math.sin(h.yaw), s = Math.cos(h.yaw); if (d.v) return { t: 'off', s: '下车' }; if (S.freeze) return null;
  if (G.hook) { const k = G.hook; if (k.any || Math.hypot(k.x - h.x, k.z - h.z) < k.r && Math.abs((k.y ?? h.y) - h.y) < 1.5 && !inn.sit) return { t: 'hook', s: k.s, k }; }
  { const q = G.gta?.around(h); if (q) return q; }
  { const q = G.ev?.around(h); if (q) return q; }
  if (inn.in) { const q = inn.near(h); if (q?.t === 'up') return S.lesson ? null : q; if (q && q.t !== 'seat') return q; const f = inn.face(h, c, s); if (f && (!q || f.d < 1.6)) return { t: 'folk', s: ({ tutor: '老师', auntie: '阿姨', courier: '快递小哥', guard: '值班员' }[f.k] || '同学') + '：搭话', f }; return q; }
  if (S.kind !== 'free' && !S.roam) return null; let b = null, m = 3; for (const a of G.crowd.A) { if (!['walk', 'stand', 'group', 'npc'].includes(a.st)) continue; const dx = a.x - h.x, dz = a.z - h.z, q = Math.hypot(dx, dz); if (q < m && dx * c + dz * s > q * .3) { m = q; b = a; } }
  const v = d.near(h); if (b && !(v && (b.st === 'walk' || d.nd < m - .8))) return { t: 'talk', s: G.roleName(b) + '：搭话', a: b }; if (v) return { t: 'car', s: v.v_ ? `拦下${d.name(v)}，开走` : `${d.two(v) ? '骑走' : '开走'}${d.name(v)}`, v };
  return h.y < .4 && h.gd ? { t: 'call', s: '扫码叫电动车' } : null;
}
export function use() {
  const q = around(); if (!q) return; const { snd, inner: inn, drive: d } = G, h = hero;
  switch (q.t) {
    case 'off': d.leave(); return;
    case 'hook': { const k = q.k; if (!k.keep) G.hook = null; k.f(); return; }
    case 'talk': { const a = q.a, t = G.chat(a); if (a.st === 'walk') { a.st = 'stand'; a.t = 4; } a.mode = POSE.talk; a.mw = .8; a.yaw = Math.atan2(h.x - a.x, h.z - a.z); const m = a.m0 || 0, w = a.w0 || 0; speak(G.roleName(a), t, { look: a.look, add: a.add, done: () => { if (['stand', 'group', 'npc'].includes(a.st)) { a.mode = m; a.mw = w; } } }); return; }
    case 'folk': { const l = q.f.a?.look || passer(); speak(nameOf(l) || { auntie: '食堂阿姨', courier: '快递小哥', guard: '值班员' }[q.f.k] || '同学', pick(q.f.k === 'tutor' && inn.P.kind !== 'lib' ? TALK.tutor : saysOf(l) || TALK[q.f.k] || TALK.student), { look: l }); return; }
    case 'shop': case 'crack': G.gta.use(q); return;
    case 'ev': G.ev.use(q); return;
    case 'car': if (q.v.v_) G.gta?.crime(9, q.v.v_.man); d.enter(q.v); return;
    case 'call': { const v = d.call(); if (v) { S.mount = { v, t: .5 }; G.toast('扫码成功', '共享电动车到了'); } return; }
    case 'up': inn.getUp(h); if (S.study > 8) goal(''); S.study = 0; return;
    case 'seat': inn.sitDown(q.seat, h); h.sat = S.t; view.pitch = view.first ? .10 : .22; view.yaw = h.yaw + Math.PI; S.study = 0; snd.tick(); if (q.seat.lib) { G.toast('坐下自习', touch ? '点“站起来”离开' : '按 E 站起来'); } else if (inn.cls) G.toast('坐下听课', touch ? '点“站起来”溜走' : '按 E 溜走'); else if (q.seat.eat) speak('小算', pick(['先占个座，再去打饭。', '这桌子刚擦过，难得。', '一个人吃饭，也要坐窗边。'])); return;
    case 'lift': lift(q.li); return;
    case 'food': { const f = FOOD[q.s]; if (f) { speak('小算', f[0]); G.toast(f[1], G.gta?.eat(8) || '热乎的'); } else { const [n, p] = pick(DISH); speak('食堂阿姨', pick(['手不抖，你看好。', '还要点么斯？', '再加个蛋唦？'])); G.toast(n, G.gta?.eat(9, 60) || p); } snd.ding(1); S.energy = Math.min(100, S.energy + 8); if (Math.random() < .5) h.add = BOWL, S.bowl = 40; return; }
    case 'parcel': { G.toast('取件码 7-2-1009', '快递到手'); speak('小算', pick(PARCEL)); snd.ding(3); return; }
    case 'water': sips++; G.toast('接了一杯热水', sips > 2 ? `今天第 ${sips} 杯` : '多喝热水'); snd.water?.(); return;
    case 'vend': G.toast(pick(DRINK), G.gta?.eat(4, 25) || '哐当一声，掉下来了'); snd.thump(0, .5); setTimeout(() => snd.ding(4), 350); return;
    case 'bed': { if (S.kind !== 'free') return speak('小算', '现在躺下，今天就真算了。'); const o = ['day', 'dusk', 'night'], n = o[(o.indexOf(G.world.when) + 1) % 3]; fade(() => { G.setTod(n); if (G.gta) G.gta.W.hp = 100; G.toast('睡了一觉', { day: '天亮了', dusk: '一觉睡到傍晚', night: '醒来已经是夜里' }[n]); }); return; }
  }
}
/** a short blink of black, with something happening in the dark */
export function fade(f, hold = .35) { const e = $('fade'); e.className = 'on'; S.fadeT = performance.now(); setTimeout(() => { try { f(); } finally { setTimeout(() => { e.className = ''; }, hold * 1000); } }, 260); }

// ---- the lift
let shaft = null;
function lift(li) {
  const inn = G.inner, P = inn.P; shaft = li; $('lh').textContent = `${inn.b.name || '电梯'}`; $('lf').replaceChildren(...P.lv.map((L, l) => { const b = document.createElement('button'), n = document.createElement('b'), t = document.createElement('span'); n.textContent = l + 1; t.textContent = inn.about(l); b.append(n, t); b.disabled = l === inn.l || !P.lv[l].id && !inn.has(l, li); if (l === inn.l) b.setAttribute('aria-current', 'true'); b.onclick = () => go(l); return b; }).reverse()); document.exitPointerLock?.(); S.freeze = true; $('lift').hidden = false; G.snd.ding(0);
}
export function closeLift() { if ($('lift').hidden) return false; $('lift').hidden = true; S.freeze = false; G.lock(); return true; }
function go(l) { const inn = G.inner, li = shaft; $('lift').hidden = true; G.lock(); if (l === inn.l) { S.freeze = false; return; } G.snd.liftMove?.(); fade(() => { S.freeze = false; if (!inn.goto(l, li, hero)) return G.toast('这层不停', '换一层试试'); view.yaw = hero.yaw + Math.PI; view.dd = null; G.snd.ding(2); G.toast(`${l + 1} 楼`, inn.about(l)); }, .5); }
export function liftKey(c) { if ($('lift').hidden) return false; const n = c === 'Escape' || c === 'KeyE' ? -1 : c.startsWith('Digit') ? +c.slice(5) : c.startsWith('Numpad') ? +c.slice(6) : NaN; if (n === -1) closeLift(); else if (n > 0 && n <= G.inner.P.lv.length) { const b = [...$('lf').children].find(b => +b.firstChild.textContent === n); if (b && !b.disabled) b.click(); } return true; }

// ---- things that go on while one sits, rides or simply walks about
const seen = new Set(store.get('seen', []));
export function tick(dt) {
  const inn = G.inner, h = hero; if (S.mount) { S.mount.t -= dt; if (S.mount.t < 0) { const v = S.mount.v; S.mount = null; if (!v.gone && !v.dead && S.mode === 'human' && !inn.in) G.drive.enter(v); } }
  if (S.bowl > 0 && (S.bowl -= dt) <= 0) h.add = 0;
  if (S.kind === 'free' && inn.in && inn.b && S.mode === 'human') { const b = inn.b; if (b !== S.last_) { S.last_ = b; if (b.name && !seen.has(b.id)) { seen.add(b.id); store.set('seen', [...seen]); G.toast(b.name, `第一次走进 · 已逛 ${seen.size} 栋`); G.snd.ding(seen.size % 6); } } } else if (!inn.in) S.last_ = null;
  if (S.kind !== 'free' || !inn.sit || S.mode !== 'human') return; S.study = (S.study || 0) + dt; const k = inn.cls;
  if (k) { k.t -= dt; if (k.t < 0 && !line.cur) { const L = k.w[1]; if (k.n < L.length) { speak(k.w[0], L[k.n++], { look: inn.P.lv[inn.l].folk.find(f => f.no === k.r.no && f.k === 'tutor')?.a?.look || LOOK.tutor }); k.t = 2.4; } else { G.snd.bell(); credit('听完一堂课'); inn.cls = inn.lesson(inn.sit, 1); } } }
  else if (inn.sit.lib) { const n = Math.floor(S.study / 11), m = Math.floor((S.study - dt) / 11); if (n !== m && !line.cur) { if (n % 4 === 0) credit('自习满一小时'); else speak('小算', STUDY[(n + inn.b.id) % STUDY.length]); } }
}
function credit(t) { const n = store.get('credit', 0) + 1; store.set('credit', n); G.toast(t, `攒下学分 ${n}`); G.snd.ding(5); }
