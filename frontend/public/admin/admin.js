(() => {
const $ = (s) => document.querySelector(s);
const h = (t, p = {}, ...c) => {
  const e = document.createElement(t);
  for (const k in p) { const v = p[k]; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (v !== false && v != null) e.setAttribute(k, v); }
  e.append(...c.flat().filter((x) => x != null && x !== false));
  return e;
};
const toast = (m) => { const e = h('div', { class: 'toast', role: 'status' }, m); document.body.append(e); setTimeout(() => e.remove(), 4500); };
async function api(p, o = {}) {
  const r = await fetch('/api' + p, { method: o.m || 'GET', headers: { 'content-type': 'application/json', 'x-rc': '1' }, body: o.b ? JSON.stringify(o.b) : undefined });
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Request failed'); return d;
}
const when = (t) => new Date(t).toLocaleString();
const out = () => api('/auth/logout', { m: 'POST' }).catch(() => {}).finally(() => location.reload());
const act = async (fn) => { try { await fn(); show(); } catch (e) { toast(e.message); } };
let me, cur = 'overview', flagged = false;

function login() {
  const err = h('p', { class: 'err', role: 'alert' });
  const em = h('input', { placeholder: 'Admin email', autocomplete: 'username', required: true, 'aria-label': 'Admin email' });
  const pw = h('input', { type: 'password', placeholder: 'Password', autocomplete: 'current-password', required: true, 'aria-label': 'Password' });
  const btn = h('button', { class: 'btn', type: 'submit' }, 'Sign in');
  $('#app').replaceChildren(h('main', { class: 'center' }, h('form', { class: 'glass auth', onsubmit: async (e) => {
    e.preventDefault(); btn.disabled = true; err.textContent = '';
    try { await api('/auth/login', { m: 'POST', b: { id: em.value.trim(), password: pw.value } }); await boot(); } catch (x) { err.textContent = x.message; }
    btn.disabled = false;
  } }, h('div', { class: 'brand big' }, h('i'), 'Admin console'), h('p', { class: 'sub' }, 'Restricted area. Administrators only.'), em, pw, err, btn)));
  em.focus();
}
function denied() {
  $('#app').replaceChildren(h('main', { class: 'center' }, h('div', { class: 'glass auth' }, h('b', {}, 'Access denied'), h('p', { class: 'sub' }, 'This account is not an administrator.'),
    h('a', { class: 'btn', href: '/app/' }, 'Go to the app'), h('button', { class: 'link', onclick: out }, 'Sign out'))));
}
const TABS = [['overview', 'Overview'], ['users', 'Users'], ['posts', 'Posts'], ['support', 'Support'], ['inq', 'Inquiries'], ['ann', 'Announcements']];
function shell() {
  $('#app').replaceChildren(h('div', { class: 'shell' },
    h('aside', { class: 'side glass adm' }, h('div', { class: 'brand' }, h('i'), 'Admin'),
      ...TABS.map(([k, l]) => h('button', { class: 'tab', id: 't-' + k, onclick: () => show(k) }, l)),
      h('div', { class: 'grow' }), h('a', { class: 'tab', href: '/app/' }, 'Open app'), h('a', { class: 'tab', href: '/' }, 'Home'),
      h('div', { class: 'me' }, h('b', {}, me.username), h('button', { class: 'link', onclick: out }, 'Sign out'))),
    h('main', { class: 'main glass' }, h('header', { class: 'ph' }, h('h2', { id: 'ttl' })), h('div', { class: 'scroll', id: 'body' }))));
}
function show(k = cur) {
  cur = k;
  TABS.forEach(([t, l]) => { const b = $('#t-' + t); if (b) b.classList.toggle('on', t === k); if (t === k) $('#ttl').textContent = l; });
  const b = $('#body'); b.replaceChildren(h('p', { class: 'mono' }, 'Loading…'));
  V[k](b).catch((e) => toast(e.message));
}
const media = (m) => (m && m.length ? h('div', { class: 'media' + (m.length === 1 ? ' one' : '') }, ...m.map((x) => x.type === 'video' ? h('video', { src: x.url, controls: true, preload: 'metadata', playsinline: true }) : h('img', { src: x.url, loading: 'lazy', alt: 'Post image' }))) : null);
const empty = (t) => h('p', { class: 'empty' }, t);

const V = {
  async overview(b) {
    const d = await api('/admin/stats');
    const L = [['Users', 'users'], ['New (7 days)', 'newUsers'], ['Online now', 'online'], ['Suspended', 'banned'], ['Posts', 'posts'], ['AI-flagged posts', 'flagged'], ['Messages', 'messages'], ['Open inquiries', 'inquiries'], ['Human support chats', 'human']];
    b.replaceChildren(h('div', { class: 'stats' }, ...L.map(([l, k]) => h('div', { class: 'stat' }, h('b', {}, String(d[k] ?? 0)), h('span', {}, l)))),
      h('p', { class: 'mono' }, 'The console exposes message counts only, never private message contents.'));
  },
  async users(b) {
    const { users } = await api('/admin/users');
    const patch = (id, body) => act(() => api('/admin/users/' + id, { m: 'PATCH', b: body }));
    b.replaceChildren(h('div', { class: 'tbl' }, ...users.map((u) => h('div', { class: 'trow' }, h('div', {}, h('b', {}, u.username), h('div', { class: 'mono' }, u.email)),
      h('span', { class: 'mono' }, u.role + (u.banned ? ' · suspended' : '') + (u.verified ? '' : ' · unverified')), h('span', { class: 'mono' }, new Date(u.created).toLocaleDateString()),
      h('div', { class: 'acts' }, u.id === me.id ? h('span', { class: 'mono' }, 'you') : [
        u.verified ? null : h('button', { class: 'link', onclick: () => patch(u.id, { verified: true }) }, 'Mark verified'),
        h('button', { class: 'link', onclick: () => confirm((u.banned ? 'Unsuspend ' : 'Suspend ') + u.username + '?') && patch(u.id, { banned: !u.banned }) }, u.banned ? 'Unsuspend' : 'Suspend'),
        h('button', { class: 'link', onclick: () => confirm('Change role for ' + u.username + '?') && patch(u.id, { role: u.role === 'admin' ? 'user' : 'admin' }) }, u.role === 'admin' ? 'Remove admin' : 'Make admin')])))));
  },
  async posts(b) {
    const { posts } = await api('/admin/posts' + (flagged ? '?flagged=1' : ''));
    const tog = h('button', { class: 'chip' + (flagged ? ' on' : ''), onclick: () => { flagged = !flagged; show(); } }, flagged ? 'Showing AI-flagged only' : 'Show AI-flagged only');
    b.replaceChildren(h('div', { class: 'stack' }, tog, h('div', { class: 'tbl' }, ...(posts.length ? posts.map((p) => h('div', { class: 'trow wide' },
      h('div', {}, h('b', {}, p.username), ' ', h('span', { class: 'mono' }, when(p.created)), p.flagged ? h('span', { class: 'flag' }, 'AI-flagged: ' + (p.flagReason || '')) : null, p.body ? h('p', {}, p.body) : null, media(p.media)),
      h('div', { class: 'acts' }, p.flagged ? h('button', { class: 'link', onclick: () => act(() => api('/admin/posts/' + p.id + '/clear', { m: 'POST' })) }, 'Approve') : null,
        h('button', { class: 'link', onclick: () => confirm('Delete this post?') && act(() => api('/posts/' + p.id, { m: 'DELETE' })) }, 'Delete')))) : [empty('Nothing here.')]))));
  },
  async support(b) {
    const { threads } = await api('/admin/support');
    const openT = async (uid, name) => {
      const { thread } = await api('/admin/support/' + uid), lab = { user: name, bot: 'AI', admin: 'You' };
      const inp = h('input', { placeholder: 'Reply to ' + name + '…', maxlength: 1000, 'aria-label': 'Reply' });
      b.replaceChildren(h('div', { class: 'stack' }, h('div', { class: 'row' }, h('button', { class: 'link', onclick: () => show() }, '← All chats'), h('button', { class: 'link', onclick: () => act(() => api('/admin/support/' + uid + '/close', { m: 'POST' })) }, 'Close chat')),
        h('div', { class: 'log tlog' }, ...thread.msgs.map((m) => h('div', { class: 'bub' + (m.from === 'admin' ? ' me' : '') }, h('small', {}, lab[m.from] || m.from), m.body, h('time', {}, when(m.at))))),
        h('form', { class: 'send', onsubmit: async (e) => { e.preventDefault(); const t = inp.value.trim(); if (!t) return; try { await api('/admin/support/' + uid + '/reply', { m: 'POST', b: { body: t } }); openT(uid, name); } catch (x) { toast(x.message); } } }, inp, h('button', { class: 'btn' }, 'Send'))));
    };
    b.replaceChildren(h('div', { class: 'stack' }, h('button', { class: 'link', onclick: () => show() }, 'Refresh'), h('div', { class: 'tbl' }, ...(threads.length ? threads.map((t) => h('div', { class: 'trow wide' },
      h('div', {}, h('b', {}, t.username), ' ', h('span', { class: 'mono' }, t.status + ' · ' + when(t.updated)), h('p', {}, t.last.slice(0, 160))), h('button', { class: 'link', onclick: () => openT(t.uid, t.username) }, 'Open'))) : [empty('No human-support chats yet.')]))));
  },
  async inq(b) {
    const { items } = await api('/admin/inquiries');
    b.replaceChildren(h('div', { class: 'tbl' }, ...(items.length ? items.map((q) => h('div', { class: 'trow wide' },
      h('div', {}, h('b', {}, q.name), ' ', h('a', { class: 'mono', href: 'mailto:' + q.email }, q.email), ' ', h('span', { class: 'mono' }, when(q.created) + (q.handled ? ' · handled' : '')), h('p', {}, q.message)),
      h('div', { class: 'acts' }, h('button', { class: 'link', onclick: () => act(() => api('/admin/inquiries/' + q.id, { m: 'PATCH', b: { handled: !q.handled } })) }, q.handled ? 'Reopen' : 'Mark handled'),
        h('button', { class: 'link', onclick: () => confirm('Delete this inquiry?') && act(() => api('/admin/inquiries/' + q.id, { m: 'DELETE' })) }, 'Delete')))) : [empty('No inquiries yet.')])));
  },
  async ann(b) {
    const { items } = await api('/admin/announcements');
    const ta = h('textarea', { placeholder: 'Announcement shown to all signed-in users…', maxlength: 300, rows: 3, 'aria-label': 'Announcement' });
    b.replaceChildren(h('div', { class: 'stack' }, h('div', { class: 'comp' }, ta, h('div', { class: 'row' }, h('span', { class: 'mono' }, 'Publishing replaces the current banner'),
      h('button', { class: 'btn', onclick: () => { const t = ta.value.trim(); if (t) act(() => api('/admin/announcements', { m: 'POST', b: { body: t } })); } }, 'Publish'))),
      h('div', { class: 'tbl' }, ...items.map((a) => h('div', { class: 'trow wide' }, h('div', {}, h('span', { class: 'mono' }, when(a.created) + (a.active ? ' · LIVE' : '')), h('p', {}, a.body)),
        h('div', { class: 'acts' }, h('button', { class: 'link', onclick: () => act(() => api('/admin/announcements/' + a.id, { m: 'PATCH', b: { active: !a.active } })) }, a.active ? 'Turn off' : 'Turn on'),
          h('button', { class: 'link', onclick: () => act(() => api('/admin/announcements/' + a.id, { m: 'DELETE' })) }, 'Delete')))))));
  },
};
async function boot() {
  let d; try { d = await api('/me'); } catch { return login(); }
  if (d.user.role !== 'admin' || d.banned) return denied();
  me = d.user; shell(); show('overview');
}
boot();
})();
