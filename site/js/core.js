// shared state, settings and small helpers
import * as T from '../three.module.min.js';
export const $ = i => document.getElementById(i), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rnd = (a, b) => a + Math.random() * (b - a), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, pick = L => L[Math.random() * L.length | 0], fmt = n => Math.round(n).toLocaleString('zh-CN');
export const touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, LIB = 74;
export const store = { get(k, d) { try { const v = localStorage.getItem('suanniao-' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('suanniao-' + k, JSON.stringify(v)); } catch { } } };
export const G = {
  S: { mode: 'load', kind: 'free', t: 0, score: 0, energy: 100, gas: 60, hearts: 3, safe: 0, combo: 0, comboT: 0, best: 0, n: 0, downs: 0, time: 0, paused: false, slow: 0, slowT: 0, cd: {}, H: 42, grown: 0, morphT: 0, freeze: false, net: 0, kills: 0 },
  view: { yaw: 0, pitch: .12, d: 5, tx: 0, ty: 1.5, tz: 0, zoom: 1, first: true, fovK: 1 }, key: {}, stick: { x: 0, y: 0 },
  set: { q: 'auto', sens: 1, vol: .8, tod: 'day', ...store.get('set', {}) }, bombs: [], shells: [], targets: [], cine: null,
};
export const save = () => store.set('set', G.set);
export const moving = () => G.key.KeyW || G.key.KeyS || G.key.KeyA || G.key.KeyD || Math.hypot(G.stick.x, G.stick.y) > .2;
/** direction the player asks for, relative to the camera */
export function dirIn() { const { key, stick, view, S } = G; if (S.freeze) return null; let x = (key.KeyD ? 1 : 0) - (key.KeyA ? 1 : 0) + stick.x, z = (key.KeyS ? 1 : 0) - (key.KeyW ? 1 : 0) + stick.y; const l = Math.hypot(x, z); if (l < .12) return null; const c = Math.cos(view.yaw), s = Math.sin(view.yaw), k = Math.min(1, l); x /= l; z /= l; return { x: x * c + z * s, z: -x * s + z * c, k }; }
