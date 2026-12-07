// Local dev: serves ./public, proxies /api and /healthz to the API, and injects config.js. Usage: node dev-server.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const API = process.env.API || 'http://localhost:3000', PORT = process.env.PORT || 5173, ROOT = fileURLToPath(new URL('./public/', import.meta.url));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain' };
http.createServer((q, s) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname.startsWith('/api/') || u.pathname === '/healthz') {
    const p = http.request(API + u.pathname + u.search, { method: q.method, headers: { ...q.headers, host: new URL(API).host } }, (r) => { s.writeHead(r.statusCode, r.headers); r.pipe(s); });
    p.on('error', () => { s.writeHead(502); s.end('API unreachable'); }); return q.pipe(p);
  }
  if (u.pathname === '/config.js') { s.setHeader('content-type', 'text/javascript'); return s.end(`window.RC=${JSON.stringify({ ws: API.replace(/^http/, 'ws') + '/ws' })};`); }
  const f = path.join(ROOT, decodeURIComponent(u.pathname));
  if (!f.startsWith(ROOT)) { s.writeHead(403); return s.end(); }
  for (const c of [f, f + '.html', path.join(f, 'index.html')]) {
    try { if (fs.statSync(c).isFile()) { s.setHeader('content-type', MIME[path.extname(c)] || 'application/octet-stream'); return fs.createReadStream(c).pipe(s); } } catch {}
  }
  s.writeHead(404); s.end('Not found');
}).listen(PORT, () => console.log(`Dev site: http://localhost:${PORT}  (API ${API})`));
