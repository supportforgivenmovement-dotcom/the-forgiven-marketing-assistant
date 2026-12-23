# THE FORGIVEN Marketing Assistant

A lightweight web dashboard for planning and generating faith-centered marketing content for THE FORGIVEN.

## Stack
- React + Vite
- Netlify hosting/functions
- Supabase (optional database)
- AI provider configured server-side (never expose API keys in browser)
- Upload-Post adapter for social publishing

## Current status
Starter scaffold. AI generation, approval workflow, and publishing require provider credentials and server integration. No secrets should be committed to GitHub.

## Local setup
1. Install Node.js 20+
2. Run `npm install`
3. Copy `.env.example` to `.env` and fill in server-side credentials
4. Run `npm run dev`

## Deploy
Connect this repository to Netlify and set the environment variables in Netlify Site configuration. Build command: `npm run build`. Publish directory: `dist`.

## Environment variables
See `.env.example`. Never commit `.env`.
