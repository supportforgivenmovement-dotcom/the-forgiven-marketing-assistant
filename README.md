# THE FORGIVEN Marketing Assistant

A Netlify + React dashboard for daily Bible-teaching content generation, a persistent Neon archive, approvals, analytics, and a browser-based vertical Video Studio.

## Free-first architecture

- Gemini API: generates six distinct Bible teaching concepts per batch.
- Neon Postgres: stores generations, lessons, approvals, publication events, and daily metrics.
- Netlify Functions: private server-side API routes.
- No Upload-Post dependency. No OpenAI API dependency.
- Personal Facebook profile publishing is manual. Native Page/Instagram/TikTok publishing requires platform credentials, permissions, and media hosting before it can be enabled.

## Netlify environment variables

Set these in Netlify Site configuration → Environment variables:

| Key | Purpose |
| --- | --- |
| ADMIN_TOKEN | Private dashboard access token. Use a long random value. |
| GEMINI_API_KEY | Gemini API key. |
| GEMINI_MODEL | Optional model name; current code defaults to gemini-3.5-flash-lite. |
| DATABASE_URL | Neon pooled connection string for the marketing-assistant-dev branch. |

Do not prefix server-side variables with VITE_. Never commit secrets to GitHub.

## Video Studio

The dashboard includes a Video Studio tab for approved/draft teaching ideas. It requests Gemini text-to-speech narration and renders a vertical 1080×1920 9:16 motion-graphics video in the browser for download. Browser output currently uses WebM; it is not a photorealistic AI video generator or an MP4 export pipeline.

## Neon database

The app expects content_generations, content_ideas, content_publications, content_metrics_daily, and content_generation_events. Keep production isolated until the app has been tested.

## API routes

- POST /api/generate — generate and archive six original teachings.
- GET /api/content — retrieve the archive.
- PATCH /api/content — approve, reject, or archive an idea.
- GET /api/analytics — aggregate stored totals, platform performance, top content, and publication history.
- POST /api/publish — records a manual personal-Facebook share; automated third-party publishing is not enabled.

All routes require the x-admin-token header.

## Analytics honesty

The dashboard reports values actually stored in Neon. It does not fabricate views, reach, clicks, or engagement. Platform analytics ingestion and scheduled native publishing still require the relevant platform credentials and integrations.
