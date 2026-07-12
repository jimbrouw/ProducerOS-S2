# ProducerOS

A producer workspace that turns a guest name into an approved briefing, publishes it to Notion,
and remembers everything for next time. See `PRODUCEROS_V1_BUILD_PROMPT.md` for the full spec
and `BUILD_TASKS.md` for the build sequence.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — production build
- `npm run lint` — ESLint
- `npm run format` — Prettier write

## Folder structure

- `/app` — Next.js App Router routes
- `/lib/adapters` — ingest/delivery/data-feed adapter implementations
- `/lib/skills` — AI skill implementations
- `/lib/db` — database access layer
- `/prompts` — versioned prompt files
- `/tests` — test suites

## Environment variables

Copy `.env.example` to `.env` and fill in Supabase, Anthropic, Notion, and Apify credentials.
