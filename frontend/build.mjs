// Vercel build step: writes public/config.js and fills __SITE_URL__ placeholders (canonical, og:image, sitemap).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const ws = process.env.WS_URL;
if (!ws || !/^wss?:\/\//.test(ws)) { console.error('Set WS_URL (e.g. wss://YOUR-SERVICE.onrender.com/ws) in Vercel > Settings > Environment Variables.'); process.exit(1); }
const dir = new URL('./public/', import.meta.url);
writeFileSync(new URL('config.js', dir), `window.RC=${JSON.stringify({ ws })};\n`);
const site = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : '')).replace(/\/$/, '');
if (process.env.VERCEL || process.env.CI || process.env.RC_BUILD) for (const f of ['index.html', 'privacy.html', 'terms.html', 'sitemap.xml', 'robots.txt']) { if (existsSync(new URL(f, dir))) writeFileSync(new URL(f, dir), readFileSync(new URL(f, dir), 'utf8').replaceAll('__SITE_URL__', site)); }
console.log('public/config.js written; site url:', site || '(not set: set SITE_URL for absolute canonical and og:image links)');
