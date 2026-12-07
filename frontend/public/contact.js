(() => {
const f = document.getElementById('cf');
if (!f) return;
f.addEventListener('submit', async (e) => {
  e.preventDefault();
  const d = new FormData(f), m = f.querySelector('.msg'), b = f.querySelector('button');
  if (d.get('website')) return;
  b.disabled = true; m.textContent = '';
  try {
    const r = await fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json', 'x-rc': '1' }, body: JSON.stringify({ name: d.get('name').trim(), email: d.get('email').trim(), message: d.get('message').trim(), website: d.get('website') }) });
    const j = await r.json().catch(() => ({}));
    m.textContent = r.ok ? 'Thanks! We will get back to you soon.' : (j.error || 'Could not send. Please email hello@rajora.live.');
    if (r.ok) f.reset();
  } catch { m.textContent = 'Network error. Please email hello@rajora.live.'; }
  b.disabled = false;
});
})();
