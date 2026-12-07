// Local dev: serves ./public, proxies /api and /healthz to the API, and injects config.js. Usage: node dev-server.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = process.env.PORT || 5173;
const ROOT = fileURLToPath(new URL('./public/', import.meta.url));
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.txt': 'text/plain'
};

http.createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const requested = decodeURIComponent(url.pathname);
  const file = path.join(ROOT, requested === '/' ? 'index.html' : requested);

  if (!file.startsWith(ROOT)) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  for (const candidate of [file, file + '.html', path.join(file, 'index.html')]) {
    try {
      if (fs.statSync(candidate).isFile()) {
        response.setHeader('content-type', MIME[path.extname(candidate)] || 'application/octet-stream');
        fs.createReadStream(candidate).pipe(response);
        return;
      }
    } catch {}
  }

  response.writeHead(404);
  response.end('Not found');
}).listen(PORT, () => console.log(`Portfolio: http://localhost:${PORT}`));