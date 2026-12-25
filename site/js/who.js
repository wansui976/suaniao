// who one meets where: the looks of cast.js, the crowd of early autumn, and what each of them has to say
import { LOOK, PONY, SKIRT, student } from './people.js';
import { LOOKS, crowd } from './cast.js';
LOOKS.prof.c[4] = [34, 37, 46]; for (const k of ['labMate', 'labMateF']) LOOKS[k].mask |= SKIRT;      // dark lapels; the coat reaches to the knee
Object.assign(LOOK, LOOKS); for (const k in LOOKS) LOOKS[k].role = k;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], K = (...a) => a.map(hex);
// the other team, and a girl on the running track
LOOK.ballerW = { ...LOOKS.baller, s: 1.02, c: K('#eeeeea', '#eeeeea', '#1c1512', '#d8a47e', '#5b2a86') };
LOOK.runnerF = { ...LOOKS.runner, mask: PONY, s: .95, c: K('#d9566e', '#1d1f24', '#2c1c14', '#ecc6a4', '#f4f1ea') };

const SOME = ['jk', 'breton', 'jeansF', 'jeans', 'hoodie', 'jeansF', 'jeans', 'teacherF', 'counselor', 'prof'], at = (L, r) => L[r() * L.length | 0];
/** a passer-by in September. No down jackets yet */
export const passer = (r = Math.random) => { const k = r(); return k < .14 ? student(r) : k < .26 ? LOOK[at(SOME, r)] : crowd(r, 'autumn'); };

/** somebody indoors. k: what he is there for, s: a number of his own, kind: of building, t: of room, shop: name of the shop */
export function indoors(k, r, kind, t, shop) {
  for (let i = 0; i < 3; i++) r(); const one = (...L) => LOOK[at(L, r)];
  if (k === 'auntie') return kind === 'dorm' ? LOOK.dormAuntie : kind === 'canteen' || t === 'kitchen' ? one('auntie', 'chef', 'auntie') : kind === 'market' || shop && shop !== '热干面馆' ? LOOK.shopGirl : LOOK.auntie;
  if (k === 'tutor') return t === 'class' ? one('tutor', 'prof', 'teacherF', 'tutor') : kind === 'lib' ? LOOK.librarian : one('tutor', 'teacherF', 'counselor', 'prof', 'teacherF', 'oldTeacher');
  if (k === 'sport' && kind === 'gym') return one('baller', 'ballerW', 'runner', 'baller', 'ballerW', 'runnerF');
  if (LOOK[k]) return LOOK[k];
  return t === 'lab' && r() < .65 ? one('labMate', 'labMateF') : passer(r);
}

const NAME = { prof: '老教授', teacherF: '老师', counselor: '辅导员', librarian: '图书管理员', dormAuntie: '宿管阿姨', cleaner: '保洁阿姨', chef: '食堂师傅', shopGirl: '店员', oldTeacher: '退休老师', labMate: '研究生', labMateF: '研究生', runner: '跑步的同学', baller: '打球的同学' };
export const nameOf = l => l && (l === LOOK.tutor ? '老师' : NAME[l.role]) || '';
const SAYS = {
  prof: ['问题都在心里提，那就等于没提。', '参考文献要看原文，莫让软件替你看。', '我讲了四十年课，头一回看见鸟来旁听。'],
  teacherF: ['作业交了没有？我说的是上周那次。', '要划重点？整本书都是重点。', '点名册在我包里，人在你心里。'],
  counselor: ['群里的通知，收到请回复。', '假条先批，人再走，莫搞反了。', '晚归名单上，又有你们寝室。'],
  librarian: ['馆内请轻声。', '占座的书，我们统一收到前台。', '借书三十天，续借点一下就行。'],
  dormAuntie: ['钥匙又忘带了？来，登记一下。', '电热锅莫让我翻出来。', '晒的被子收了没有？要下雨了。'],
  cleaner: ['地刚拖的，走边上。', '空瓶子莫丢，给我。', '叶子扫一遍落一遍，蒜了。'],
  chef: ['蒜苗炒肉，蒜苗管够。', '今天的排骨，是真排骨。', '要辣不要？不要也有一点。'],
  shopGirl: ['扫码还是刷校园卡？', '关东煮第二份半价。', '塑料袋两毛，要不要？'],
  oldTeacher: ['这里以前是一片荷塘，我看着它变成学校的。', '退休了还是六点醒，来湖边走两圈。', '年轻真好，摔一跤爬起来就跑。'],
  labMate: ['反应要跑十二个小时，我出来透口气。', '数据不好看。蒜了，重做。', '导师问进度，我说快了。快了三个月。'],
  runner: ['校园跑还差八公里，刷不完了。', '跑完这圈，去过早。', '跟上，莫停，停了就不想跑了。'],
  baller: ['三缺一，来不来？', '输了的请喝汽水。', '刚才那个球，压线了没有？'],
  tutor: ['论文发我邮箱，今晚发，算了，明早发。', '有问题下课问，下课我就走了。'],
}; SAYS.labMateF = SAYS.labMate;
export const saysOf = l => l && (l === LOOK.tutor ? SAYS.tutor : SAYS[l.role]) || null;
