(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (t, p = {}, ...c) => {
  const e = document.createElement(t);
  for (const k in p) { const v = p[k]; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (v !== false && v != null) e.setAttribute(k, v); }
  e.append(...c.flat().filter((x) => x != null && x !== false));
  return e;
};
const R = document.documentElement, rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MAIL = 'hello@rajora.live', cards = $$('.card[data-r]'), tb = $('#tb');
const toast = (m) => { const e = h('div', { class: 'toast', role: 'status' }, m); document.body.append(e); setTimeout(() => e.remove(), 3200); };
const goto = (id) => () => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: rm ? 'auto' : 'smooth' }); };

/* theme: remember the visitor's choice */
try { const t = localStorage.getItem('rc_theme'); if (t === 'dark' || t === 'light') R.dataset.theme = t; } catch {}
if (tb) tb.addEventListener('click', () => { try { localStorage.setItem('rc_theme', R.dataset.theme || ''); } catch {} });

/* scroll progress + scrollspy */
const prog = $('#prog');
const onScroll = () => { const m = R.scrollHeight - innerHeight; if (prog) prog.style.setProperty('--p', m > 0 ? Math.min(1, scrollY / m).toFixed(4) : 0); };
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const links = $$('nav a[href^="#"]');
if ('IntersectionObserver' in window) {
  const spy = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach((s) => spy.observe(s));
}

/* typed role line */
const roles = ['Founder, Rajora AI', 'AI infrastructure architect', 'Agent and RAG systems builder', 'Full-stack engineer', 'Former EdTech growth operator'], rEl = $('#role');
if (rEl) {
  if (rm) rEl.textContent = roles[0];
  else { let i = 0, j = 0, del = false; const tick = () => { const w = roles[i]; j += del ? -1 : 1; rEl.textContent = w.slice(0, j); let d = del ? 26 : 55; if (!del && j === w.length) { del = true; d = 1700; } else if (del && j === 0) { del = false; i = (i + 1) % roles.length; d = 350; } setTimeout(tick, d); }; tick(); }
}

/* live counters, computed from the directory itself so they can never drift */
const n = (f) => cards.filter(f).length, stats = { all: cards.length, pf: n((c) => +c.dataset.r <= 1), pi: n((c) => c.dataset.r === '2'), dv: n((c) => c.dataset.r === '3') };
$$('[data-stat]').forEach((el) => {
  const v = stats[el.dataset.stat]; if (v == null) return;
  const run = () => { if (rm) { el.textContent = v; return; } const t0 = performance.now(), f = (t) => { const k = Math.min(1, (t - t0) / 900); el.textContent = Math.round(v * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { run(); io.disconnect(); } }); io.observe(el); } else el.textContent = v;
});

/* project detail dialogs */
const INFO = {
  'RAJORA AI': { hl: ['Founder-led, established in 2025', 'Focus: AI infrastructure, secure automation, enterprise AI systems', 'Principles: governance, security, reliability, measurable outcomes'], stack: [] },
  'AION': { hl: ['Brings different large language models into one workspace', 'Model routing, conversation memory and retrieval', 'Agent workflows and persistent chat history'], stack: ['LangGraph', 'Multi-LLM routing', 'Retrieval'] },
  'AION Bot': { hl: ['Executes tasks through software tools and controlled workflows', 'Security boundaries and human approval where appropriate', 'Computer and mobile-device automation'], stack: ['Agents', 'Tool execution'] },
  'Tool Guide': { hl: ['Covers AI tools, frameworks, cloud, DevOps, databases, security and analytics', 'Built for students, developers, founders and engineering teams', 'Open-source and productivity software included'], stack: [] },
  'OpenLearnAI': { hl: ['Adaptive, personalized learning', 'Built around making learning more accessible', 'Web application, deployment infrastructure and database integration'], stack: ['RAG', 'Web app'] },
  'Wicker India': { hl: ['Connects local businesses and customers', 'Digital discovery and commerce infrastructure', 'Helps smaller businesses compete online'], stack: [] },
  'Rajora India': { hl: ['Digital services and technology designed around Indian users and businesses'], stack: [] },
  'FinServe2India': { hl: ['Makes financial information and digital services more accessible', 'Aims to support better-informed financial decisions'], stack: [] },
  'Connect': { hl: ['Posts with photos and video, likes and comments', 'Direct messages, 1:1 and group video calls', 'AI writing helper, AI moderation, AI-first support with human handoff', 'Email verification, password reset and an admin console'], stack: ['Node.js', 'MongoDB', 'WebSocket', 'WebRTC', 'LiveKit', 'Claude'] },
  'Revive OS': { hl: ['Lead prioritization and sales automation', 'WhatsApp and voice workflows', 'Decision intelligence and ROI tracking'], stack: ['AWS', 'WhatsApp', 'Voice'] },
  'HopeSense AI': { hl: ['Journaling and personal trend spotting', 'Privacy-conscious design with explainable insights', 'Non-medical: not a replacement for professional mental healthcare'], stack: [] },
  'Portal': { hl: ['A single gateway to the whole ecosystem', 'Public link is being confirmed'], stack: [] },
  'People OS-X': { hl: ['People operations and HR workflows', 'Workforce information and employee management', 'Organizational decision support'], stack: [] },
  'Vitality': { hl: ['Fitness tracking and nutrition management', 'Athletic performance', 'AI-assisted coaching'], stack: [] },
};
const dlg = h('dialog', { class: 'pd', 'aria-labelledby': 'pd-t' });
document.body.append(dlg);
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
function openProject(c) {
  const info = INFO[c.dataset.s] || { hl: [], stack: [] }, a = $('a', c), dom = [...c.classList].find((x) => x.startsWith('d-')) || '';
  dlg.replaceChildren(h('div', { class: 'pd-in ' + dom },
    h('button', { class: 'pd-x', 'aria-label': 'Close', onclick: () => dlg.close() }, '✕'), h('span', { class: 'st' }, $('.st', c).textContent),
    h('h3', { id: 'pd-t' }, $('h3', c).textContent), h('p', {}, $('p', c).textContent),
    info.hl.length ? h('ul', {}, ...info.hl.map((x) => h('li', {}, x))) : null,
    info.stack.length ? h('div', { class: 'tags' }, ...info.stack.map((x) => h('span', { class: 'tag' }, x))) : null,
    a ? h('a', { class: 'btn pri', href: a.getAttribute('href'), target: a.getAttribute('target') || null, rel: 'noopener' }, 'Open ' + $('h3', c).textContent + ' ↗') : h('p', { class: 'mono' }, 'No public link yet.')));
  dlg.showModal();
}
cards.forEach((c) => {
  const more = h('button', { class: 'more', type: 'button', 'aria-label': 'Details: ' + $('h3', c).textContent }, 'Details →'); c.append(more);
  more.addEventListener('click', (e) => { e.stopPropagation(); openProject(c); });
  c.addEventListener('click', (e) => { if (!e.target.closest('a')) openProject(c); });
  if (!rm) {
    c.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%'); c.style.transform = `perspective(800px) rotateX(${((.5 - y) * 6).toFixed(2)}deg) rotateY(${((x - .5) * 8).toFixed(2)}deg) translateY(-3px)`; });
    c.addEventListener('pointerleave', () => { c.style.transform = ''; });
  }
});

/* contact helpers */
async function copyMail() { try { await navigator.clipboard.writeText(MAIL); toast('Email copied'); } catch { toast(MAIL); } }
function saveVcf() {
  const v = ['BEGIN:VCARD', 'VERSION:3.0', 'FN:Er. Rajeev Rajora', 'N:Rajora;Rajeev;;Er.;', 'ORG:Rajora AI', 'TITLE:Founder & Principal Architect', 'EMAIL;TYPE=WORK:' + MAIL, 'URL:https://rajora.live/', 'END:VCARD'].join('\r\n');
  const url = URL.createObjectURL(new Blob([v], { type: 'text/vcard' })), a = h('a', { href: url, download: 'rajeev-rajora.vcf' });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); toast('Contact card downloaded');
}
const cm = $('#copymail'), vc = $('#vcf'); if (cm) cm.addEventListener('click', copyMail); if (vc) vc.addEventListener('click', saveVcf);

/* AI concierge (falls back to local answers when the API is offline or rate-limited) */
const KB = cards.map((c) => ({ name: $('h3', c).textContent, text: $('p', c).textContent, st: $('.st', c).textContent, words: new Set((($('h3', c).textContent + ' ' + $('p', c).textContent).toLowerCase().match(/[a-z0-9]{3,}/g)) || []) }));
const STOP = new Set('the and for what who how are you with this that about tell does can any have your from rajora'.split(' '));
function localAnswer(q) {
  const t = q.toLowerCase();
  if (/sign ?up|register|account|log ?in|join/.test(t)) return 'Creating an account is free: open Rajora Connect at /app/, enter your email, a username and a password, then verify your email.';
  if (/who|founder|rajeev|about (him|you)/.test(t)) return 'Er. Rajeev Rajora is the Founder & Principal Architect of Rajora AI (founded 2025, Bengaluru). He has a B.Tech in Biotechnology from NIT Arunachal Pradesh and a background in EdTech growth before moving into AI infrastructure.';
  if (/contact|email|reach|hire|work with/.test(t)) return 'Email ' + MAIL + ' or use the contact form at the bottom of this page.';
  if (/game|play/.test(t)) return 'There is a free game on this page called Defend the Core. Scroll to the Play section, no sign-up needed.';
  if (/live|status|pilot|develop|how many/.test(t)) return `There are ${stats.all} initiatives: ${stats.pf} published platforms, ${stats.pi} pilots and ${stats.dv} in development or concept stage.`;
  const q2 = (t.match(/[a-z0-9]{3,}/g) || []).filter((w) => !STOP.has(w));
  let best = null, bs = 0; for (const k of KB) { let s = 0; for (const w of q2) if (k.words.has(w)) s++; if (k.name.toLowerCase().split(/\W+/).some((w) => w.length > 2 && t.includes(w))) s += 3; if (s > bs) { bs = s; best = k; } }
  return best ? `${best.name} (${best.st}): ${best.text}` : 'I can answer questions about Rajora AI’s platforms, its founder, Rajora Connect, or how to get in touch. For anything else, email ' + MAIL + '.';
}
const hist = [], log = h('div', { class: 'ai-log', 'aria-live': 'polite' }), inp = h('input', { placeholder: 'Ask about Rajora AI…', maxlength: 300, autocomplete: 'off', 'aria-label': 'Your question' });
const chips = h('div', { class: 'ai-chips' }, ...['What is AION?', 'Which products are live?', 'Who is Rajeev?', 'How do I sign up?'].map((q) => h('button', { type: 'button', class: 'chipb', onclick: () => ask(q) }, q)));
const panel = h('section', { id: 'ai-panel', class: 'aip', hidden: true, role: 'dialog', 'aria-label': 'Rajora AI concierge' },
  h('header', {}, h('b', {}, '✨ Rajora AI concierge'), h('button', { class: 'pd-x', 'aria-label': 'Close concierge', onclick: () => setAI(false) }, '✕')), log, chips,
  h('form', { onsubmit: (e) => { e.preventDefault(); const q = inp.value.trim(); if (q) { inp.value = ''; ask(q); } } }, inp, h('button', { class: 'btn pri' }, 'Ask')));
const fab = h('button', { id: 'ai-fab', class: 'fab', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'ai-panel', onclick: () => setAI(panel.hidden) }, '✨ Ask AI');
document.body.append(panel, fab);
const say = (role, text) => { const m = h('div', { class: 'ai-m ' + role }, text); log.append(m); log.scrollTop = log.scrollHeight; return m; };
function setAI(open) {
  panel.hidden = !open; fab.setAttribute('aria-expanded', String(open));
  if (open) { if (!log.children.length) say('bot', 'Hi! I can tell you about Rajora AI’s platforms, its founder and how to join. What would you like to know?'); inp.focus(); }
}
async function ask(q) {
  setAI(true); say('user', q); hist.push({ role: 'user', content: q }); const typing = say('bot', '…'); let ans = '';
  try {
    const r = await fetch('/api/public/ask', { method: 'POST', headers: { 'content-type': 'application/json', 'x-rc': '1' }, body: JSON.stringify({ messages: hist.slice(-6) }) });
    if (r.ok) ans = ((await r.json()).text || '').trim();
  } catch {}
  if (!ans) ans = localAnswer(q);
  typing.textContent = ans; hist.push({ role: 'assistant', content: ans }); log.scrollTop = log.scrollHeight;
}

/* command palette (Ctrl/⌘ + K) */
const pal = h('dialog', { class: 'pal', 'aria-label': 'Command palette' }), pin = h('input', { placeholder: 'Type a command or search a project…', 'aria-label': 'Command search', autocomplete: 'off' }), pl = h('ul', { role: 'listbox' });
pal.append(pin, pl); document.body.append(pal);
const ACTIONS = [['Go to Atlas', goto('atlas')], ['Go to Directory', goto('directory')], ['Go to Rajora Connect', goto('connect')], ['Play Defend the Core', goto('play')], ['Go to Capabilities', goto('skills')], ['Go to Journey', goto('journey')], ['Go to Contact', goto('contact')],
  ['Ask the AI concierge', () => setAI(true)], ['Open Rajora Connect (sign up / log in)', () => { location.href = '/app/'; }], ['Toggle light / dark theme', () => tb && tb.click()], ['Copy email address', copyMail], ['Save contact card (.vcf)', saveVcf],
  ...cards.map((c) => ['Project: ' + $('h3', c).textContent, () => openProject(c)])];
let sel = 0, list = ACTIONS;
const paint = () => { const q = pin.value.toLowerCase().trim(); list = ACTIONS.filter((a) => a[0].toLowerCase().includes(q)); sel = Math.min(sel, Math.max(0, list.length - 1)); pl.replaceChildren(...list.map((a, i) => h('li', { class: i === sel ? 'on' : '', role: 'option', 'aria-selected': String(i === sel), onclick: () => run(i) }, a[0]))); const on = $('li.on', pl); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' }); };
const run = (i) => { const a = list[i]; if (!a) return; pal.close(); setTimeout(a[1], 30); };
const openPal = () => { pin.value = ''; sel = 0; paint(); if (!pal.open) pal.showModal(); pin.focus(); };
pin.addEventListener('input', () => { sel = 0; paint(); });
pin.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, list.length - 1); paint(); } else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); paint(); } else if (e.key === 'Enter') { e.preventDefault(); run(sel); } });
pal.addEventListener('click', (e) => { if (e.target === pal) pal.close(); });
addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.open ? pal.close() : openPal(); } else if (e.key === 'Escape' && !panel.hidden && !pal.open && !dlg.open) setAI(false); });
const kb = $('#kb'); if (kb) { kb.addEventListener('click', openPal); if (!/Mac|iPhone|iPad/.test(navigator.platform || '')) kb.textContent = 'Ctrl K'; }

/* live API status in the footer (hidden when the site is served without the API) */
const st = $('#status');
if (st) fetch('/healthz', { cache: 'no-store' }).then(async (r) => {
  if (r.status === 404) return; if (!r.ok) throw new Error('bad');
  const j = await r.json(); st.textContent = j.db ? '● All systems operational' : '● Degraded'; st.dataset.s = j.db ? 'ok' : 'warn'; st.hidden = false;
}).catch(() => { st.textContent = '● API unreachable'; st.dataset.s = 'bad'; st.hidden = false; });
if (window.__RC_TEST__) window.__landing = { localAnswer, stats };
})();
