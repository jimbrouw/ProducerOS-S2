# ProducerOS YouTube Analyzer — Master Brief

**Status:** Current source of truth for the YouTube analyzer scope and proof boundary  
**Date:** 2026-07-17  
**Product:** ProducerOS / YouTube-first creative performance intelligence

## 1. Purpose and authority

This brief defines the dedicated YouTube Analyzer inside ProducerOS. It covers the unified workflow for:

- public YouTube signals and channel-relative outliers;
- authorised performance data for an owned YouTube channel;
- seven-brick creative analysis;
- original production directions and draft receipts.

It does not replace the broader ProducerOS podcast, Notion, race-data, or guest-briefing documents. Those workflows remain governed by their existing briefs. Where older planning material conflicts with this document, this document governs the YouTube Analyzer only.

Current repository context is recorded in [README.md](README.md), [EXTERNAL_DATA_HANDOFF.md](EXTERNAL_DATA_HANDOFF.md), and [status.md](status.md). The implementation baseline is the existing Next.js App Router application, not the older Python/FastAPI concept.

Latest verification on 2026-07-17 exercised the expired-token refresh path: the encrypted token was
refreshed server-side, owned Analytics returned a live receipt, and the single-video retention route
returned live supplied points. The producer then confirmed credential rotation and approved the
combined Reporting API job, which is scheduled and delayed pending its first report. Caption access is
implemented through the official owned-channel adapter and requires one reauthorization for the new
`youtube.force-ssl` scope. Multi-user deployment is targeted at Convex + Vercel. A dedicated Convex
project and adapter configuration now exist; authenticated function deployment and runtime
verification remain before the managed path can be enabled.

## 2. Product promise

ProducerOS gives strategists, producers, and content-operations teams a working performance desk for deciding what to study and what to test next.

The product turns evidence into a production decision:

```text
Add a source
  -> collect permitted video evidence
  -> compare a video with its own channel or format baseline
  -> inspect owned-channel performance where authorised
  -> diagnose the seven creative bricks
  -> choose what to hold, change, or test
  -> produce an original direction with an evidence receipt
```

The product is an analyst and producer workstation, not an autonomous growth engine. It must make the source, age, authorisation, coverage, and uncertainty visible beside every consequential conclusion.

## 3. Audience and language

Primary users are creative strategists, producers, content operations managers, and channel owners. The interface should feel like a gritty performance-analysis control room: ranked signals, evidence, diagnoses, test decisions, and receipts.

Use producer vocabulary such as **signal desk**, **watchlist**, **outlier**, **brick**, **diagnosis**, **test**, **draft direction**, **source receipt**, and **coverage**. Avoid generic AI-chat, fake-growth, or startup-dashboard language.

The governing originality rule is:

> Copy the structure, never the content.

The system may identify mechanisms, sequencing, tension, proof placement, and format choices. It must not reproduce another creator's wording, footage, music, examples, thumbnail expression, or brand expression.

## 4. Analyzer surfaces

### Signals

The Signals workspace accepts a channel or creator source, assigns it to a watchlist, retrieves permitted public metadata/statistics, and ranks candidate outliers relative to an appropriate channel or format baseline.

An outlier score is evidence of relative performance, not a prediction of future performance. The UI must show the baseline, comparison cohort, sample size, data age, and any unavailable fields.

### Performance

The Performance workspace is for a channel connected through server-side Google OAuth. It may show views, watch time, average view duration, average view percentage, retention, impressions, and CTR only when the relevant authorised source supplies them.

Performance data must remain private to the authorising channel. It must never be merged with unrelated content owners or presented as public research evidence.

### Seven-brick analysis

The analyzer breaks a selected video or producer observation into seven reusable creative bricks. The current fixture model uses:

1. Hook
2. Promise
3. Tension
4. Structure
5. Value
6. Key visuals
7. Payoff

Each brick needs an observation, a reusable mechanism, a decision (`Hold`, `Change`, or `Test`), and an originality guardrail. A brick diagnosis is an inspectable interpretation, not a claim that the source creator's intent is known.

### Drafts

Drafts reassemble a mechanism around a new topic, product, offer, or audience. A draft receipt records the source mechanism, held/changed/tested bricks, evidence used, and the originality guardrail. Draft generation remains producer-controlled and must not silently save or publish external content.

## 5. Evidence and coverage contract

Every live, imported, or fixture result must carry an evidence receipt. The target receipt shape is:

```ts
type EvidenceReceipt = {
  mode: "live" | "demo";
  source: string;
  retrievedAt: string;
  coverage: "live" | "demo" | "partial" | "delayed" | "unavailable" | "blocked" | "error";
  authorisation: "public" | "owned-channel" | "manual-import" | "none";
  dataAge?: string;
  note: string;
};
```

The runtime now carries this receipt shape through the source, performance, retention, reach, analysis, and draft contracts. A receipt still describes coverage; it does not turn a delayed, blocked, or demo result into a live claim.

Required behaviour:

- `live` means the displayed value came from an enabled official adapter or reviewed import.
- `demo` means representative fixture data; it is not channel data.
- `partial` means some requested fields are available and others are not.
- `delayed` means the source is expected but has not arrived yet, such as a new Reporting API job.
- `unavailable` means the source could not provide the field or request.
- `blocked` means policy, authorisation, quota, or safety rules prohibit the request.
- `error` means the request failed; it is not a zero, low score, or negative finding.

No missing, delayed, blocked, low-volume, or failed source may be represented as a negative result. The UI must preserve the exact state and explain what is needed next.

## 6. Official YouTube boundary

ProducerOS uses official Google APIs only for YouTube data. No crawler may access YouTube pages, Studio, comments, captions, transcripts, cookies, or private account surfaces.

### Public signals

Use the YouTube Data API for channel and video metadata and public statistics. The implementation must cache stable identifiers, budget quota, avoid unnecessary `search.list` calls, and show retrieval time. [YouTube quota guidance](https://developers.google.com/youtube/v3/determine_quota_cost)

### Owned-channel performance

Use the YouTube Analytics API with an authorised owned channel. Basic video-level metrics may be queried through the existing server-side adapter. Audience-retention analysis uses a single video filter with `elapsedVideoTimeRatio` and metrics such as `audienceWatchRatio` or `relativeRetentionPerformance`; it is not a public-video feature. [Audience retention report](https://developers.google.com/youtube/analytics/channel_reports#audience-retention)

### Reach and CTR

Thumbnail impressions and CTR come from YouTube Reporting API reach reports. Reporting is asynchronous: a job must be created, reports arrive later, and the first report can take up to 48 hours. The product must display `delayed` or `partial` coverage while waiting and retain report creation/retrieval timestamps. [Reporting API process](https://developers.google.com/youtube/reporting/v1/reports)

### Captions and transcripts

Public transcript scraping is permanently out of scope. Producer-supplied manual transcript evidence is accepted through a labelled import route with author and receipt. Owned captions are approved only through the official `captions.list`/`captions.download` adapter after an explicit `youtube.force-ssl` OAuth grant, channel-ownership check, selected-track action, retention/deletion rules, and visible owned-channel receipt. Captions are never silently fetched.

### Research imports and other sources

Last30Days remains a reviewed producer-operated import, not a bundled YouTube connector. Crawl4AI may operate only through the allowlisted, non-YouTube source registry described in [EXTERNAL_DATA_HANDOFF.md](EXTERNAL_DATA_HANDOFF.md).

## 7. Security and privacy rules

- Google client credentials, OAuth state, access tokens, refresh tokens, and token-encryption keys are server-only.
- The current encrypted filesystem token store is valid only for local single-owner operation. It is not a multi-user or serverless deployment store.
- Each connected channel needs an authorisation receipt containing channel ID, account owner context, granted scopes, connection time, refresh time, and disconnection state.
- Private Analytics and Reporting data must be isolated per authorising channel.
- The security gate must revoke/rotate any exposed credential, replace repository examples with placeholders, ensure `.env.txt` and local token files cannot be committed, and audit history without copying secret values into documentation.
- Deletion, export, disconnect, token invalidation, and data-age/retention rules are release requirements, not optional polish.

## 8. Current implementation state

This table is the current proof boundary as of 2026-07-16.

| Area | Current state | Evidence / limitation |
| --- | --- | --- |
| Producer-facing app | Built | Existing Next.js dashboard with Signals, Strategy, Drafts, Performance, and Research surfaces wired to evidence-labelled routes. |
| Fixture data contracts | Built | `lib/creative-intelligence.ts`, `lib/data-contracts.ts`, and explicit demo source/performance receipts. |
| OAuth connection | Built locally | Server-side consent/callback, HTTP-only state cookie, encrypted local token storage, connection status, and an explicit single-owner storage receipt. |
| Basic Analytics query | Built locally | `/api/performance` maps the authorised 28-day video-level report into the Performance workspace; the configured local channel rendered live values and no silent fixture fallback occurs after a live error. |
| Retention utilities | Built locally | Interpolation and shift checks are tested; the single-video live retention route returned supplied points for the connected owned video and keeps unavailable evidence explicit. |
| Source policy registry | Partial | `/api/source-registry` exposes policy states; watchlist source/video/analysis/draft persistence is local single-owner JSON, not deployment storage. |
| Public YouTube ingestion | Built locally | Official `channels.list`, `playlistItems.list`, and `videos.list` intake/refresh works with a server-side API key or the connected read-only OAuth token; demo input is explicit and no scraping is used. |
| Production outlier scoring | Built locally | `channel-format-median-v1` produces baseline, cohort, sample-size, age, and uncertainty fields from stored public evidence. |
| Reporting API reach data | Partial | Official report-type discovery, job creation, polling, delayed receipts, and CSV ingestion exist; producer selection/configuration of the approved report type and the first report remain external dependencies. |
| Transcripts | Manual import built; owned-caption adapter requires re-auth | Producer-supplied evidence is labelled with author and receipt; owned caption listing/download is implemented through the official API and awaits the new OAuth scope on the connected token. |
| Generated analysis and drafts | Built locally | Seven-brick per-brick review records, provenance validation, original topic-driven draft directions, versioning, approval locks, and audit events are local; durable storage remains a deployment gate. |
| Durable storage and deployment | Convex + Vercel selected; project, schema, and adapter boundary added | `/api/integrations/youtube/deployment` requires the Convex provider, managed secret, isolation, retention, and deployment target; the cloud development deployment exists, but authenticated function deployment and end-to-end verification remain. |

The current baseline checks are `npm run lint`, `npm run test:creative`, `npm run test:analyzer`, and `npm run test:secrets`. In this environment, `npm run build -- --webpack` is the reliable production-build verification path when a production build is needed.

## 9. Target implementation boundaries

Future runtime work should preserve small, replaceable adapters and keep provider details out of the analysis model. The core concepts are:

- `WatchlistSource`: user-supplied channel identity, watchlist, status, refresh receipt, and policy state. **Implemented locally.**
- `VideoEvidence`: video/channel identifiers, public metadata, publication time, metrics, format, and source receipt. **Implemented locally.**
- `OutlierAssessment`: score, baseline definition, cohort, sample size, data age, and uncertainty. **Implemented locally.**
- `OwnedPerformanceSnapshot`: authorised channel identity, date range, metric rows, coverage per metric, and retrieval receipt. **Implemented through the Performance response contract.**
- `RetentionSeries`: one owned video, elapsed-video ratios, retention metrics, normalization notes, and coverage. **Implemented through the retention route.**
- `BrickAnalysis`: seven observations, mechanisms, decisions, evidence references, and originality guardrails. **Implemented with review state and versioning.**
- `DraftReceipt`: new brief/topic, held/changed/tested bricks, source mechanism, generated text status, approval state, and saved version. **Implemented with local persistence and audit events.**

These are product contracts for future implementation, not a claim that all corresponding TypeScript types or persistence tables exist today.

## 10. Completion definition

The YouTube Analyzer is complete when a producer can:

1. Add and refresh a permitted public channel source.
2. See channel-relative outlier scores with baseline, cohort, sample-size, age, and receipt details.
3. Connect one owned channel without exposing credentials to the browser.
4. Inspect owned performance with honest live, partial, delayed, unavailable, and demo states.
5. Inspect per-video retention where authorised and distinguish it from public signals.
6. Receive Reporting API reach data when available without treating delay as failure.
7. Review seven-brick observations and choose `Hold`, `Change`, or `Test`.
8. Create and save an original draft direction with a visible originality receipt.
9. Disconnect, delete, export, and audit the data associated with the connected channel.
10. Run the documented tests and build checks with no hidden live-data or policy claims.

## 11. Source documents

- [README.md](README.md) — current application overview and local setup.
- [EXTERNAL_DATA_HANDOFF.md](EXTERNAL_DATA_HANDOFF.md) — adapter, credentials, privacy, and source-policy requirements.
- [status.md](status.md) — existing ProducerOS status log; it does not replace this analyzer roadmap.
- [YOUTUBE_ANALYZER_TASKS.md](YOUTUBE_ANALYZER_TASKS.md) — executable task sequence for this brief.
