(() => {
'use strict';
const cv = document.getElementById('gc');
if (!cv) return;
const $ = (id) => document.getElementById(id), ctx = cv.getContext('2d');
const ov = $('g-ov'), ovT = $('g-title'), ovS = $('g-sub'), startB = $('g-start'), pauseB = $('g-pause'), muteB = $('g-mute'), live = $('g-live');
const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2, R = 400, SR = 82, CR = 36, MAXHP = 5;
const angd = (a, b) => ((a - b + Math.PI) % TAU + TAU) % TAU - Math.PI;
let W = 600, H = 450, sc = 1, vis = true, last = 0, frames = 0, au = null, muted = false;
let col = { l: '70%', bg: '#05060a', fg: '#e9edf7', mut: '#9099b0' };
const C = (h, a = 1) => `hsla(${h},85%,${col.l},${a})`;
const stars = Array.from({ length: 70 }, () => ({ x: (Math.random() - .5) * R * 2.6, y: (Math.random() - .5) * R * 2.6, s: Math.random() * 1.4 + .3, p: Math.random() * TAU }));
const store = { get() { try { return +localStorage.getItem('rc_best') || 0; } catch { return 0; } }, set(v) { try { localStorage.setItem('rc_best', v); } catch {} } };
const S = { mode: 'menu', t: 0, score: 0, best: store.get(), hp: MAXHP, combo: 1, streak: 0, ang: 0, target: 0, wide: 0, slow: 0, spawn: 1, shake: 0, pulse: 0, heal: 600, en: [], pt: [], pop: [] };
const keys = { l: false, r: false };

/* ---------- audio (tiny WebAudio synth, created on first user gesture) ---------- */
function beep(f, d = .08, type = 'sine', v = .05, slide = 0) {
  if (muted) return;
  try {
    au = au || new (window.AudioContext || window.webkitAudioContext)();
    const o = au.createOscillator(), g = au.createGain(), t = au.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(au.destination); o.start(t); o.stop(t + d);
  } catch {}
}

/* ---------- layout + theme ---------- */
function fit() {
  const r = cv.getBoundingClientRect(); if (!r.width) return;
  const d = Math.min(window.devicePixelRatio || 1, 2);
  W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d);
  ctx.setTransform(d, 0, 0, d, 0, 0); sc = Math.min(W, H) / (R * 2.05);
}
function readCols() {
  const s = getComputedStyle(document.documentElement), g = (n, f) => s.getPropertyValue(n).trim() || f;
  col = { l: g('--l', '70%'), bg: g('--bg', '#05060a'), fg: g('--fg', '#e9edf7'), mut: g('--mut', '#9099b0') };
}

/* ---------- game logic ---------- */
function spawn() {
  const r = Math.random(), a = Math.random() * TAU, d = R * 1.25;
  let type = 'n', spd = 70 + Math.min(S.t, 120) * 1.4, rad = 11, hue = 255, pw = false;
  if (r < .12) { type = 'f'; spd *= 1.7; rad = 8; hue = 165; }
  else if (r < .2) { type = 't'; spd *= .6; rad = 17; hue = 350; }
  else if (r < .25) { type = 'w'; spd = 85; rad = 10; hue = 48; pw = true; }
  else if (r < .30) { type = 's'; spd = 85; rad = 10; hue = 200; pw = true; }
  S.en.push({ type, x: Math.cos(a) * d, y: Math.sin(a) * d, spd, r: rad, hue, pw, hp: type === 't' ? 2 : 1, vk: 0, sp: Math.random() * TAU });
}
function burst(x, y, hue, n, p) {
  n = rm ? n >> 1 : n;
  for (let i = 0; i < n && S.pt.length < 320; i++) { const a = Math.random() * TAU, v = (60 + Math.random() * 180) * p; S.pt.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: .45 + Math.random() * .4, m: .85, h: hue }); }
}
const pop = (x, y, s, hue) => S.pop.push({ x, y, s, hue, t: 0 });
function hit(e, a) {
  const px = Math.cos(a) * SR, py = Math.sin(a) * SR;
  if (e.pw) { e.dead = true; if (e.type === 'w') S.wide = 9; else S.slow = 7; S.score += 5; burst(px, py, e.hue, 14, 1); pop(px, py, e.type === 'w' ? 'WIDE SHIELD' : 'SLOW-MO', e.hue); beep(e.type === 'w' ? 660 : 520, .15, 'triangle', .06, 400); return; }
  S.streak++; S.combo = Math.min(8, 1 + (S.streak / 4 | 0));
  if (--e.hp > 0) { e.vk = .32; burst(px, py, e.hue, 8, .8); beep(240, .08, 'square', .04); return; }
  e.dead = true; const pts = { n: 10, f: 15, t: 30 }[e.type] * S.combo; S.score += pts;
  burst(px, py, e.hue, 16, 1); pop(px, py, '+' + pts, e.hue); beep(440 + S.combo * 40, .09, 'sine', .06, 200);
  if (S.score >= S.heal) { S.heal += 600; if (S.hp < MAXHP) { S.hp++; pop(0, -64, '+1 CORE', 165); beep(880, .2, 'triangle', .06); } }
}
function damage(e) {
  S.hp--; S.streak = 0; S.combo = 1; S.shake = rm ? 0 : .6; S.pulse = 1; burst(e.x, e.y, 350, 18, 1.2); beep(110, .3, 'sawtooth', .08, -60);
  if (S.hp <= 0) over();
}
function step(dt) {
  S.t += dt;
  if (keys.l) S.target -= dt * 4.6; if (keys.r) S.target += dt * 4.6;
  S.ang += angd(S.target, S.ang) * Math.min(1, dt * 20);
  S.wide = Math.max(0, S.wide - dt); S.slow = Math.max(0, S.slow - dt); S.shake = Math.max(0, S.shake - dt * 2.4); S.pulse = Math.max(0, S.pulse - dt * 3);
  S.spawn -= dt; if (S.spawn <= 0) { spawn(); S.spawn = Math.max(.3, 1.15 - S.t * .011) * (.7 + Math.random() * .6); }
  const arc = S.wide > 0 ? 1.7 : 1.05, sp = S.slow > 0 ? .45 : 1;
  for (const e of S.en) {
    const dist = Math.hypot(e.x, e.y) || 1, nx = e.x / dist, ny = e.y / dist;
    if (e.vk > 0) { e.vk -= dt; e.x += nx * e.spd * 2.4 * sp * dt; e.y += ny * e.spd * 2.4 * sp * dt; continue; }
    e.x -= nx * e.spd * sp * dt; e.y -= ny * e.spd * sp * dt; e.sp += dt * 3;
    const d2 = Math.hypot(e.x, e.y);
    if (d2 < SR + e.r + 4 && d2 > SR - e.r - 10) { const a = Math.atan2(e.y, e.x); if (Math.abs(angd(a, S.ang)) < arc / 2 + e.r / SR * .8) { hit(e, a); if (e.dead || e.vk > 0) continue; } }
    if (d2 < CR + e.r) { e.dead = true; if (!e.pw) damage(e); }
    if (S.mode !== 'play') return;
  }
  S.en = S.en.filter((e) => !e.dead);
  for (const p of S.pt) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .965; p.vy *= .965; p.l -= dt; }
  S.pt = S.pt.filter((p) => p.l > 0);
  for (const q of S.pop) { q.t += dt; q.y -= 38 * dt; } S.pop = S.pop.filter((q) => q.t < .9);
}

/* ---------- state transitions ---------- */
function showOv(title, sub, btn) { ovT.textContent = title; ovS.textContent = sub; startB.textContent = btn; ov.hidden = false; }
function start() {
  Object.assign(S, { mode: 'play', t: 0, score: 0, hp: MAXHP, combo: 1, streak: 0, wide: 0, slow: 0, spawn: .8, shake: 0, pulse: 0, heal: 600, en: [], pt: [], pop: [] });
  ov.hidden = true; pauseB.textContent = 'Pause'; beep(520, .12, 'triangle', .05, 300);
}
function pause() { if (S.mode !== 'play') return; S.mode = 'pause'; pauseB.textContent = 'Resume'; showOv('Paused', 'Take a breath. Your shield is waiting.', 'Resume'); }
function resume() { if (S.mode !== 'pause') return; S.mode = 'play'; pauseB.textContent = 'Pause'; ov.hidden = true; }
function over() {
  S.mode = 'over'; const nb = S.score > S.best; if (nb) { S.best = S.score; store.set(S.best); }
  const msg = `Score ${S.score} · Best ${S.best}${nb ? ' · New best!' : ''}`;
  showOv('Core breached', msg, 'Play again'); pauseB.textContent = 'Pause'; live.textContent = 'Game over. ' + msg;
}

/* ---------- rendering ---------- */
function draw() {
  ctx.clearRect(0, 0, W, H);
  const sx = S.shake ? (Math.random() - .5) * S.shake * 16 : 0, sy = S.shake ? (Math.random() - .5) * S.shake * 16 : 0;
  ctx.save(); ctx.translate(W / 2 + sx, H / 2 + sy); ctx.scale(sc, sc);
  for (const s of stars) { ctx.globalAlpha = (.25 + .35 * Math.sin(S.t * 1.4 + s.p)) * (rm ? .6 : 1); ctx.fillStyle = col.fg; ctx.fillRect(s.x, s.y, s.s, s.s); }
  ctx.globalAlpha = .18; ctx.strokeStyle = col.mut; ctx.lineWidth = 1.2; ctx.setLineDash([4, 10]);
  for (const r of [SR, 210, 340]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); }
  ctx.setLineDash([]); ctx.globalAlpha = 1;
  // core
  const low = S.hp <= 2, ch = low ? 350 : 165, cr = CR * (1 + S.pulse * .14);
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, cr * 2.4); g.addColorStop(0, C(ch, .9)); g.addColorStop(.45, C(ch, .25)); g.addColorStop(1, C(ch, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, cr * 2.4, 0, TAU); ctx.fill();
  ctx.fillStyle = C(ch); ctx.beginPath(); ctx.arc(0, 0, cr * (low ? .8 + .06 * Math.sin(S.t * 10) : .8), 0, TAU); ctx.fill();
  ctx.fillStyle = col.bg; ctx.font = '700 15px "Space Grotesk",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('RAJORA', 0, 0);
  // shield
  const arc = S.wide > 0 ? 1.7 : 1.05, sh = S.wide > 0 ? 48 : 165;
  ctx.lineCap = 'round'; ctx.lineWidth = S.wide > 0 ? 15 : 10; ctx.strokeStyle = C(sh); ctx.shadowColor = C(sh); ctx.shadowBlur = rm ? 0 : 18;
  ctx.beginPath(); ctx.arc(0, 0, SR, S.ang - arc / 2, S.ang + arc / 2); ctx.stroke(); ctx.shadowBlur = 0;
  // enemies
  for (const e of S.en) {
    ctx.fillStyle = C(e.hue, .22); ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.9, 0, TAU); ctx.fill();
    if (e.pw) { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.sp); ctx.fillStyle = C(e.hue); ctx.fillRect(-e.r * .8, -e.r * .8, e.r * 1.6, e.r * 1.6); ctx.restore(); }
    else { ctx.fillStyle = C(e.hue); ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, TAU); ctx.fill(); if (e.type === 't' && e.hp > 1) { ctx.strokeStyle = C(e.hue); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 5, 0, TAU); ctx.stroke(); } }
  }
  for (const p of S.pt) { ctx.globalAlpha = Math.max(0, p.l / p.m); ctx.fillStyle = C(p.h); ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }
  ctx.globalAlpha = 1; ctx.font = '700 17px "JetBrains Mono",monospace';
  for (const q of S.pop) { ctx.globalAlpha = 1 - q.t / .9; ctx.fillStyle = C(q.hue); ctx.fillText(q.s, q.x, q.y); }
  ctx.globalAlpha = 1; ctx.restore();
  // HUD
  ctx.font = '600 15px "JetBrains Mono",monospace'; ctx.textBaseline = 'top'; ctx.fillStyle = col.fg;
  ctx.textAlign = 'left'; ctx.fillText(String(S.score).padStart(5, '0'), 14, 12);
  ctx.textAlign = 'right'; ctx.fillStyle = col.mut; ctx.fillText('BEST ' + String(S.best).padStart(5, '0'), W - 14, 12);
  for (let i = 0; i < MAXHP; i++) { ctx.fillStyle = i < S.hp ? C(S.hp <= 2 ? 350 : 165) : col.mut; ctx.globalAlpha = i < S.hp ? 1 : .3; ctx.beginPath(); ctx.arc(W / 2 + (i - 2) * 18, 20, 5, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1; ctx.textAlign = 'center'; if (S.combo > 1) { ctx.fillStyle = C(48); ctx.fillText('COMBO x' + S.combo, W / 2, 34); }
  ctx.textAlign = 'left'; ctx.fillStyle = col.mut;
  if (S.wide > 0) ctx.fillText('WIDE ' + S.wide.toFixed(0) + 's', 14, H - 28);
  if (S.slow > 0) ctx.fillText('SLOW ' + S.slow.toFixed(0) + 's', 14, H - 48);
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (++frames % 30 === 0) readCols();
  if (!vis) return;
  if (S.mode === 'play') step(dt); else if (S.mode === 'menu') { S.t += dt; S.target += dt * .7; S.ang += angd(S.target, S.ang) * Math.min(1, dt * 6); }
  draw();
}

/* ---------- input ---------- */
const aim = (e) => { const r = cv.getBoundingClientRect(); S.target = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
cv.addEventListener('pointermove', aim);
cv.addEventListener('pointerdown', (e) => { aim(e); try { cv.setPointerCapture(e.pointerId); } catch {} });
const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
window.addEventListener('keydown', (e) => {
  if (!vis || typing()) return;
  const k = e.code;
  if (k === 'ArrowLeft' || k === 'KeyA') keys.l = true; else if (k === 'ArrowRight' || k === 'KeyD') keys.r = true;
  else if ((k === 'Space' || k === 'KeyP') && S.mode !== 'menu' && S.mode !== 'over') { if (S.mode === 'play') pause(); else resume(); }
  else if (k === 'Enter' && (S.mode === 'menu' || S.mode === 'over')) start();
  else if (k === 'KeyM') muteB.click(); else return;
  if (S.mode === 'play' || S.mode === 'pause') e.preventDefault();
});
window.addEventListener('keyup', (e) => { if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.l = false; else if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.r = false; });
startB.addEventListener('click', () => (S.mode === 'pause' ? resume() : start()));
pauseB.addEventListener('click', () => { if (S.mode === 'play') pause(); else if (S.mode === 'pause') resume(); });
muteB.addEventListener('click', () => { muted = !muted; muteB.textContent = muted ? 'Sound off' : 'Sound on'; muteB.setAttribute('aria-pressed', String(muted)); });
new IntersectionObserver((es) => { vis = es[0].isIntersecting; if (!vis && S.mode === 'play') pause(); }, { threshold: .15 }).observe(cv);
document.addEventListener('visibilitychange', () => { if (document.hidden && S.mode === 'play') pause(); });
if (window.ResizeObserver) new ResizeObserver(fit).observe(cv); else window.addEventListener('resize', fit);
fit(); readCols(); requestAnimationFrame(frame);
if (window.__RC_TEST__) window.__rcgame = { S, step, start, spawn, over, frameCount: () => frames };
})();
