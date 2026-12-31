# Arcana

AI Tarot Companion — MVP starter.

## Stack
- Next.js 14 / React 18 / TypeScript
- Netlify deployment
- Server-side tarot draw API
- AI provider integration will be configured through server environment variables

## Local development
```bash
npm install
npm run dev
```

## Environment
Copy `.env.example` to `.env.local` when configuring integrations.

- `AI_BASE_URL`
- `AI_API_KEY`
- `AI_MODEL`
- `DATABASE_URL` (reserved for persistence phase)

## Deploy
Connect this repository to Netlify. Build command: `npm run build`.
Do not expose `AI_API_KEY` through a `NEXT_PUBLIC_*` variable.

The current MVP includes the responsive landing experience and server-side three-card draw. Persistence, AI interpretation, authentication, and production hardening remain follow-up milestones.
