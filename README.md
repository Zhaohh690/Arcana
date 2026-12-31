# Arcana

AI Tarot Companion — MVP.\n\nThe web interface supports Simplified Chinese and English, remembers the visitor's language choice in the browser, and asks the AI to respond in the selected language.

## Stack
- Next.js 14 / React 18 / TypeScript
- Netlify deployment
- Server-side cryptographically random three-card draw
- Tianjiyun OpenAI-compatible AI gateway
- Neon PostgreSQL via `@neondatabase/serverless`

## Local development
```bash
npm install
cp .env.example .env.local
npm run dev
```

## Environment
Configure these as server-side environment variables in Netlify (never use a `NEXT_PUBLIC_*` prefix for secrets):

- `AI_BASE_URL=https://ai.tianjiyun.org/v1`
- `AI_API_KEY`
- `AI_MODEL`
- `AI_TIMEOUT_SECONDS=45`
- `DATABASE_URL` — Neon PostgreSQL connection string

The app can still draw cards when AI or database settings are absent. AI interpretation and saved history become available after their respective environment variables are configured.

## Database setup
1. Create a Neon PostgreSQL database.
2. Run the SQL in `drizzle/0001_initial.sql` against that database (Neon SQL Editor is sufficient for the MVP).
3. Add the database connection string as `DATABASE_URL` in Netlify environment variables.
4. Redeploy the site.

The app creates an anonymous, random owner token in an HttpOnly, SameSite=Lax cookie. Only its SHA-256 hash is stored with a reading. Reading history and individual reading lookups are scoped to that token. Clearing browser cookies means the anonymous history cannot be recovered.

## API
- `GET /api/v1/health` — service and configuration status
- `GET /api/v1/tarot/cards` — card catalogue
- `POST /api/v1/readings` — draw three unique cards, request an AI interpretation, and save the reading when the database is configured
- `GET /api/v1/readings` — list the current anonymous owner's latest 50 readings
- `GET /api/v1/readings/[id]` — retrieve one owned reading and its follow-up records
- `POST /api/v1/readings/[id]/followups` — ask a follow-up using the original fixed cards and recent conversation context; the question and answer are saved to the reading. Follow-ups are capped at 8 per reading and 20 per anonymous owner per hour. Requests are capped at 8 per reading and 20 per anonymous owner per hour

## Deploy
Connect this repository to Netlify. Build command: `npm run build`. Do not configure a static publish directory; let Netlify's Next.js adapter handle the build output.

Tarot is provided for reflection and entertainment, not as medical, legal, financial, or other professional advice.


Personal reading history, reading details, follow-up responses, and daily-card responses are marked `Cache-Control: private, no-store` to prevent shared caching of visitor-specific data.
