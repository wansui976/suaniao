// people of the campus: 20 new looks and 8 new cloth patterns for people.js, plus a crowd that dresses for the season.
// Everything here uses people.js's own body, outfit bits and palette, so the new people are the same detailed mesh, posed by
// the same shader; what is new is who they are and what their clothes look like up close (denim twill and seams, ribbed knit,
// quilted down, tartan pleats, breton stripes, a lab coat's lapels and pocket, a numbered jersey, a hoodie's pocket and cords).
import { HAIR, LONG, BAG, CAP, SKIRT, APRON, SUIT, GLASSES, PONY, BUN, PERM, HELMET } from './people.js';
import { PAT } from './clothes.js';
export { PAT };
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], K = (...a) => a.map(hex), pick = (L, r = Math.random) => L[r() * L.length | 0];
const N = 2;   // no cut: full sleeves and legs, as people.js

// ---------------------------------------------------------------- who they are
const GREY = K('#8f8a83', '#a7a29a', '#6e6a65'), DYED = K('#2c1c14', '#3b2619', '#4a3020', '#15110f'), SKIN = K('#ecc6a4', '#e3b48f', '#d8a47e', '#c98f6c', '#f0d0b2', '#e6bc98');
/** c: top, trousers or skirt, hair, skin, gear (bag, cap, tie, trim, stripes). s: height scale. sleeve, leg: where the sleeve or trouser ends along the limb (2 = full) */
export const LOOKS = {
  prof: { name: '老教授', mask: HAIR | SUIT | GLASSES, s: .99, sleeve: N, leg: N, c: K('#3b404b', '#30343c', '#9a958d', '#d9a982', '#7a2a2a') },
  teacherF: { name: '女老师', mask: BUN | SKIRT | GLASSES, s: .95, sleeve: .5, leg: .45, c: K('#efe6d6', '#2e3a55', '#1c1512', '#ecc6a4', '#2e3a55') },
  counselor: { name: '辅导员', mask: HAIR | BAG, s: 1.01, sleeve: .36, leg: N, c: K('#2f5f8a', '#b8a98c', '#15110f', '#e3b48f', '#23262b') },
  librarian: { name: '图书管理员', mask: BUN | GLASSES, s: .95, sleeve: N, leg: N, pat: PAT.knit, c: K('#c9b28e', '#3a3f48', '#2c1c14', '#e6bc98', '#c9b28e') },
  dormAuntie: { name: '宿管阿姨', mask: PERM, s: .93, sleeve: N, leg: N, pat: PAT.knit, c: K('#7a2f35', '#2b2d33', '#2a1d17', '#d8a47e', '#7a2f35') },
  cleaner: { name: '保洁阿姨', mask: BUN | CAP, s: .93, sleeve: .5, leg: N, pat: 5, c: K('#2f6db5', '#2f3d55', '#2a1d17', '#d8a47e', '#e8e4da') },
  chef: { name: '食堂师傅', mask: HAIR | APRON | CAP, s: 1.0, sleeve: .5, leg: N, c: K('#f4f4f0', '#2e3138', '#15110f', '#c98f6c', '#f4f4f0') },
  shopGirl: { name: '便利店店员', mask: PONY | APRON | CAP, s: .95, sleeve: .36, leg: N, c: K('#2f7d46', '#1d1f24', '#1c1512', '#ecc6a4', '#2f7d46') },
  oldTeacher: { name: '退休老教师', mask: HAIR | GLASSES, s: .95, sleeve: N, leg: N, pat: PAT.knit, c: K('#6e6152', '#4a4a48', '#c9c5bd', '#d4a07c', '#6e6152') },
  labMate: { name: '实验室研究生', mask: HAIR | GLASSES, s: 1.0, sleeve: N, leg: N, pat: PAT.labcoat, c: K('#f3f3ef', '#2b3140', '#15110f', '#e3b48f', '#2a5aa8') },
  labMateF: { name: '实验室研究生（女）', mask: PONY | GLASSES, s: .95, sleeve: N, leg: N, pat: PAT.labcoat, c: K('#f3f3ef', '#3a3f48', '#2c1c14', '#ecc6a4', '#c8302a') },
  runner: { name: '晨跑学生', mask: HAIR, s: 1.0, sleeve: .32, leg: .30, pat: PAT.jersey, c: K('#ecedeb', '#1d1f24', '#15110f', '#d8a47e', '#c8202a') },
  baller: { name: '打篮球的', mask: HAIR, s: 1.04, sleeve: .02, leg: .58, pat: PAT.jersey, c: K('#5b2a86', '#5b2a86', '#15110f', '#c98f6c', '#f2c230') },
  jk: { name: 'JK 制服女生', mask: PONY | SKIRT | BAG, s: .94, sleeve: .36, leg: .44, pat: PAT.tartan, c: K('#f4f4f0', '#2a3a5c', '#15110f', '#f0d0b2', '#8a2a2a') },
  puffer: { name: '羽绒服男生', mask: HAIR | BAG, s: 1.01, sleeve: N, leg: N, pat: PAT.down, c: K('#1f2b3a', '#23262b', '#15110f', '#e3b48f', '#23262b') },
  pufferF: { name: '羽绒服女生', mask: LONG | BAG, s: .95, sleeve: N, leg: N, pat: PAT.down, c: K('#e6cbbf', '#1d1f24', '#3b2619', '#ecc6a4', '#c8542e') },
  hoodie: { name: '卫衣男生', mask: HAIR | BAG, s: 1.01, sleeve: N, leg: N, pat: PAT.hoodie, c: K('#80868e', '#2b3140', '#15110f', '#d8a47e', '#eeeeea') },
  jeansF: { name: '牛仔裤女生', mask: PONY | BAG, s: .95, sleeve: .36, leg: N, pat: PAT.denim, c: K('#f2f0ea', '#46658e', '#1c1512', '#ecc6a4', '#a58a5a') },
  jeans: { name: '牛仔裤男生', mask: HAIR, s: 1.01, sleeve: .36, leg: N, pat: PAT.denim, c: K('#2c3442', '#3a5478', '#15110f', '#c98f6c', '#23262b') },
  breton: { name: '条纹衫女生', mask: LONG | BAG | GLASSES, s: .95, sleeve: N, leg: N, pat: PAT.stripe, c: K('#f4f1ea', '#b8a98c', '#3b2619', '#f0d0b2', '#1f2b4a') },
  rideHelmet: { name: '骑电动车的学生', mask: HAIR | HELMET | BAG, s: 1.0, sleeve: N, leg: N, pat: PAT.hoodie, c: K('#3c4a3a', '#23262b', '#15110f', '#d8a47e', '#e8e8e4') },
};

/**
 * Somebody you would meet on the campus in that season ('autumn' is September, the game's month; 'winter' is now).
 * Same shape as people.js student(): returns a look for crowd.agent({ look }).
 */
export function crowd(r = Math.random, season = 'autumn') {
  const f = r() < .5, hair = f ? pick([LONG, LONG, PONY, PONY, BUN], r) : HAIR, k = r(), s = (f ? .945 : 1.01) + r() * .07 - .035, sk = pick(SKIN, r), hr = f && r() < .3 ? pick(DYED.slice(1), r) : pick(DYED, r), bag = r() < .55 ? BAG : 0, gl = r() < .34 ? GLASSES : 0;
  const T = season === 'winter' ? [[.30, PAT.down], [.50, PAT.hoodie], [.66, PAT.knit], [.74, PAT.stripe], [.80, PAT.denim], [1, 0]] : [[.30, PAT.denim], [.40, PAT.stripe], [.48, PAT.hoodie], [.54, PAT.jersey], [.58, PAT.tartan], [1, 0]], pat = T.find(q => k < q[0])[1];
  const warm = season === 'winter', tops = warm ? K('#1f2b3a', '#e6cbbf', '#3c4a3a', '#2c3442', '#e8e2d4', '#7a2f35', '#80868e', '#c9b28e', '#1d1f24') : K('#f2f0ea', '#f2f0ea', '#2c3442', '#c9d6e4', '#e7c9c4', '#7d8f6b', '#d9a441', '#96b7d6', '#1f2126', '#b9473f', '#ece2c6'), pants = K('#2b3140', '#1d1f24', '#7c8593', '#b8a98c', '#3b4a3f', '#46658e', '#3a5478');
  const c = [pick(tops, r), pick(pants, r), hr, sk, pick(K('#c8542e', '#23262b', '#3e5b7a', '#6f7a52', '#a58a5a', '#1f2b4a', '#8a2a2a'), r)];
  const short = !warm && r() < .75, skirt = f && !warm && pat !== PAT.denim && r() < (pat === PAT.tartan ? 1 : .25);
  if (pat === PAT.tartan && !skirt) return crowd(r, season);
  return { mask: hair | bag | gl | (skirt ? SKIRT : 0), s, sleeve: pat === PAT.down || pat === PAT.knit || pat === PAT.hoodie ? N : short ? (pat === PAT.jersey ? .30 : .36) : N, leg: skirt ? .44 : pat === PAT.jersey ? .32 : !warm && !f && r() < .15 ? .46 : N, pat, c };
}
