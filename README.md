# THE FORGIVEN Marketing Assistant

Marketing campaign generation, draft approval, and text social publishing/scheduling.

## Features
- Campaign and multi-post generation via Google Gemini API (free usage tier subject to Google's limits)
- THE FORGIVEN brand voice and website CTA baked into prompt
- Draft approval workflow
- Publish or queue approved text posts through Upload-Post
- Secrets are server-side; never place API keys in frontend files

## Required integrations
1. Google AI Studio: create a Gemini API key and add GEMINI_API_KEY to Netlify. API usage may be free within Google's current free-tier limits.
2. Upload-Post: connect target social accounts, create an API key and profile name, then add UPLOAD_POST_API_KEY and UPLOAD_POST_PROFILE to Netlify. Upload-Post documents a 10-free-upload/month starter allowance; check current terms/plan.
3. Netlify: import this GitHub repo. Build command npm run build; publish directory dist.

## Publishing limitation
Upload-Post's text endpoint supports Facebook, X, LinkedIn, Threads, Bluesky and other text platforms, but not Instagram text-only posts. Instagram needs photo/video publishing and media assets. Text publishing sends the brand website link.

Add secrets in Netlify dashboard, not GitHub.
