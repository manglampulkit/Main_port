(() => {
const $ = (s) => document.querySelector(s);
const h = (t, p = {}, ...c) => {
  const e = document.createElement(t);
  for (const k in p) { const v = p[k]; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (v !== false && v != null) e.setAttribute(k, v); }
  e.append(...c.flat().filter((x) => x != null && x !== false));
  return e;
};
const RC = window.RC || {};
const S = { user: null, users: [], names: {}, online: new Set(), posts: [], more: false, peer: null, unread: {}, view: 'feed', shown: new Set(), files: [], thread: null, out: false };
let ws, retry = 0, pc, local, scr, peerId, pending = [], ringing = null, ringT, callT, iceCfg;
const early = {};
const hue = (n) => Math.abs([...n].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)) % 360;
const av = (n, c = '') => { const e = h('span', { class: 'av ' + c }, n[0].toUpperCase()); e.style.setProperty('--h', hue(n)); return e; };
const ago = (t) => { const s = (Date.now() - t) / 1e3; return s < 60 ? 'now' : s < 3600 ? ((s / 60) | 0) + 'm' : s < 86400 ? ((s / 3600) | 0) + 'h' : new Date(t).toLocaleDateString(); };
const tm = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const toast = (m) => { const e = h('div', { class: 'toast', role: 'status' }, m); document.body.append(e); setTimeout(() => e.remove(), 4500); };
const uname = (id) => S.names[id] || 'user';
async function api(p, o = {}) {
  const r = await fetch('/api' + p, { method: o.m || 'GET', headers: { 'content-type': 'application/json', 'x-rc': '1' }, body: o.b ? JSON.stringify(o.b) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { if (r.status === 401 && S.user && !S.out) location.reload(); throw new Error(d.error || 'Request failed'); }
  return d;
}
const logout = () => { S.out = true; ws && ws.close(); api('/auth/logout', { m: 'POST' }).catch(() => {}).finally(() => location.reload()); };

/* auth */
function authView() {
  let reg = false;
  const err = h('p', { class: 'err', role: 'alert' });
  const em = h('input', { placeholder: 'Email or username', autocomplete: 'username', required: true, maxlength: 254, 'aria-label': 'Email or username' });
  const u = h('input', { placeholder: 'Username (letters, numbers, _)', autocomplete: 'nickname', maxlength: 20, pattern: '[A-Za-z0-9_]{3,20}', hidden: true, 'aria-label': 'Username' });
  const p = h('input', { type: 'password', placeholder: 'Password (8+ characters)', autocomplete: 'current-password', minlength: 8, maxlength: 72, required: true, 'aria-label': 'Password' });
  const btn = h('button', { class: 'btn', type: 'submit' }, 'Sign in');
  const sw = h('button', { class: 'link', type: 'button', onclick: () => { reg = !reg; u.hidden = !reg; u.required = reg; em.placeholder = reg ? 'Email' : 'Email or username'; em.type = reg ? 'email' : 'text'; btn.textContent = reg ? 'Create account' : 'Sign in'; sw.textContent = reg ? 'Have an account? Sign in' : 'New here? Create account'; p.autocomplete = reg ? 'new-password' : 'current-password'; } }, 'New here? Create account');
  const f = h('form', { class: 'glass auth', onsubmit: async (e) => {
    e.preventDefault(); btn.disabled = true; err.textContent = '';
    try { await api(reg ? '/auth/register' : '/auth/login', { m: 'POST', b: reg ? { email: em.value.trim(), username: u.value.trim(), password: p.value } : { id: em.value.trim(), password: p.value } }); await boot(); }
    catch (x) { err.textContent = x.message; }
    btn.disabled = false;
  } }, h('div', { class: 'brand big' }, h('i'), 'Rajora Connect'), h('p', { class: 'sub' }, 'Posts, photos, video, messages, calls and AI in one workspace.'), em, u, p, err, btn, sw, h('button', { class: 'link', type: 'button', onclick: forgotView }, 'Forgot password?'), h('a', { class: 'link', href: '/' }, '← Back to home'));
  $('#app').replaceChildren(h('main', { class: 'center' }, f)); em.focus();
}

function forgotView() {
  const err = h('p', { class: 'err', role: 'alert' }), em = h('input', { type: 'email', placeholder: 'Your account email', autocomplete: 'email', required: true, 'aria-label': 'Email' });
  const btn = h('button', { class: 'btn', type: 'submit' }, 'Send reset link');
  $('#app').replaceChildren(h('main', { class: 'center' }, h('form', { class: 'glass auth', onsubmit: async (e) => {
    e.preventDefault(); btn.disabled = true; err.textContent = '';
    try {
      await api('/auth/forgot', { m: 'POST', b: { email: em.value.trim() } });
      $('#app').replaceChildren(h('main', { class: 'center' }, h('div', { class: 'glass auth' }, h('b', {}, 'Check your inbox'),
        h('p', { class: 'sub' }, 'If an account exists for that email, a reset link is on its way. It works for 1 hour.'), h('button', { class: 'btn', onclick: authView }, 'Back to sign in'))));
    } catch (x) { err.textContent = x.message; btn.disabled = false; }
  } }, h('div', { class: 'brand big' }, h('i'), 'Reset password'), h('p', { class: 'sub' }, 'Enter your email and we will send you a link.'), em, err, btn,
    h('button', { class: 'link', type: 'button', onclick: authView }, '← Back to sign in'))));
  em.focus();
}
function resetView(token) {
  const err = h('p', { class: 'err', role: 'alert' });
  const p1 = h('input', { type: 'password', placeholder: 'New password (8+ characters)', autocomplete: 'new-password', minlength: 8, maxlength: 72, required: true, 'aria-label': 'New password' });
  const btn = h('button', { class: 'btn', type: 'submit' }, 'Update password');
  $('#app').replaceChildren(h('main', { class: 'center' }, h('form', { class: 'glass auth', onsubmit: async (e) => {
    e.preventDefault(); btn.disabled = true; err.textContent = '';
    try { await api('/auth/reset', { m: 'POST', b: { token, password: p1.value } }); history.replaceState(null, '', '/app/'); toast('Password updated. You are signed in.'); await boot(); }
    catch (x) { err.textContent = x.message; btn.disabled = false; }
  } }, h('div', { class: 'brand big' }, h('i'), 'Choose a new password'), h('p', { class: 'sub' }, 'You will be signed out everywhere else.'), p1, err, btn)));
  p1.focus();
}
async function handleLinks() {
  const q = new URLSearchParams(location.search), v = q.get('verify'), r = q.get('reset');
  if (v) { try { await api('/auth/verify', { m: 'POST', b: { token: v } }); toast('Email verified. Thank you!'); } catch (e) { toast(e.message); } history.replaceState(null, '', '/app/'); }
  return r || null;
}

/* shell + people */
function shell() {
  $('#app').replaceChildren(h('div', { class: 'shell' },
    h('aside', { class: 'side glass' }, h('div', { class: 'brand' }, h('i'), 'Rajora Connect'),
      h('button', { class: 'nav', onclick: () => feed() }, 'Feed'),
      h('button', { class: 'nav', onclick: () => support() }, '✨ AI & Support'),
      h('button', { class: 'nav', onclick: () => groups() }, '👥 Group calls'),
      S.user.role === 'admin' ? h('a', { class: 'nav', href: '/admin/' }, 'Admin panel') : null,
      h('a', { class: 'nav', href: '/' }, '← Home'),
      h('p', { class: 'lbl' }, 'People'), h('div', { id: 'people', class: 'people' }),
      h('div', { class: 'me' }, av(S.user.username), h('b', {}, S.user.username), h('button', { class: 'link', onclick: logout }, 'Sign out'))),
    h('main', { class: 'main glass', id: 'pane' })));
}
function people() {
  const el = $('#people'); if (!el) return;
  const list = [...S.users].sort((a, b) => (S.online.has(b.id) - S.online.has(a.id)) || a.username.localeCompare(b.username));
  el.replaceChildren(...(list.length ? list.map((u) => h('button', { class: 'person' + (S.peer === u.id ? ' on' : ''), onclick: () => chat(u.id) },
    av(u.username, S.online.has(u.id) ? 'ol' : ''), h('span', {}, u.username), S.unread[u.id] ? h('em', {}, S.unread[u.id]) : null)) : [h('p', { class: 'mono' }, 'No one else yet. Invite a friend.')]));
}
async function refreshUsers() {
  const d = await api('/users'); S.users = d.users; S.online = new Set(d.online);
  d.users.forEach((u) => { S.names[u.id] = u.username; }); S.names[S.user.id] = S.user.username; people();
}

/* uploads: signed, direct to Cloudinary */
async function upload(item, onp) {
  const sg = await api('/upload/sign', { m: 'POST', b: { type: item.type } });
  const fd = new FormData();
  fd.append('file', item.f); fd.append('api_key', sg.apiKey); fd.append('timestamp', sg.timestamp); fd.append('signature', sg.signature); fd.append('folder', sg.folder); fd.append('allowed_formats', sg.allowed);
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open('POST', `https://api.cloudinary.com/v1_1/${sg.cloud}/${item.type}/upload`);
    x.upload.onprogress = (e) => e.lengthComputable && onp(e.loaded / e.total);
    x.onload = () => { try { const d = JSON.parse(x.responseText); if (x.status < 300 && d.secure_url) res({ url: d.secure_url, type: item.type }); else rej(new Error((d.error && d.error.message) || 'Upload failed')); } catch { rej(new Error('Upload failed')); } };
    x.onerror = () => rej(new Error('Network error during upload'));
    x.send(fd);
  });
}

/* feed */
function feed() {
  S.view = 'feed'; S.peer = null; S.files = []; people();
  const ta = h('textarea', { placeholder: 'Share an update, photo or video…', maxlength: 500, rows: 3, 'aria-label': 'New post' });
  const cnt = h('span', { class: 'mono' }, '0/500'), prev = h('div', { class: 'prev' }), bar = h('div', { class: 'bar', hidden: true }, h('i')), btn = h('button', { class: 'btn', onclick: post }, 'Post');
  const fin = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime', multiple: true, hidden: true });
  const upd = () => { cnt.textContent = ta.value.length + '/500'; };
  ta.addEventListener('input', upd); ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) post(); });
  const paintPrev = () => prev.replaceChildren(...S.files.map((f, i) => h('div', { class: 'pv' }, f.type === 'video' ? h('video', { src: f.url, muted: true, playsinline: true }) : h('img', { src: f.url, alt: '' }),
    h('button', { type: 'button', 'aria-label': 'Remove attachment', onclick: () => { URL.revokeObjectURL(f.url); S.files.splice(i, 1); paintPrev(); } }, '✕'))));
  const addFiles = (fs) => {
    for (const f of fs) {
      const type = f.type.startsWith('video/') ? 'video' : f.type.startsWith('image/') ? 'image' : null; if (!type) continue;
      if (f.size > (type === 'video' ? 100 : 10) * 1048576) return toast(type === 'video' ? 'Videos must be under 100 MB' : 'Images must be under 10 MB');
      if (S.files.length >= 4 || (type === 'video' && S.files.length) || S.files.some((x) => x.type === 'video')) return toast('Up to 4 photos, or 1 video');
      S.files.push({ f, type, url: URL.createObjectURL(f) });
    }
    paintPrev();
  };
  fin.addEventListener('change', () => { addFiles([...fin.files]); fin.value = ''; });
  const ai = (a, l) => h('button', { class: 'chipb', type: 'button', onclick: async (e) => {
    const t = ta.value.trim(); if (!t) return toast('Write something first');
    const b = e.currentTarget; b.disabled = true;
    try { const d = await api('/ai/assist', { m: 'POST', b: { action: a, text: t } }); ta.value = a === 'improve' ? d.text.slice(0, 500) : (t + ' ' + d.text).slice(0, 500); upd(); } catch (x) { toast(x.message); }
    b.disabled = false;
  } }, l);
  async function post() {
    const body = ta.value.trim(); if (!body && !S.files.length) return;
    btn.disabled = true; bar.hidden = false;
    try {
      const media = [];
      for (let i = 0; i < S.files.length; i++) media.push(await upload(S.files[i], (p) => { bar.firstChild.style.width = ((i + p) / S.files.length * 100) + '%'; }));
      const d = await api('/posts', { m: 'POST', b: { body, media } });
      S.files.forEach((f) => URL.revokeObjectURL(f.url)); S.files = []; ta.value = ''; upd(); paintPrev(); addPost(d.post);
    } catch (e) { toast(e.message); }
    btn.disabled = false; bar.hidden = true; bar.firstChild.style.width = '0';
  }
  $('#pane').replaceChildren(h('header', { class: 'ph' }, h('h2', {}, 'Feed')),
    h('div', { class: 'scroll' }, h('div', { class: 'comp' }, ta, prev, bar,
      h('div', { class: 'row' }, h('div', { class: 'tools' }, h('button', { class: 'chipb', type: 'button', onclick: () => fin.click() }, '📎 Photo / video'), ai('improve', '✨ Improve'), ai('hashtags', '# Hashtags'), ai('caption', 'Caption'), fin), cnt, btn)),
      h('div', { class: 'posts', id: 'posts' })));
  loadPosts();
}
async function loadPosts(before) {
  try { const d = await api('/posts' + (before ? '?before=' + before : '')); S.posts = before ? S.posts.concat(d.posts) : d.posts; S.more = d.posts.length === 20; paintPosts(); } catch (e) { toast(e.message); }
}
const addPost = (p) => { if (!S.posts.some((x) => x.id === p.id)) { S.posts.unshift(p); paintPosts(); } };
async function del(p) {
  if (!confirm('Delete this post?')) return;
  try { await api('/posts/' + p.id, { m: 'DELETE' }); S.posts = S.posts.filter((x) => x.id !== p.id); paintPosts(); } catch (e) { toast(e.message); }
}
const mediaEl = (m) => (m && m.length ? h('div', { class: 'media' + (m.length === 1 ? ' one' : '') }, ...m.map((x) => x.type === 'video' ? h('video', { src: x.url, controls: true, preload: 'metadata', playsinline: true }) : h('img', { src: x.url, loading: 'lazy', alt: 'Post image' }))) : null);
function postEl(p) {
  const mine = p.uid === S.user.id || S.user.role === 'admin';
  const lb = h('button', { class: 'chipb' + (p.liked ? ' on' : ''), 'aria-label': 'Like', onclick: async () => {
    try { const d = await api('/posts/' + p.id + '/like', { m: 'POST' }); p.liked = d.liked; p.likes = d.likes; lb.className = 'chipb' + (d.liked ? ' on' : ''); lb.textContent = (d.liked ? '♥ ' : '♡ ') + d.likes; } catch (e) { toast(e.message); }
  } }, (p.liked ? '♥ ' : '♡ ') + p.likes);
  const cm = h('div', { class: 'cm', hidden: true }), cb = h('button', { class: 'chipb', 'aria-label': 'Comments', onclick: () => toggle() }, '💬 ' + p.comments);
  let loaded = false;
  async function toggle() {
    cm.hidden = !cm.hidden; if (cm.hidden || loaded) return; loaded = true;
    const list = h('div', { class: 'cl' }), inp = h('input', { placeholder: 'Add a comment…', maxlength: 300, 'aria-label': 'Comment' });
    const add = (c) => list.append(h('p', {}, h('b', {}, c.username + ' '), c.body));
    cm.replaceChildren(list, h('form', { class: 'send', onsubmit: async (e) => {
      e.preventDefault(); const b = inp.value.trim(); if (!b) return; inp.value = '';
      try { const d = await api('/posts/' + p.id + '/comments', { m: 'POST', b: { body: b } }); add(d.comment); p.comments++; cb.textContent = '💬 ' + p.comments; } catch (x) { toast(x.message); inp.value = b; }
    } }, inp, h('button', { class: 'btn' }, 'Send')));
    try { (await api('/posts/' + p.id + '/comments')).comments.forEach(add); } catch (x) { toast(x.message); }
  }
  return h('article', { class: 'post' }, av(p.username), h('div', { class: 'pbody' }, h('div', { class: 'meta' }, h('b', {}, p.username), h('span', {}, ago(p.created))),
    p.body ? h('p', {}, p.body) : null, mediaEl(p.media), h('div', { class: 'acts2' }, lb, cb), cm),
    mine ? h('button', { class: 'x', 'aria-label': 'Delete post', onclick: () => del(p) }, '✕') : null);
}
function paintPosts() {
  const l = $('#posts'); if (!l || S.view !== 'feed') return;
  l.replaceChildren(...S.posts.map(postEl));
  if (!S.posts.length) l.append(h('p', { class: 'empty' }, 'No posts yet. Be the first to share something.'));
  if (S.more) l.append(h('button', { class: 'btn', onclick: () => loadPosts(S.posts[S.posts.length - 1].id) }, 'Load more'));
}

/* direct messages */
async function chat(id) {
  S.peer = id; S.view = 'chat'; S.shown = new Set(); delete S.unread[id]; people();
  const name = uname(id), inp = h('input', { placeholder: 'Message…', maxlength: 2000, autocomplete: 'off', 'aria-label': 'Message' });
  $('#pane').replaceChildren(
    h('header', { class: 'ph' }, av(name), h('div', {}, h('h2', {}, name), h('small', { id: 'pst' }, S.online.has(id) ? 'Online' : 'Offline')), h('div', { class: 'grow' }),
      h('button', { class: 'ic', title: 'Voice call', 'aria-label': 'Voice call', onclick: () => call(id, false) }, '📞'),
      h('button', { class: 'ic', title: 'Video call', 'aria-label': 'Video call', onclick: () => call(id, true) }, '📹')),
    h('div', { class: 'log', id: 'log' }),
    h('form', { class: 'send', onsubmit: (e) => { e.preventDefault(); const b = inp.value.trim(); if (b && wsend({ t: 'msg', to: id, body: b })) inp.value = ''; } }, inp, h('button', { class: 'btn' }, 'Send')));
  inp.focus();
  try { const d = await api('/messages/' + id); if (S.peer === id) d.messages.forEach(addMsg); } catch (e) { toast(e.message); }
}
function addMsg(m) {
  const l = $('#log'); if (!l || S.shown.has(m.id)) return; S.shown.add(m.id);
  l.append(h('div', { class: 'bub' + (m.frm === S.user.id ? ' me' : '') }, m.body, h('time', {}, tm(m.created)))); l.scrollTop = l.scrollHeight;
}
function onMsg(m) {
  const o = m.frm === S.user.id ? m.too : m.frm;
  if (S.view === 'chat' && S.peer === o) addMsg(m);
  else if (m.frm !== S.user.id) { S.unread[o] = (S.unread[o] || 0) + 1; people(); toast(uname(o) + ': ' + m.body.slice(0, 60)); }
}

/* AI assistant + human support */
async function support() {
  S.view = 'support'; S.peer = null; people(); $('#pane').replaceChildren(h('p', { class: 'empty' }, 'Loading…'));
  try { S.thread = (await api('/support')).thread; paintSupport(); } catch (e) { toast(e.message); }
}
function paintSupport() {
  if (S.view !== 'support' || !S.thread) return;
  const t = S.thread, lab = { user: 'You', bot: '✨ AI assistant', admin: 'Support team' };
  const log = h('div', { class: 'log', id: 'slog' }, ...t.msgs.map((m) => h('div', { class: 'bub' + (m.from === 'user' ? ' me' : '') }, h('small', {}, lab[m.from] || 'Support'), m.body, m.typing ? null : h('time', {}, tm(m.at)))));
  if (!t.msgs.length) log.append(h('div', { class: 'bub' }, h('small', {}, lab.bot), 'Hi! Ask me anything about Rajora Connect: posting, photos and video, messages, calls or your account. If I can’t help, tap “Talk to a human”.'));
  const inp = h('input', { placeholder: 'Type your question…', maxlength: 1000, autocomplete: 'off', 'aria-label': 'Support message' });
  const form = h('form', { class: 'send', onsubmit: async (e) => {
    e.preventDefault(); const b = inp.value.trim(); if (!b) return; inp.value = '';
    t.msgs.push({ from: 'user', body: b, at: Date.now() }); if (t.status !== 'human') t.msgs.push({ from: 'bot', body: '…', at: Date.now(), typing: true });
    paintSupport();
    try { S.thread = (await api('/support/message', { m: 'POST', b: { body: b } })).thread; } catch (x) { toast(x.message); t.msgs = t.msgs.filter((m) => !m.typing); }
    paintSupport();
  } }, inp, h('button', { class: 'btn' }, 'Send'));
  const sub = t.status === 'human' ? 'A human agent is handling this chat' : t.status === 'closed' ? 'Conversation closed' : 'AI replies instantly';
  $('#pane').replaceChildren(h('header', { class: 'ph' }, h('div', {}, h('h2', {}, 'AI assistant & support'), h('small', {}, sub)), h('div', { class: 'grow' }),
    t.status === 'bot' ? h('button', { class: 'btn', onclick: async () => { try { S.thread = (await api('/support/human', { m: 'POST' })).thread; paintSupport(); } catch (x) { toast(x.message); } } }, 'Talk to a human') : null), log, form);
  log.scrollTop = log.scrollHeight; inp.focus();
}

/* group calls (LiveKit SFU) */
let gr = null; const gtiles = new Map();
const ggrid = h('div', { class: 'ggrid' }), gname = h('div', { class: 'cname' });
const gmic = h('button', { class: 'cb', title: 'Mute', 'aria-label': 'Toggle microphone' }, '🎤'), gcam = h('button', { class: 'cb', title: 'Camera', 'aria-label': 'Toggle camera' }, '📹');
const gshr = h('button', { class: 'cb', title: 'Share screen', 'aria-label': 'Share screen' }, '🖥'), gend = h('button', { class: 'cb red', title: 'Leave', 'aria-label': 'Leave group call' }, '✕');
const gov = h('div', { class: 'call gcall', hidden: true }, gname, ggrid, h('div', { class: 'ctl glass' }, gmic, gcam, gshr, gend));
document.body.append(gov);
function leaveGroup() {
  const r = gr; gr = null;
  if (r) { try { r.removeAllListeners(); r.disconnect(); } catch {} }
  gtiles.forEach((t) => t.remove()); gtiles.clear(); ggrid.replaceChildren(); gov.hidden = true;
  [gmic, gcam].forEach((b) => b.classList.remove('off')); gmic.textContent = '🎤'; gcam.textContent = '📹';
}
async function joinRoom(r) {
  const L = window.LivekitClient;
  if (!L) return toast('Group calls are unavailable in this browser');
  if (gr || pc || ringing) return toast('Finish your current call first');
  try {
    const d = await api('/rooms/' + r.id + '/token', { m: 'POST' });
    const room = gr = new L.Room({ adaptiveStream: true, dynacast: true });
    const tile = (p) => { let t = gtiles.get(p.identity); if (!t) { t = h('div', { class: 'gt' }, h('span', { class: 'gn' }, p.isLocal ? 'You' : (p.name || uname(p.identity)))); ggrid.append(t); gtiles.set(p.identity, t); } return t; };
    room.on(L.RoomEvent.ParticipantConnected, (p) => tile(p))
      .on(L.RoomEvent.ParticipantDisconnected, (p) => { const t = gtiles.get(p.identity); if (t) { t.remove(); gtiles.delete(p.identity); } })
      .on(L.RoomEvent.TrackSubscribed, (tr, pub, p) => { tile(p).prepend(tr.attach()); })
      .on(L.RoomEvent.TrackUnsubscribed, (tr) => { tr.detach().forEach((el) => el.remove()); })
      .on(L.RoomEvent.LocalTrackPublished, (pub, p) => { if (pub.track && pub.kind === 'video') tile(p).prepend(pub.track.attach()); })
      .on(L.RoomEvent.LocalTrackUnpublished, (pub) => { if (pub.track) pub.track.detach().forEach((el) => el.remove()); })
      .on(L.RoomEvent.Disconnected, () => { if (gr === room) leaveGroup(); });
    await room.connect(d.url, d.token);
    gname.textContent = r.name; gov.hidden = false; tile(room.localParticipant); room.remoteParticipants.forEach((p) => tile(p));
    try { await room.localParticipant.setMicrophoneEnabled(true); } catch { toast('Microphone unavailable'); }
    try { await room.localParticipant.setCameraEnabled(true); } catch { toast('Camera unavailable: joined audio-only'); }
  } catch (e) { toast('Could not join: ' + e.message); leaveGroup(); }
}
gmic.onclick = async () => { if (!gr) return; const on = gr.localParticipant.isMicrophoneEnabled; await gr.localParticipant.setMicrophoneEnabled(!on); gmic.textContent = on ? '🔇' : '🎤'; gmic.classList.toggle('off', on); };
gcam.onclick = async () => { if (!gr) return; const on = gr.localParticipant.isCameraEnabled; try { await gr.localParticipant.setCameraEnabled(!on); gcam.textContent = on ? '🚫' : '📹'; gcam.classList.toggle('off', on); } catch { toast('Camera unavailable'); } };
gshr.onclick = async () => { if (!gr) return; try { await gr.localParticipant.setScreenShareEnabled(!gr.localParticipant.isScreenShareEnabled); } catch {} };
gend.onclick = () => leaveGroup();
async function groups() {
  S.view = 'groups'; S.peer = null; people();
  let d; try { d = await api('/rooms'); } catch (e) { return toast(e.message); }
  if (S.view !== 'groups') return;
  const inp = h('input', { placeholder: 'Room name, e.g. Team standup', maxlength: 60, 'aria-label': 'Room name' });
  const mk = async (e) => { e.preventDefault(); const name = inp.value.trim(); if (!name) return; try { const r = await api('/rooms', { m: 'POST', b: { name } }); await joinRoom(r.room); } catch (x) { toast(x.message); } };
  $('#pane').replaceChildren(h('header', { class: 'ph' }, h('h2', {}, 'Group calls')), h('div', { class: 'scroll' },
    d.enabled ? h('form', { class: 'comp', onsubmit: mk }, inp, h('div', { class: 'row' }, h('span', { class: 'mono' }, 'Anyone on Rajora Connect can join. Rooms stay listed for 12 hours.'), h('button', { class: 'btn' }, 'Start a room')))
      : h('p', { class: 'empty' }, 'Group calls are not configured on this server yet.'),
    h('div', { class: 'tbl' }, ...(d.rooms.length ? d.rooms.map((r) => h('div', { class: 'trow wide' }, h('div', {}, h('b', {}, r.name), h('div', { class: 'mono' }, 'Started by ' + r.ownerName + ' · ' + ago(r.created))),
      h('div', { class: 'acts' }, h('button', { class: 'btn', onclick: () => joinRoom(r) }, 'Join'),
        (r.owner === S.user.id || S.user.role === 'admin') ? h('button', { class: 'link', onclick: async () => { try { await api('/rooms/' + r.id, { m: 'DELETE' }); groups(); } catch (x) { toast(x.message); } } }, 'End') : null))) : [h('p', { class: 'empty' }, 'No active rooms. Start one!')]))));
}

/* realtime */
const wsend = (o) => { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(o)); return true; } toast('Reconnecting… try again in a moment'); return false; };
const emit = (to, k, data) => wsend({ t: 'sig', to, k, data });
async function connect() {
  if (S.out) return;
  try {
    const { ticket } = await api('/ws-ticket');
    ws = new WebSocket(RC.ws);
    ws.onopen = () => { ws.send(JSON.stringify({ t: 'auth', ticket })); retry = 0; };
    ws.onmessage = (e) => on(JSON.parse(e.data));
    ws.onclose = (e) => { if (e.code === 4403 && e.reason === 'suspended') return suspended(); if (!S.out) setTimeout(connect, Math.min(1000 * 2 ** retry++, 15000)); };
  } catch { if (!S.out) setTimeout(connect, Math.min(1000 * 2 ** retry++, 15000)); }
}
function on(m) {
  switch (m.t) {
    case 'presence': {
      S.online = new Set(m.online.map((o) => o.id));
      m.online.forEach((o) => { S.names[o.id] = o.name; if (o.id !== S.user.id && !S.users.some((u) => u.id === o.id)) S.users.push({ id: o.id, username: o.name }); });
      people(); const s = $('#pst'); if (s && S.peer) s.textContent = S.online.has(S.peer) ? 'Online' : 'Offline'; break;
    }
    case 'post': if (m.post.uid !== S.user.id) addPost(m.post); break;
    case 'postdel': S.posts = S.posts.filter((p) => p.id !== m.id); paintPosts(); break;
    case 'msg': onMsg(m.m); break;
    case 'support': S.thread = m.thread; if (S.view === 'support') paintSupport(); else toast('Support team replied'); break;
    case 'sig': sig(m); break;
    case 'room': if (S.view === 'groups') groups(); else if (m.room.owner !== S.user.id) toast(m.room.ownerName + ' started a group call: ' + m.room.name + '. Open Group calls to join.'); break;
    case 'roomend': if (S.view === 'groups') groups(); break;
  }
}

/* calls (WebRTC, signaling over the WebSocket) */
const rv = h('video', { autoplay: true, playsinline: true }), lv = h('video', { autoplay: true, playsinline: true, muted: true });
lv.muted = true;
const cn = h('div', { class: 'cname' }), cs = h('div', { class: 'cstat', 'aria-live': 'polite' });
const mic = h('button', { class: 'cb', title: 'Mute', 'aria-label': 'Toggle microphone', onclick: () => tog('audio', mic, '🎤', '🔇') }, '🎤');
const cam = h('button', { class: 'cb', title: 'Camera', 'aria-label': 'Toggle camera', onclick: () => tog('video', cam, '📹', '🚫') }, '📹');
const shr = h('button', { class: 'cb', title: 'Share screen', 'aria-label': 'Share screen', onclick: share }, '🖥');
const end = h('button', { class: 'cb red', title: 'End call', 'aria-label': 'End call', onclick: () => hang() }, '✕');
const ov = h('div', { class: 'call', hidden: true }, rv, h('div', { class: 'pip' }, lv), cn, cs, h('div', { class: 'ctl glass' }, mic, cam, shr, end));
const inc = h('div', { class: 'inc glass', hidden: true, role: 'alertdialog', 'aria-label': 'Incoming call' });
document.body.append(ov, inc);

async function iceServers() {
  if (iceCfg) return iceCfg;
  try { const d = await api('/ice'); return (iceCfg = d.iceServers); } catch {}
  return [{ urls: 'stun:stun.l.google.com:19302' }];
}
async function mkpc(peer, video) {
  if (!navigator.mediaDevices) throw new Error('Calls need HTTPS or localhost');
  peerId = peer;
  pc = new RTCPeerConnection({ iceServers: await iceServers() });
  pc.onicecandidate = (e) => e.candidate && emit(peer, 'ice', e.candidate.toJSON());
  pc.ontrack = (e) => { rv.srcObject = e.streams[0]; };
  pc.onconnectionstatechange = () => {
    const s = pc && pc.connectionState;
    if (s === 'connected') cs.textContent = 'Connected'; else if (s === 'connecting') cs.textContent = 'Connecting…';
    if (s === 'failed') { hang(); toast('Call connection failed'); }
  };
  local = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: video ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false });
  local.getTracks().forEach((t) => pc.addTrack(t, local));
  lv.srcObject = local;
  cn.textContent = uname(peer); ov.classList.toggle('audio', !video); cam.hidden = shr.hidden = !video; ov.hidden = false;
}
async function call(peer, video) {
  if (pc || ringing || gr) return toast('Finish your current call first');
  if (!S.online.has(peer)) return toast(uname(peer) + ' is offline');
  try {
    await mkpc(peer, video);
    const o = await pc.createOffer(); await pc.setLocalDescription(o);
    emit(peer, 'offer', { sdp: { type: o.type, sdp: o.sdp }, video });
    cs.textContent = 'Calling…';
    callT = setTimeout(() => { if (pc && pc.connectionState !== 'connected') { hang(); toast('No answer'); } }, 45000);
  } catch (e) { toast('Cannot start call: ' + e.message); peerId && emit(peerId, 'end'); cleanup(); }
}
async function accept() {
  const r = ringing; ringing = null; hideInc();
  try {
    await mkpc(r.from, r.video);
    await pc.setRemoteDescription(r.sdp);
    for (const c of r.ice) await pc.addIceCandidate(c).catch(() => {});
    const a = await pc.createAnswer(); await pc.setLocalDescription(a);
    emit(r.from, 'answer', { type: a.type, sdp: a.sdp });
  } catch (e) { toast('Cannot join call: ' + e.message); emit(r.from, 'reject', 'failed'); cleanup(); }
}
function decline() { if (ringing) { emit(ringing.from, 'reject', 'declined'); ringing = null; } hideInc(); }
function showInc() {
  inc.replaceChildren(av(ringing.name), h('b', {}, ringing.name), h('small', {}, ringing.video ? 'Incoming video call' : 'Incoming voice call'),
    h('div', { class: 'row' }, h('button', { class: 'btn red', onclick: decline }, 'Decline'), h('button', { class: 'btn', onclick: accept }, 'Accept')));
  inc.hidden = false; ringT = setTimeout(decline, 30000);
}
function hideInc() { inc.hidden = true; clearTimeout(ringT); }
async function sig(m) {
  const k = m.k;
  try {
    if (k === 'offer') {
      if (pc || ringing || gr) return emit(m.from, 'reject', 'busy');
      ringing = { from: m.from, name: m.name, sdp: m.data.sdp, video: !!m.data.video, ice: early[m.from] || [] }; delete early[m.from]; showInc();
    } else if (k === 'ice') {
      if (ringing && ringing.from === m.from) ringing.ice.push(m.data);
      else if (pc && m.from === peerId) { if (pc.remoteDescription) pc.addIceCandidate(m.data).catch(() => {}); else pending.push(m.data); }
      else (early[m.from] = early[m.from] || []).push(m.data);
    } else if (k === 'answer') {
      if (pc && m.from === peerId) { await pc.setRemoteDescription(m.data); pending.splice(0).forEach((c) => pc.addIceCandidate(c).catch(() => {})); clearTimeout(callT); }
    } else if (k === 'reject') {
      if (pc && m.from === peerId) { toast(m.data === 'busy' ? 'They are on another call' : 'Call declined'); cleanup(); }
    } else if (k === 'end') {
      delete early[m.from];
      if (ringing && ringing.from === m.from) { ringing = null; hideInc(); }
      else if (pc && m.from === peerId) { toast('Call ended'); cleanup(); }
    }
  } catch (e) { console.warn('signal error', e); }
}
function hang() { if (peerId) emit(peerId, 'end'); cleanup(); }
function cleanup() {
  clearTimeout(callT);
  if (pc) { pc.onconnectionstatechange = pc.ontrack = pc.onicecandidate = null; pc.close(); }
  [local, scr].forEach((s) => s && s.getTracks().forEach((t) => t.stop()));
  pc = local = scr = peerId = null; pending = [];
  rv.srcObject = lv.srcObject = null; ov.hidden = true;
  [mic, cam].forEach((b) => b.classList.remove('off')); mic.textContent = '🎤'; cam.textContent = '📹';
}
function tog(kind, btn, onI, offI) {
  if (!local) return;
  const ts = kind === 'audio' ? local.getAudioTracks() : local.getVideoTracks();
  const en = !(ts[0] && ts[0].enabled);
  ts.forEach((t) => { t.enabled = en; });
  btn.textContent = en ? onI : offI; btn.classList.toggle('off', !en);
}
async function share() {
  try {
    const sn = pc && pc.getSenders().find((x) => x.track && x.track.kind === 'video'); if (!sn) return;
    scr = await navigator.mediaDevices.getDisplayMedia({ video: true });
    const t = scr.getVideoTracks()[0]; await sn.replaceTrack(t); lv.srcObject = scr;
    t.onended = async () => { if (!pc) return; await sn.replaceTrack(local.getVideoTracks()[0]); lv.srcObject = local; };
  } catch {}
}


function suspended() {
  S.out = true;
  $('#app').replaceChildren(h('main', { class: 'center' }, h('div', { class: 'glass auth' }, h('b', {}, 'Account suspended'),
    h('p', { class: 'sub' }, 'Your account has been suspended. Contact hello@rajora.live if you think this is a mistake.'), h('button', { class: 'btn', onclick: logout }, 'Sign out'))));
}
function verifyBanner() {
  const side = $('.side'); if (S.verified || !side) return;
  const b = h('button', { class: 'link', onclick: async () => { try { await api('/auth/resend', { m: 'POST' }); toast('Verification email sent. Check your inbox.'); } catch (e) { toast(e.message); } } }, 'Resend email');
  side.insertBefore(h('div', { class: 'ann', role: 'alert' }, 'Verify your email to post, message and call. ', b), side.querySelector('.me'));
}
async function loadAnn() {
  try { const d = await api('/announcement'); const side = $('.side'); if (d.body && side) side.insertBefore(h('div', { class: 'ann', role: 'note' }, d.body), side.querySelector('.me')); } catch {}
}
async function boot() {
  const resetTok = await handleLinks(); if (resetTok) return resetView(resetTok);
  let d; try { d = await api('/me'); } catch { return authView(); }
  S.user = d.user; S.verified = d.verified !== false; if (d.banned) return suspended();
  shell();
  try { await refreshUsers(); } catch (e) { return toast(e.message); }
  connect(); loadAnn(); verifyBanner(); feed();
}
boot();
})();
