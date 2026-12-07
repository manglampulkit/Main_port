# Rajora Connect: final project

Landing site with a playable game, plus a full social workspace: accounts with **email verification and password reset**, feed with **photo/video uploads**, likes and comments, **AI** helper and moderation, DMs, **1:1 and group video calls**, **AI-first support chat with human handoff**, and an **admin console**.

```
backend/    Node 22 + Express + WebSocket + Mongoose API  (deploy to Render)   [tests: npm test]
frontend/   static site: landing + game, /app/, /admin/   (deploy to Vercel)   [tests: npm test]
infra/      selfhost/ docker-compose + Caddy + LiveKit    (single-VPS option)
render.yaml Render blueprint · .github/workflows/ci.yml · DEPLOYMENT.md
```
**Start with `DEPLOYMENT.md`.**

## Run locally
```bash
# terminal 1: API (needs a MongoDB, e.g. docker run -p 27017:27017 mongo:7)
cd backend && npm install
MONGODB_URI=mongodb://127.0.0.1:27017/rajora_connect ADMIN_EMAIL=me@example.com ADMIN_PASSWORD=change-me-now npm start
# terminal 2: website (serves ./public, proxies /api to the API)
cd frontend && npm install && npm run dev      # http://localhost:5173
```
Without `RESEND_API_KEY`, verification is skipped locally. Without Cloudinary/Anthropic/LiveKit keys, uploads, AI and group calls show "not configured".

## Tests
`cd backend && npm test` (needs `MONGODB_URI`) · `cd frontend && npm install && npm test`
