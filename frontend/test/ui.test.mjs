// UI smoke test: loads the real app.js / admin.js into jsdom with a mocked API and checks the key screens render.
import { JSDOM } from 'jsdom';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const read = (f) => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const wait = (ms = 60) => new Promise((r) => setTimeout(r, ms));

function load(file, url, routes) {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { url, runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window, calls = [];
  w.RC = { ws: 'ws://localhost/ws' };
  w.WebSocket = class { constructor() { setTimeout(() => this.onopen && this.onopen(), 0); } send() {} close() {} };
  w.confirm = () => true; w.HTMLElement.prototype.scrollIntoView = () => {};
  w.fetch = async (u, o = {}) => {
    const key = (o.method || 'GET') + ' ' + u.replace(/\?.*/, ''); calls.push(key);
    const r = routes[key] ?? { status: 404, body: { error: 'not mocked: ' + key } };
    return { ok: (r.status || 200) < 400, status: r.status || 200, json: async () => r.body };
  };
  w.eval(read(file)); return { w, d: w.document, calls };
}
const me = (extra = {}) => ({ 'GET /api/me': { body: { user: { id: 'u1', username: 'alice', role: 'user' }, banned: false, verified: true, ...extra } },
  'GET /api/users': { body: { users: [{ id: 'u2', username: 'bob' }], online: ['u2'] } }, 'GET /api/ws-ticket': { body: { ticket: 't' } },
  'GET /api/announcement': { body: { body: 'Welcome back!' } },
  'GET /api/posts': { body: { posts: [{ id: 'p1', body: 'hello from bob', media: [{ url: 'https://res.cloudinary.com/x/a.jpg', type: 'image' }, ], created: Date.now(), uid: 'u2', username: 'bob', likes: 2, liked: false, comments: 1 }] } },
  'GET /api/rooms': { body: { enabled: true, rooms: [{ id: 'r1', name: 'Team standup', owner: 'u2', ownerName: 'bob', created: Date.now() }] } } });

// 1) signed out: sign-in form, forgot-password flow
{ const { d } = load('app/app.js', 'http://localhost/app/', { 'GET /api/me': { status: 401, body: { error: 'Please sign in' } } }); await wait();
  assert(d.querySelector('form.auth'), 'auth form'); const forgot = [...d.querySelectorAll('button')].find((b) => b.textContent === 'Forgot password?'); assert(forgot, 'forgot link');
  forgot.click(); assert(d.body.textContent.includes('Reset password'), 'forgot view'); console.log('ok  sign-in + forgot-password views'); }
// 2) reset link opens the new-password screen
{ const { d } = load('app/app.js', 'http://localhost/app/?reset=abc', {}); await wait();
  assert(d.body.textContent.includes('Choose a new password'), 'reset view'); console.log('ok  reset link -> new password screen'); }
// 3) verify link calls the API
{ const { d, calls } = load('app/app.js', 'http://localhost/app/?verify=tok', { 'POST /api/auth/verify': { body: { ok: true } }, 'GET /api/me': { status: 401, body: {} } }); await wait();
  assert(calls.includes('POST /api/auth/verify'), 'verify call'); assert(d.body.textContent.includes('Email verified'), 'verify toast'); console.log('ok  verify link -> API + confirmation'); }
// 4) signed in + unverified: feed, media post, banner, announcement, group calls screen
{ const { d } = load('app/app.js', 'http://localhost/app/', me({ verified: false })); await wait(120);
  assert(d.querySelector('.post'), 'feed post'); assert(d.querySelector('.post img'), 'post media'); assert(d.querySelector('.tools'), 'composer tools (AI/attach)');
  assert(d.body.textContent.includes('Verify your email to post'), 'verify banner'); assert(d.body.textContent.includes('Welcome back!'), 'announcement');
  [...d.querySelectorAll('.nav')].find((b) => b.textContent.includes('Group calls')).click(); await wait(80);
  assert(d.body.textContent.includes('Team standup') && d.body.textContent.includes('Start a room'), 'group calls screen'); console.log('ok  feed, media, verify banner, announcement, group calls'); }
// 5) admin console
{ const routes = { 'GET /api/me': { body: { user: { id: 'a1', username: 'admin', role: 'admin' }, banned: false, verified: true } },
    'GET /api/admin/stats': { body: { users: 12, newUsers: 3, banned: 1, posts: 40, flagged: 2, messages: 99, inquiries: 4, human: 1, online: 5 } },
    'GET /api/admin/users': { body: { users: [{ id: 'u9', username: 'zed', email: 'z@x.com', role: 'user', banned: false, verified: false, created: Date.now() }] } } };
  const { d } = load('admin/admin.js', 'http://localhost/admin/', routes); await wait(120);
  assert(d.body.textContent.includes('AI-flagged posts') && d.body.textContent.includes('12'), 'admin overview');
  d.querySelector('#t-users').click(); await wait(80); assert(d.body.textContent.includes('unverified') && d.body.textContent.includes('Mark verified'), 'admin users');
  const denied = load('admin/admin.js', 'http://localhost/admin/', { 'GET /api/me': { body: { user: { id: 'u1', username: 'alice', role: 'user' }, banned: false } } }); await wait();
  assert(denied.d.body.textContent.includes('Access denied'), 'non-admin denied'); console.log('ok  admin overview, users, access denied for non-admins'); }
console.log('UI OK');
