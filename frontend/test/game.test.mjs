// Headless test for public/game.js: runs the real game loop against a stub DOM with two bots.
import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const code = fs.readFileSync(new URL('../public/game.js', import.meta.url), 'utf8');
function boot() {
  const els = {}, ctxStub = new Proxy({}, { get: (t, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  const el = (id) => els[id] ||= { id, hidden: false, textContent: '', style: {}, addEventListener() {}, setAttribute() {}, click() {}, getContext: () => ctxStub, setPointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }), click() {} };
  let raf; const w = {};
  Object.assign(w, { window: w, __RC_TEST__: true, document: { getElementById: el, addEventListener() {}, hidden: false, activeElement: null, documentElement: {} },
    matchMedia: () => ({ matches: false }), getComputedStyle: () => ({ getPropertyValue: () => '' }), localStorage: { getItem: () => null, setItem() {} },
    requestAnimationFrame: (f) => { raf = f; }, IntersectionObserver: class { observe() {} }, ResizeObserver: class { observe() {} }, addEventListener() {}, devicePixelRatio: 1, Math, performance: { now: () => 0 } });
  vm.createContext(w); vm.runInContext(code, w);
  return { g: w.__rcgame, tick: (t) => raf(t) };
}
// 1) a bot that always aims at the nearest bug should survive and score
{ const { g, tick } = boot(); g.start(); let t = 0;
  for (let i = 0; i < 6000 && g.S.mode === 'play'; i++) {
    const e = g.S.en.filter((x) => !x.pw).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0] || g.S.en[0];
    if (e) g.S.target = Math.atan2(e.y, e.x);
    t += 16; tick(t);
  }
  assert(g.S.score > 200, 'skilled bot scores: ' + g.S.score); assert(g.S.combo > 1 || g.S.score > 400, 'combos build'); console.log('skilled bot: score', g.S.score, 'hp', g.S.hp, 'mode', g.S.mode); }
// 2) a bot that never moves must lose, and game-over must trigger
{ const { g, tick } = boot(); g.start(); let t = 0;
  for (let i = 0; i < 20000 && g.S.mode === 'play'; i++) { g.S.target = 0; t += 16; tick(t); }
  assert.equal(g.S.mode, 'over', 'idle bot loses'); assert.equal(g.S.hp <= 0, true); console.log('idle bot: game over at score', g.S.score); }
console.log('game OK');
