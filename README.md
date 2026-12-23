# THE FORGIVEN Marketing Assistant

A Netlify + React dashboard for daily Bible-teaching content generation, a persistent Neon archive, approvals, and performance reporting.

## Free-first architecture

- Gemini API: generates six distinct Bible teaching concepts per batch.
- Neon Postgres: stores generations, lessons, approvals, publication events, and daily metrics.
- Netlify Functions: private server-side API routes.
- No Upload-Post dependency. No OpenAI API dependency.
- Personal Facebook profile publishing is manual. Native Page/Instagram/TikTok publishing is intentionally not advertised as active until each platform's own app credentials, permissions, and media-hosting requirements are configured and tested.

## Netlify environment variables

Set these in Netlify **Site configuration → Environment variables**:

| Key | Purpose |
| --- | --- |
| `ADMIN_TOKEN` | Private dashboard access token. Use a long random value. |
| `GEMINI_API_KEY` | Gemini API key. |
| `GEMINI_MODEL` | Optional model name; defaults to `gemini-2.5-flash`. |
| `DATABASE_URL` | Neon pooled connection string for the `marketing-assistant-dev` branch. |

Do not prefix server-side variables with `VITE_`. Never commit secrets to GitHub.

## Neon database

The app expects `content_generations`, `content_ideas`, `content_publications`, `content_metrics_daily`, and `content_generation_events`. The development branch is `marketing-assistant-dev`; keep production isolated until the app has been tested.

## API routes

- `POST /api/generate` — generate and archive six original teachings, checking the prior archive before generation.
- `GET /api/content` — retrieve the archive.
- `PATCH /api/content` — approve, reject, or archive an idea.
- `GET /api/analytics` — aggregate totals, platform performance, top content, and publication history.
- `POST /api/publish` — records a manual personal-Facebook share; automated third-party publishing is not enabled.

All routes require the `x-admin-token` header.

## Deployment checklist

1. Add the four environment variables above in Netlify.
2. Confirm the Netlify site builds from the repository's `main` branch with `npm run build`.
3. Open the dashboard and enter `ADMIN_TOKEN`.
4. Generate a batch of six and verify it appears after refreshing.
5. Approve/reject a test lesson and verify the status persists.
6. Check analytics. Counts remain zero for social performance until metrics ingestion is connected.
7. Configure Meta and TikTok native developer apps and public media storage before enabling automated publishing.

## Analytics honesty

The dashboard reports values actually stored in Neon. It does not fabricate views, reach, clicks, or engagement. The current implementation stores publication records and exposes analytics aggregation; platform analytics ingestion and scheduled native publishing still require the relevant platform credentials, review, and integration work.
