# Producer OS

YouTube-first creative performance intelligence for strategists, producers, and content operations
teams. Producer OS surfaces channel-relative outliers, makes the evidence inspectable, and turns
successful creative mechanisms into original production drafts. The rule is simple: copy the
structure, never the content.

The current build is a local, evidence-labelled YouTube Analyzer workstation. It includes:

- a channel strategy profile and five content-game choices;
- seven-brick analysis for Signals and original-draft receipts;
- a format-aware Performance workspace with retention interpolation, brick diagnoses, and sponsor-transition markers;
- a Recent Research workspace and source registry that separates permitted research from YouTube analytics;
- official YouTube Data API source intake and refresh when `YOUTUBE_DATA_API_KEY` is configured, plus an explicit `demo` source;
- channel-format median outlier scoring with cohort, sample-size, age, uncertainty, and evidence receipts;
- owned-channel Analytics, single-video retention, delayed Reporting jobs, seven-brick review records, versioned draft receipts, audit events, export, disconnect, and deletion routes.

The default source is explicit demo evidence. Live YouTube ingestion and private performance require
server-only Google configuration and an authorised channel. Local persistence is single-owner filesystem
storage under `.producer-os/`; the selected multi-user target is Convex + Vercel, but the adapter remains gated
until authenticated Convex functions, retention, isolation, and deployment settings are verified. Public transcript scraping remains
blocked permanently. YouTube itself must be accessed through official APIs; no crawler is permitted to
access YouTube pages, captions, comments, or Studio.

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
- `npm run test:creative` — verifies the retention interpolation, shift-detection, OAuth state, and Analytics parsing rules
- `npm run test:analyzer` — verifies seven-brick, outlier, missing-evidence, and original-draft contracts
- `npm run test:secrets` — verifies local secret ignores and placeholder-only tracked examples
- `npm run test:deployment` — verifies the provider-neutral managed-storage and retention gate
- `npm run build -- --webpack` — reliable production-build verification in this environment
- `npm run format` — Prettier write

## Folder structure

- `/app` — Next.js App Router routes
- `/lib/brand.ts` — single source for the provisional product name and descriptors
- `/app/dashboard.tsx` — producer-facing Signals, Strategy, Drafts, Performance, and Research workspaces
- `/lib/creative-intelligence.ts` — typed fixtures and reusable creative-analysis rules
- `/lib/data-contracts.ts` — evidence, source, performance, analysis, draft, and audit contracts
- `/lib/local-store.ts` — local single-owner JSON persistence without token material
- `/lib/youtube-signals.ts` — official public source adapter and channel-format scoring
- `/lib/youtube-performance.ts` — owned Analytics and retention adapters
- `/lib/youtube-reporting.ts` — delayed Reporting job lifecycle and CSV ingestion
- `/lib/draft-generator.ts` — topic-driven original draft direction generator with source-copy guardrails
- `/lib/source-coverage.ts` — preserves blocked, unavailable, error, partial, live, and demo source states
- `/lib/reach-csv.ts` — parses official Reach Basic `video_thumbnail_impressions` and CTR fields
- `/scripts/verify-creative-intelligence.mjs` — executable analysis checks
- `/scripts/verify-secret-handling.mjs` — security gate checks
- [EXTERNAL_DATA_HANDOFF.md](EXTERNAL_DATA_HANDOFF.md) — production adapter, policy, and credential requirements
- [convex/schema.ts](convex/schema.ts) and [convex/workspace.ts](convex/workspace.ts) — multi-user Convex schema and workspace functions
- [lib/convex-store.ts](lib/convex-store.ts) — server-side Convex adapter boundary (kept behind the deployment gate until verified)

## Environment variables

Copy `.env.example` to `.env.local` when wiring live adapters. The safe template contains no
credentials. Keep every value server-only; never add a `NEXT_PUBLIC_` prefix.

`YOUTUBE_DATA_API_KEY` enables public channel/video ingestion. `YOUTUBE_REACH_REPORT_TYPE_ID` is
optional and must be set only after selecting an approved report type from the official
`reportTypes.list` API; the app refuses to guess one.

## Demo API contracts

The app exposes no-store routes with explicit live/demo/partial/delayed/unavailable/blocked/error receipts:

- `/api/signals`
- `/api/signals/sources` (GET/POST)
- `/api/signals/sources/:id/refresh` (POST)
- `/api/performance?videoId=demo-editing`
- `/api/performance/live`
- `/api/performance/retention?videoId=...`
- `/api/performance/reach`, `/api/performance/reach/report-types`, and `/api/performance/reach/:id`
- `/api/analysis` and `/api/analysis/:id`
- `/api/evidence/transcript` (producer-supplied evidence)
- `/api/evidence/captions` (owned-channel captions only; requires the approved `youtube.force-ssl` scope)
- `/api/drafts` and `/api/drafts/:id`
- `/api/source-registry`
- `/api/integrations/youtube/status`
- `/api/integrations/youtube/disconnect`
- `/api/integrations/youtube/export`
- `/api/integrations/youtube/data` (DELETE)
- `/api/integrations/youtube/deployment` (GET; non-secret deployment gate receipt)

### Connecting an owned YouTube channel

ProducerOS now includes a server-side OAuth consent route for a single-owner local deployment.
Copy `.env.example` to `.env.local`, fill the four Google values, restart the app, and use
**Connect YouTube** in Signals. The callback verifies an HTTP-only state cookie and saves the
refresh token in encrypted local storage (`.producer-os/`, ignored by Git). It never returns a
token to the browser.

When a channel is connected, `GET /api/performance` requests the owned 28-day Analytics contract and
the Performance workspace labels it `Owned live`. A failed live request returns an error; it never falls
back silently to fixture data. Retention is a separate one-video query. Reporting jobs remain `delayed`
until the official report arrives, which can take up to 24–48 hours depending on the report.

Disconnect revokes the refresh token before removing the encrypted local record. The status receipt
retains only the disconnected channel identity, scopes, and timestamps; token material is removed.
Export excludes all token material, and provider error payloads are redacted before they enter
audit/export responses.
Deletion clears local analyzer records while retaining a minimal deletion audit receipt.
