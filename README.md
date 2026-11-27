# AI YYY — Starter website

This is a starter project for a simple AI chat website.

## Run it on a computer
1. Install Node.js 18 or newer.
2. Copy `.env.example` to `.env`.
3. Put your Gemini API key in `.env` as `GEMINI_API_KEY=...`.
4. Run `npm start`.
5. Open `http://localhost:3000`.

## Important security notes
- Never put the API key in `public/` files or browser JavaScript.
- Never upload `.env` to GitHub or share it.
- Set `GEMINI_API_KEY` and `GEMINI_MODEL` as private environment variables on your hosting provider.
- Free hosting and free API quotas can change. API usage beyond any free quota may cost money.

## Before public launch
Add rate limits, abuse protection, privacy policy, and usage limits. This starter is not yet a production-ready paid service.
