# Rajora Connect: Deployment Guide (all infrastructure)

Two supported paths. **Path A (managed)** is recommended: no servers to patch, free tiers to start. **Path B (self-host)** puts everything on one VPS with Docker.

## 0. What runs where

| Piece | Path A (managed) | Path B (VPS) | Purpose |
|---|---|---|---|
| Website, app, admin (static) | **Vercel** | Caddy | Landing page + game, `/app/`, `/admin/` |
| API + WebSocket | **Render** (Node) | Docker `api` | Auth, posts, DMs, support, admin, 1:1 call signaling |
| Database | **MongoDB Atlas** | Docker `mongo` | All data |
| Photos and video | **Cloudinary** | Cloudinary | Signed direct uploads |
| Email | **Resend** | Resend | Verification + password reset |
| AI | **Anthropic API** | Anthropic API | Writing helper, support bot, post flagging |
| Group calls | **LiveKit Cloud** | Docker `livekit` | Media server (SFU) for rooms |
| CI | GitHub Actions | GitHub Actions | Runs the test suites |

```
Browser ──https──► Vercel (static) ──/api/* rewrite──► Render API ──► MongoDB Atlas
   │                                                      ▲   ├──► Resend, Anthropic
   ├──wss (feed, DMs, presence, 1:1 call signaling)───────┘   └──► mints LiveKit tokens
   ├──signed upload──► Cloudinary
   └──wss/webrtc──► LiveKit (group calls)
```
The API is reached **through Vercel's rewrite**, so the session cookie is first-party and httpOnly. Only the WebSocket connects straight to Render.

Everything below has free tiers or trials to start; check each vendor's current pricing and limits before launch.

## 1. Accounts to create first
GitHub · MongoDB Atlas · Cloudinary · Anthropic · Resend · LiveKit Cloud · Render · Vercel · a domain name (strongly recommended, needed for email deliverability).
Keep a scratch file; you will collect these values (never commit them):

| Value | Comes from |
|---|---|
| `MONGODB_URI` | Atlas |
| `CLOUDINARY_CLOUD_NAME`, `_API_KEY`, `_API_SECRET` | Cloudinary |
| `ANTHROPIC_API_KEY` | Anthropic console |
| `RESEND_API_KEY`, `MAIL_FROM` | Resend |
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | LiveKit Cloud |

## 2. Path A: managed deployment

### Step 1. MongoDB Atlas
1. Create a project and a cluster (the free shared tier is fine to start).
2. **Database Access**: add a user with a strong password and "read and write to any database".
3. **Network Access**: allow access from `0.0.0.0/0` (Render free/starter instances have no fixed IP; the password is your protection, so make it long). Paid Render plans offer static outbound IPs you can allow-list instead.
4. **Connect > Drivers**: copy the connection string, put your password in, and add the database name: `mongodb+srv://USER:PASS@cluster.xxxxx.mongodb.net/rajora_connect`. This is `MONGODB_URI`.

### Step 2. Cloudinary
Dashboard shows **Cloud name** and **API key**; create/copy the **API secret** under API Keys. Optional hardening: Settings > Security, restrict allowed upload formats (the API already restricts to jpg, png, webp, gif, mp4, webm, mov).

### Step 3. Anthropic
Console > API keys > create a key. This powers the AI helper, support bot and post flagging. Without it the app still works; AI buttons show a friendly error and the support bot hands off to humans. Set a monthly spend limit in the console.

### Step 4. Resend (email)
1. Add and verify your sending domain (Domains > Add). Create the **DNS records Resend shows (SPF and DKIM)** at your DNS provider and wait until it says Verified.
2. Create an API key. Set `MAIL_FROM` to e.g. `Rajora Connect <no-reply@your-domain.com>` (the address must be on the verified domain).
3. Without `RESEND_API_KEY`, email is skipped and verification is **not required** (fine for demos, not for production).

### Step 5. LiveKit Cloud (group calls)
Create a project. Under Settings > Keys create an API key. Copy the **WebSocket URL** (`wss://YOUR-PROJECT.livekit.cloud`), **API key** and **API secret**.

### Step 6. Push to GitHub
```bash
cd rajora-connect-final
git init && git add . && git commit -m "Rajora Connect"
git branch -M main && git remote add origin git@github.com:YOU/rajora-connect.git && git push -u origin main
```
GitHub Actions (`.github/workflows/ci.yml`) will run the backend and frontend tests on every push.

### Step 7. Render (API)
1. Render > **New > Blueprint** > pick the repo. It reads `render.yaml` (root dir `backend`, health check `/healthz`).
2. Fill the prompted environment variables:

| Variable | Value |
|---|---|
| `MONGODB_URI` | from Step 1 |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | **your single admin login** (use a long password; changing it and redeploying updates the login) |
| `ORIGIN` | your final site URL, e.g. `https://your-site.com` (set the Vercel URL for now, update later) |
| `APP_URL` | same as `ORIGIN` (used in email links) |
| `RESEND_API_KEY`, `MAIL_FROM` | Step 4 |
| `CLOUDINARY_*` | Step 2 |
| `ANTHROPIC_API_KEY` | Step 3 |
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | Step 5 |
| `ICE_SERVERS` | optional TURN list for 1:1 calls (see Troubleshooting) |

3. Deploy. Open `https://YOUR-SERVICE.onrender.com/healthz`: it should show `{"ok":true,"db":true}`. Logs should say `Admin account ready`.
4. Use the **starter plan** (or higher) for production. Free instances sleep and drop WebSockets.

### Step 8. Vercel (website)
1. Edit `frontend/vercel.json`: replace `YOUR-SERVICE.onrender.com` in the rewrite with your Render host.
2. Vercel > **Add New Project** > import the repo > set **Root Directory** to `frontend`. Framework preset: Other (it uses `vercel.json`).
3. Environment variable: `WS_URL = wss://YOUR-SERVICE.onrender.com/ws`.
4. Deploy. Add your custom domain under Settings > Domains and follow the DNS instructions.

### Step 9. Final wiring
1. In Render set `ORIGIN` and `APP_URL` to the **final** site URL (with your custom domain if you use one) and redeploy. A wrong `ORIGIN` makes WebSockets fail with a close code of 4403.
2. If you give the API its own domain (e.g. `api.your-site.com`): change the rewrite destination in `vercel.json`, `WS_URL`, and replace `wss://*.onrender.com` in the CSP `connect-src`.
3. If you use LiveKit on a custom domain, add it to `connect-src` as well.

### Step 10. Go-live checklist
- [ ] `/` loads, the atlas animates, **the game plays**, the contact form sends (check it in the admin Inquiries tab).
- [ ] Sign up at `/app/`: the verification email arrives (check spam), the link verifies you.
- [ ] Before verifying, posting is blocked with a clear message; after, it works.
- [ ] Upload a photo and a short video; both appear in the feed.
- [ ] Click **Improve** on a draft (AI works).
- [ ] "Forgot password?" email arrives; the reset works and signs out other sessions.
- [ ] Two browsers: DM, 1:1 video call, and a **group room** with 3 people.
- [ ] `/admin/`: log in with `ADMIN_EMAIL`; stats load; suspend a test user (they are kicked live); reply to a support chat.
- [ ] Privacy and Terms pages reviewed by a lawyer.

## 3. Path B: self-host on one VPS
Needs a Linux VPS (2 vCPU / 2 GB RAM minimum, more for busy group calls) with Docker, and two DNS A records: `example.com` and `lk.example.com` pointing at the server.

```bash
# 1. firewall: allow 22, 80, 443/tcp, 7881/tcp, 50000-50100/udp
# 2. get the code on the server, then:
cd rajora-connect-final/infra/selfhost
cp .env.example .env && nano .env            # fill every value (use long random secrets)
cd ../../frontend && WS_URL=wss://example.com/ws node build.mjs && cd ../infra/selfhost
docker compose up -d --build
docker compose logs -f api                   # expect "Admin account ready"
```
Caddy obtains HTTPS certificates automatically. Mongo is not exposed publicly; it uses a root password and a persistent volume. Updating: `git pull && docker compose up -d --build`.
**Back up the `mongo` volume** (`docker exec <mongo> mongodump --archive --gzip > backup.gz` from cron, copied off-server).
This path is provided as a working template; test it on a staging server before relying on it.

## 4. Operations
- **Monitoring**: point an uptime monitor (UptimeRobot, Better Stack) at `/healthz`. Watch Render logs for `mail failed`, `ws` and 5xx.
- **Backups**: Atlas free tier has no automated backups; upgrade or schedule `mongodump`. Cloudinary keeps your media.
- **Secrets**: rotate `JWT_SECRET` (signs everyone out), `ADMIN_PASSWORD`, API keys on a schedule or after any leak. Never commit `.env`.
- **Scaling**: presence and 1:1 call signaling live in API memory, so run **one API instance**. To scale out, add Redis pub/sub for presence and WebSocket fan-out. Group calls already scale on LiveKit.
- **Costs**: set spend limits on Anthropic, Cloudinary and LiveKit. Rate limits already cap AI to 40 calls/hour/user.
- **Abuse**: AI flags harmful posts into the admin queue; suspensions disconnect users instantly. For heavy traffic add CAPTCHA on signup and the contact form.
- **Security headers**: set in `vercel.json` (or `Caddyfile`); keep the CSP in sync if you add new third-party hosts.

## 5. Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| Sign-in loops or "Please sign in" | Rewrite destination in `vercel.json` wrong, or cookies blocked; check the `/api/me` request in DevTools |
| WebSocket closes with 4403 | `ORIGIN` does not match your site URL exactly (scheme + host, no trailing slash) |
| "Reconnecting…" forever | `WS_URL` wrong, or Render free instance asleep; use `wss://` and the `/ws` path |
| No emails | `RESEND_API_KEY` missing, domain not verified, or `MAIL_FROM` not on the verified domain; check Render logs |
| "Please verify your email first" | Expected until the link is clicked; use Resend email on the sidebar banner, or admin > Users > Mark verified |
| Upload fails | Cloudinary vars missing (API returns 503) or file too big (10 MB images, 100 MB video) |
| Images/videos blocked | CSP: custom Cloudinary domains must be added to `img-src` / `media-src` |
| AI buttons error | `ANTHROPIC_API_KEY` missing or spend limit hit |
| Group calls "not configured" | `LIVEKIT_*` not set on the API; group join fails: add LiveKit host to CSP `connect-src` |
| 1:1 calls fail on some networks | Add a TURN server to `ICE_SERVERS` (Cloudflare Calls TURN, Metered, Twilio, or coturn) |
| Camera/mic blocked | Needs HTTPS (or localhost) and browser permission |
| `E11000 duplicate key` in logs | Email or username already registered (handled as a 409 in the UI) |

## 6. Environment variable reference
See `backend/.env.example` for every variable with comments. Frontend needs only `WS_URL` (Vercel) at build time.

## 7. What has and has not been tested
**Automated and passing**: backend end-to-end suite (auth, CSRF header, roles, posts/likes/comments, DMs, call signaling relay, support handoff, admin actions, suspension, **email verification gate, password reset with session invalidation, LiveKit token validated by LiveKit's own SDK verifier**), game logic with two bots, and a jsdom UI smoke test of the app and admin screens.
**Not tested here (needs your accounts or real devices)**: real MongoDB Atlas, Cloudinary uploads, Anthropic and Resend delivery, camera/mic and LiveKit media in a real browser, the Vercel-to-Render cookie flow, and the Docker self-host stack.
