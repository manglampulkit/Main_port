# Rajora Connect: Deployment Guide (managed infrastructure)

Deploy the website to Vercel.

## 0. What runs where

| Piece | Path A (managed) | Purpose |
|---|---|---|
| Website, app, admin (static) | **Vercel** | Landing page + game, `/app/`, `/admin/` |

```
Browser ──https──► Vercel (static)
```

Everything below has free tiers or trials to start; check each vendor's current pricing and limits before launch.

## 1. Accounts to create first
GitHub · Vercel · a domain name (strongly recommended, needed for email deliverability).
Keep a scratch file; you will collect these values (never commit them):

| Value | Comes from |
|---|---|
| `MAIL_FROM` | Resend |

## 2. Deployment

### Step 1. Deploy the website to Vercel

1. Import the repository and set the project root to `frontend`.
2. Set:

```text
SITE_URL=https://your-vercel-domain.vercel.app
```

3. In `frontend/vercel.json`, replace `YOUR-SERVICE.onrender.com` with the Render hostname.
4. Deploy.

## Local development

Copy `backend/.env.example` to `backend/.env`, update it, and run:

```bash
npm run setup
npm run dev
```

Open `http://localhost:5173`.

## 3. Troubleshooting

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

## 4. Environment variable reference
See `backend/.env.example` for every variable with comments. Frontend needs only `WS_URL` (Vercel) at build time.

## 5. What has and has not been tested
**Automated and passing**: backend end-to-end suite (auth, CSRF header, roles, posts/likes/comments, DMs, call signaling relay, support handoff, admin actions, suspension, **email verification gate, password reset with session invalidation, LiveKit token validated by LiveKit's own SDK verifier**), game logic with two bots, and a jsdom UI smoke test of the app and admin screens.
**Not tested here (needs your accounts or real devices)**: real MongoDB Atlas, Cloudinary uploads, Anthropic and Resend delivery, camera/mic and LiveKit media in a real browser, the Vercel-to-Render cookie flow, and the Docker self-host stack.

# Deploy the Portfolio

This project is static. There is no database or backend.

## Vercel

1. Import the repository.
2. Set the root directory to `frontend`.
3. Deploy.

Vercel configuration is read from `frontend/vercel.json`.

## Local preview

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.
