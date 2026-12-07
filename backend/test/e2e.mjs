import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import WebSocket from 'ws';

const PORT = 4300 + Math.floor(Math.random() * 400), B = `http://localhost:${PORT}`, ORIGIN = 'http://localhost:3000';
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, ORIGIN, JWT_SECRET: 'test', TRUST_PROXY: '0', ADMIN_EMAIL: 'boss@example.com', ADMIN_PASSWORD: 'adminpass123', REQUIRE_VERIFY: '1', MAIL_OUTBOX: '1', APP_URL: ORIGIN, LIVEKIT_URL: 'wss://lk.test', LIVEKIT_API_KEY: 'devkey', LIVEKIT_API_SECRET: 'devsecret-devsecret-devsecret-0123', MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rc_test_' + PORT }, stdio: 'inherit' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const client = () => { let c = ''; return async (p, o = {}) => {
  const r = await fetch(B + p, { method: o.m || 'GET', headers: { 'content-type': 'application/json', ...(o.nox ? {} : { 'x-rc': '1' }), ...(c && { cookie: c }) }, body: o.b && JSON.stringify(o.b) });
  const sc = r.headers.getSetCookie?.() || []; if (sc.length) c = sc.map((x) => x.split(';')[0]).join('; ');
  let d = {}; try { d = await r.json(); } catch {} return { s: r.status, d }; }; };
const open = async (api) => { const { d } = await api('/api/ws-ticket'); return new Promise((res) => { const w = new WebSocket(`ws://localhost:${PORT}/ws`, { origin: ORIGIN }); w.q = []; w.on('message', (x) => w.q.push(JSON.parse(x))); w.on('close', (code) => { w.code = code; }); w.on('open', () => { w.send(JSON.stringify({ t: 'auth', ticket: d.ticket })); setTimeout(() => res(w), 300); }); }); };
try {
  for (let i = 0; i < 160; i++) { try { if ((await fetch(B + '/healthz')).ok) break; } catch {} await wait(250); }
  const A = client(), Bo = client(), Ad = client(), anon = client();
  assert.equal((await anon('/api/contact', { m: 'POST', nox: true, b: {} })).s, 403, 'CSRF header required');
  assert.equal((await anon('/api/me')).s, 401);
  assert.equal((await A('/api/auth/register', { m: 'POST', b: { email: 'a@example.com', username: 'alice', password: 'password123' } })).s, 200);
  assert.equal((await Bo('/api/auth/register', { m: 'POST', b: { email: 'b@example.com', username: 'bob', password: 'password123' } })).s, 200);
  const tok = async (to, re) => { const m = (await anon('/api/_dev/outbox?to=' + encodeURIComponent(to))).d.mails; return m.at(-1).text.match(re)[1]; };
  assert.equal((await A('/api/posts', { m: 'POST', b: { body: 'blocked' } })).s, 403, 'unverified user cannot post');
  assert.equal((await A('/api/me')).d.verified, false);
  assert.equal((await anon('/api/auth/verify', { m: 'POST', b: { token: 'nope' } })).s, 400);
  assert.equal((await anon('/api/auth/verify', { m: 'POST', b: { token: await tok('a@example.com', /verify=([\w-]+)/) } })).s, 200);
  assert.equal((await anon('/api/auth/verify', { m: 'POST', b: { token: await tok('b@example.com', /verify=([\w-]+)/) } })).s, 200);
  assert.equal((await A('/api/me')).d.verified, true);
  assert.equal((await anon('/api/auth/register', { m: 'POST', b: { email: 'x@example.com', username: 'ALICE', password: 'password123' } })).s, 409);
  assert.equal((await anon('/api/auth/login', { m: 'POST', b: { id: 'alice', password: 'nope-nope-1' } })).s, 401);
  assert.equal((await Ad('/api/auth/login', { m: 'POST', b: { id: 'boss@example.com', password: 'adminpass123' } })).d.user.role, 'admin');
  assert.equal((await A('/api/admin/stats')).s, 403, 'non-admin blocked');
  // posts
  assert.equal((await A('/api/posts', { m: 'POST', b: { body: 'hello world' } })).s, 200);
  assert.equal((await A('/api/posts', { m: 'POST', b: { body: '', media: [{ url: 'https://evil.com/x.jpg', type: 'image' }] } })).s, 400);
  const feed = (await Bo('/api/posts')).d.posts; assert.equal(feed.length, 1); const pid = feed[0].id;
  assert.equal((await Bo(`/api/posts/${pid}/like`, { m: 'POST' })).d.likes, 1);
  assert.equal((await Bo(`/api/posts/${pid}/like`, { m: 'POST' })).d.likes, 0);
  assert.equal((await Bo(`/api/posts/${pid}/comments`, { m: 'POST', b: { body: 'nice' } })).s, 200);
  assert.equal((await A(`/api/posts/${pid}/comments`)).d.comments.length, 1);
  assert.equal((await Bo(`/api/posts/${pid}`, { m: 'DELETE' })).s, 403);
  assert.equal((await A('/api/upload/sign', { m: 'POST', b: { type: 'image' } })).s, 503);
  assert.equal((await A('/api/ai/assist', { m: 'POST', b: { action: 'improve', text: 'hi' } })).s, 503);
  // realtime
  const wa = await open(A), wb = await open(Bo), wadm = await open(Ad);
  const bobId = (await A('/api/users')).d.users.find((u) => u.username === 'bob').id, aliceId = (await Bo('/api/users')).d.users.find((u) => u.username === 'alice').id;
  wa.send(JSON.stringify({ t: 'msg', to: bobId, body: 'hi bob' }));
  wa.send(JSON.stringify({ t: 'sig', to: bobId, k: 'offer', data: { sdp: {}, video: true } }));
  await wait(500);
  assert(wb.q.some((m) => m.t === 'msg' && m.m.body === 'hi bob'), 'dm delivered');
  assert(wb.q.some((m) => m.t === 'sig' && m.k === 'offer' && m.from === aliceId), 'signal delivered');
  assert.equal((await Bo(`/api/messages/${aliceId}`)).d.messages.length, 1);
  // support
  const sm = await A('/api/support/message', { m: 'POST', b: { body: 'my call fails' } });
  assert.equal(sm.d.thread.msgs.length, 2, 'bot fallback replied');
  assert.equal((await A('/api/support/human', { m: 'POST' })).d.thread.status, 'human');
  await wait(300); assert(wadm.q.some((m) => m.t === 'support-admin'), 'admin notified');
  const th = (await Ad('/api/admin/support')).d.threads; assert.equal(th.length, 1);
  await Ad(`/api/admin/support/${th[0].uid}/reply`, { m: 'POST', b: { body: 'Hi, how can I help?' } });
  await wait(300); assert(wa.q.some((m) => m.t === 'support' && m.thread.msgs.at(-1).from === 'admin'), 'user got admin reply live');
  // group calls (LiveKit token)
  const rmk = await A('/api/rooms', { m: 'POST', b: { name: 'Standup' } }); assert.equal(rmk.s, 200);
  assert.equal((await Bo('/api/rooms')).d.rooms.length, 1);
  const tk = (await Bo(`/api/rooms/${rmk.d.room.id}/token`, { m: 'POST' })).d;
  const { TokenVerifier } = await import('livekit-server-sdk');
  const claims = await new TokenVerifier('devkey', 'devsecret-devsecret-devsecret-0123').verify(tk.token);
  assert.equal(claims.video.room, 'rc_' + rmk.d.room.id); assert.equal(claims.video.roomJoin, true); assert.equal(claims.sub, bobId); assert.equal(claims.name, 'bob'); assert.equal(tk.url, 'wss://lk.test');
  await wait(300); assert(wb.q.some((m) => m.t === 'room'), 'room broadcast');
  assert.equal((await Bo(`/api/rooms/${rmk.d.room.id}`, { m: 'DELETE' })).s, 403, 'only owner/admin ends a room');
  assert.equal((await A(`/api/rooms/${rmk.d.room.id}`, { m: 'DELETE' })).s, 200);
  assert.equal((await Bo(`/api/rooms/${rmk.d.room.id}/token`, { m: 'POST' })).s, 404, 'ended room has no token');
  // admin
  assert.equal((await Ad('/api/admin/stats')).d.users, 3);
  await Ad('/api/admin/announcements', { m: 'POST', b: { body: 'Welcome to Rajora Connect!' } });
  assert.equal((await A('/api/announcement')).d.body, 'Welcome to Rajora Connect!');
  assert.equal((await anon('/api/contact', { m: 'POST', b: { name: 'Zed', email: 'z@example.com', message: 'Hello' } })).s, 200);
  assert.equal((await Ad('/api/admin/inquiries')).d.items.length, 1);
  assert.equal((await Ad(`/api/admin/users/${bobId}`, { m: 'PATCH', b: { banned: true } })).s, 200);
  await wait(400); assert.equal(wb.code, 4403, 'banned user socket closed');
  assert.equal((await Bo('/api/posts', { m: 'POST', b: { body: 'spam' } })).s, 403, 'banned user cannot post');
  assert.equal((await Ad(`/api/posts/${pid}`, { m: 'DELETE' })).s, 200, 'admin can delete any post');
  // password reset
  assert.equal((await anon('/api/auth/forgot', { m: 'POST', b: { email: 'nobody@example.com' } })).s, 200, 'no account enumeration');
  await anon('/api/auth/forgot', { m: 'POST', b: { email: 'a@example.com' } });
  const rtok = await tok('a@example.com', /reset=([\w-]+)/);
  assert.equal((await A('/api/me')).s, 200);
  assert.equal((await anon('/api/auth/reset', { m: 'POST', b: { token: rtok, password: 'short' } })).s, 400);
  assert.equal((await anon('/api/auth/reset', { m: 'POST', b: { token: rtok, password: 'newpassword456' } })).s, 200);
  assert.equal((await A('/api/me')).s, 401, 'old sessions are signed out after a reset');
  assert.equal((await anon('/api/auth/login', { m: 'POST', b: { id: 'alice', password: 'newpassword456' } })).s, 200);
  assert.equal((await anon('/api/auth/reset', { m: 'POST', b: { token: rtok, password: 'another12345' } })).s, 400, 'reset link is single-use');
  assert.equal((await anon('/api/public/ask', { m: 'POST', b: { messages: [] } })).s, 400, 'ask needs a question');
  assert.equal((await anon('/api/public/ask', { m: 'POST', b: { messages: [{ role: 'user', content: 'What is AION?' }] } })).s, 503, 'ask returns 503 when AI is not configured');
  console.log('e2e OK'); [wa, wb, wadm].forEach((w) => w.close());
} catch (e) { console.error(e); process.exitCode = 1; } finally { srv.kill(); }
