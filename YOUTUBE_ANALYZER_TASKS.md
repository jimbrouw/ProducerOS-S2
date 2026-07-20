# ProducerOS YouTube Analyzer — Task Roadmap

**Scope:** YouTube Analyzer only  
**Companion brief:** [YOUTUBE_ANALYZER_MASTER_BRIEF.md](YOUTUBE_ANALYZER_MASTER_BRIEF.md)  
**Date:** 2026-07-17

## How to use this list

Work one task at a time. Read the master brief first. Do not scaffold later tasks while an earlier task is incomplete. Keep modules small and preserve the current evidence-labelled proof boundary.

Every task must finish with:

1. the stated acceptance checks passing;
2. a short receipt listing changed paths, checks run, current data mode, and the next task;
3. an explicit note for any live, partial, delayed, unavailable, blocked, or demo result;
4. no secrets committed and no human edits silently overwritten;
5. the master brief or this roadmap updated if the proof boundary changed.

### Status vocabulary

`DONE` = verified in the current checkout.  
`PARTIAL` = useful implementation exists, but the end-to-end acceptance check is not met.  
`DEMO` = interface or fixture only; no live adapter or persistence is connected.  
`BLOCKED` = must not proceed until the stated owner, policy, or external dependency is resolved.  
`PENDING` = not started.  
`IN PROGRESS` = actively being implemented.

## Current baseline

| ID | Status | Task | Evidence / boundary |
| --- | --- | --- | --- |
| YA-BASE-01 | DONE | Preserve the local ProducerOS control-room shell and evidence-labelled workspaces. | Signals, Strategy, Drafts, Performance, and Research surfaces exist in the Next.js app. |
| YA-BASE-02 | DONE | Establish the server-side owned-channel OAuth boundary. | Consent route, HTTP-only state cookie, encrypted local token record, channel lookup, and status route exist. |
| YA-BASE-03 | DONE | Retrieve owned-channel Analytics rows. | `/api/performance/live` and `/api/performance` retrieve/map a narrow 28-day video-level report; the connected local channel rendered `Owned live` with live views, watch percentage, watch time, and an owned-channel receipt. Retention and reach remain separate adapters. |
| YA-BASE-04 | DONE | Verify retention math, OAuth state checks, and named-column Analytics parsing. | `npm run test:creative` passes. |
| YA-BASE-05 | PARTIAL | Expose source policy and representative creative intelligence. | Source registry, local persistence, source receipts, seven-brick analysis records, and original draft receipts exist locally; durable production storage remains a deployment gate. |

## Execution sequence

### EPIC 1 — Security gate

#### YA-SEC-01 — Rotate and redact Google credentials

**Status:** `DONE` — the owner confirmed credential rotation on 2026-07-17; repository redaction, ignore coverage, and history checks remain green.  
**Depends on:** None  
**Scope:** Revoke/rotate any non-placeholder Google credential found in the working tree or history, replace examples with placeholders, and record only redacted receipts. Do not print or copy secret values.

**Acceptance:** repository examples contain placeholders only; current credentials are no longer valid; no secret appears in tracked files, task output, or documentation; history audit result is recorded.

**Handoff:** record the redacted security receipt, verification commands, and whether live OAuth work is cleared.

#### YA-SEC-02 — Lock local secret handling

**Status:** `DONE` — repository checks, safe placeholder setup, and the owner-confirmed credential rotation are verified.  
**Depends on:** YA-SEC-01  
**Scope:** Ensure `.env.txt`, `.env*`, `.producer-os/`, token files, and generated local secrets are ignored and cannot be staged accidentally. Keep required variable names documented without values.

**Acceptance:** ignore checks cover each local secret path; a safe placeholder configuration can be created from `.env.example`; no token reaches a browser response.

**Handoff:** record ignore-rule checks and the safe local setup path.

### EPIC 2 — Live connection hardening

#### YA-CON-01 — Complete connection and disconnect receipts

**Status:** `PARTIAL` — local connect/disconnect receipts and revoke route now expose channel identity, scopes, timestamps, storage mode, and explicit expired/failed/disconnected states; the non-secret historical connection receipt survives disconnect/deletion; expiry and OAuth-state rules are regression-tested. The owner has cleared credential rotation, but live disconnect/revocation replay remains to be exercised once.  
**Depends on:** YA-SEC-02  
**Scope:** Make connection state explicit for configured, connected, expired, disconnected, and failed states. Add a producer-visible receipt containing channel ID/title, scopes, connected/refreshed time, and storage mode. Add a safe disconnect/revoke path.

**Acceptance:** a producer can connect, see the receipt, disconnect, and receive an honest status after token removal or revocation; secrets never appear in UI or JSON.

**Handoff:** record route/UI paths, test evidence, and the remaining single-owner limitation.

#### YA-CON-02 — Harden OAuth failure and callback UX

**Status:** `PARTIAL` — denied consent, invalid state, missing code, provider errors, and token failures now have a pure classification helper, deterministic redacted responses, redacted audit notes, and retry instructions; the expired-token refresh path has returned a live owned-channel receipt. Full consent/revocation failure replay remains unexecuted.  
**Depends on:** YA-CON-01  
**Scope:** Handle denied consent, invalid state, missing code, token refresh failure, missing owned channel, and provider errors with recoverable producer-facing messages and no sensitive payloads.

**Acceptance:** each failure mode has a deterministic response and retry path; state cookies are cleared; tests cover mismatched and expired connection states.

**Handoff:** record failure cases and the exact user-visible recovery action.

### EPIC 3 — Owned-channel performance

#### YA-PERF-01 — Wire live Analytics rows into Performance

**Status:** `DONE` — browser and server verification with the configured owned channel rendered `Owned live` after an expired-token refresh, a live date range, live views/watch time/average view percentage, and an owned-channel receipt. Explicit demo mode remains available only when no channel is connected or `mode=demo` is requested.  
**Depends on:** YA-CON-02  
**Scope:** Let the Performance workspace request the live contract for the connected owned channel, map video IDs to metadata, and preserve fixture/demo mode only when explicitly selected or no live channel is available.

**Acceptance:** connected-channel rows render as `Owned live`; unconnected state remains `Owned demo` or `unavailable`; a failed request never falls back silently to a fixture.

**Handoff:** record the live request path, demo fallback rule, and UI proof.

#### YA-PERF-02 — Add metric-level coverage and data-age labels

**Status:** `PARTIAL` — Performance now displays views, watch time, average duration, average percentage, impressions, and CTR with per-metric coverage plus date range, retrieval time, channel identity, and missing retention/reach states; Reporting reach remains delayed until a job/report is configured.  
**Depends on:** YA-PERF-01  
**Scope:** Show date range, retrieval time, metric coverage, channel identity, and unavailable fields for views, watch time, average duration, average percentage, retention, impressions, and CTR.

**Acceptance:** every displayed metric can be traced to a source receipt; omitted metrics show why they are unavailable rather than rendering zero.

**Handoff:** record a sample receipt for live, partial, and unavailable responses.

### EPIC 4 — Public watchlist ingestion

#### YA-SIG-01 — Add official channel/source intake

**Status:** `DONE` — browser-verified a connected public channel through the official Data API using server-side OAuth fallback: the source stored stable channel identity, `connected` status, public receipt, and no page scraping. Unsupported inputs remain blocked.  
**Depends on:** YA-SEC-02  
**Scope:** Resolve permitted channel URLs/handles through the YouTube Data API, store stable channel identity, assign watchlists, and reject unsupported/private inputs without scraping.

**Acceptance:** add-source creates a queued or connected source with a receipt; no YouTube page request is made; invalid and policy-blocked sources are visible.

**Handoff:** record API calls, quota estimate, source states, and rejection behaviour.

#### YA-SIG-02 — Fetch and refresh public video evidence

**Status:** `DONE` — browser-verified refresh of the connected channel retrieved 50 public videos; the local store contains 50 unique stable video IDs and a live refresh receipt. Quota/rate-limit failures remain explicit when returned by the official API.  
**Depends on:** YA-SIG-01  
**Scope:** Fetch channel uploads and public video metadata/statistics through official endpoints, cache stable IDs, track retrieval time, and make refreshes idempotent.

**Acceptance:** a refresh updates known videos without duplicates, records source age, and surfaces quota/rate-limit/partial responses as receipts.

**Handoff:** record fixture/live adapter checks and quota accounting.

### EPIC 5 — Relative outlier scoring

#### YA-SCORE-01 — Define channel-relative baselines

**Status:** `DONE` — `channel-format-median-v1` records the baseline, cohort, sample size, age, uncertainty, and minimum-evidence state.  
**Depends on:** YA-SIG-02  
**Scope:** Replace fixture scores with a versioned scoring rule that compares a video against its channel and appropriate format cohort. Include sample-size, age, format, and minimum-evidence rules.

**Acceptance:** the score is reproducible from stored inputs; small or incomplete cohorts are labelled uncertain; score output includes baseline and cohort details.

**Handoff:** record formula/version, fixtures, edge cases, and known interpretation limits.

#### YA-SCORE-02 — Add ranked signal workspace data flow

**Status:** `DONE` — Signals load ranked live public evidence with search, watchlist, sort, refresh, and receipt states; a selected live row opened the exact public evidence used for its ranking, while demo rows remained explicitly labelled.  
**Depends on:** YA-SCORE-01  
**Scope:** Replace hard-coded signal rows with fetched/scored evidence while preserving search, watchlist filters, sort, and inspectable source detail.

**Acceptance:** no fixture is shown as live; refresh and error states are visible; a selected signal opens the exact evidence used for ranking.

**Handoff:** record UI proof for live, demo, partial, and error modes.

### EPIC 6 — Retention and reach

#### YA-METRIC-01 — Add owned-video retention queries

**Status:** `DONE` — browser/server verification of `/api/performance/retention` with the connected owned video loaded live supplied retention points and labelled the single-video Analytics receipt; the request remains explicit when Analytics takes a long time to return.  
**Depends on:** YA-PERF-01  
**Scope:** Query one authorised video at a time using `elapsedVideoTimeRatio` and approved retention metrics, normalize the returned series without inventing points, and connect it to retention diagnosis.

**Acceptance:** live retention renders only for an owned authorised video; unsupported or missing retention is labelled; interpolation never produces values outside supplied evidence.

**Handoff:** record API response fixtures, normalization checks, and coverage notes.

#### YA-METRIC-02 — Schedule and ingest Reporting API reach reports

**Status:** `PARTIAL` — the producer approved the combined report and `channel_reach_combined_a1` was scheduled successfully on 2026-07-17; polling, delayed receipts, deterministic newest-first replacement metadata, idempotent report normalization, and CSV ingestion are implemented. The first report remains delayed for the provider window.  
**Depends on:** YA-CON-02, YA-PERF-02  
**Scope:** Create/track the appropriate channel reach job, poll for reports, ingest impressions/CTR, handle 48-hour delay and backfills, and store report creation/retrieval timestamps.

**Acceptance:** pending jobs show `delayed`; reports are idempotent; newer replacement reports supersede older data for the same period; no missing report is treated as zero CTR.

**Handoff:** record job/report IDs in redacted fixtures and document the first-data delay.

### EPIC 7 — Evidence and seven-brick analysis

#### YA-EVID-01 — Store inspectable evidence observations

**Status:** `DONE` — seven-brick observations carry evidence references, source type, timestamps, receipts, and uncertainty boundaries in local records.  
**Depends on:** YA-SIG-02, YA-PERF-02  
**Scope:** Attach observations, metric references, timestamps, source receipts, uncertainty, and producer notes to a selected video. Keep public signal evidence separate from private performance evidence.

**Acceptance:** each brick observation links to evidence or is explicitly marked producer observation; unsupported intent claims are rejected; private metrics never appear in public-source records.

**Handoff:** record the observation schema and provenance tests.

#### YA-EVID-02 — Replace fixture brick analysis with reviewable analysis

**Status:** `DONE` — the dashboard/API supports per-brick inspection, editing, draft/approved/rejected review states, provenance validation, versioning, and audit events; no generated interpretation is presented as verified fact.  
**Depends on:** YA-EVID-01  
**Scope:** Generate or enter seven-brick observations with versioned analysis inputs, a human review state, reusable mechanism, and originality guardrail.

**Acceptance:** a producer can inspect, edit, approve, or reject each brick; no generated interpretation is presented as verified fact without a receipt.

**Handoff:** record review/audit behaviour and one approved analysis receipt.

### EPIC 8 — Transcript gate

#### YA-TRANS-01 — Establish permitted transcript intake

**Status:** `PARTIAL` — producer-supplied evidence remains supported, and the approved owned-caption adapter now verifies channel ownership, requires `youtube.force-ssl`, lists tracks, and downloads a producer-selected track; the connected token must still be re-authorised once for the new scope.  
**Depends on:** YA-SEC-01, YA-CON-01  
**Scope:** Support producer-supplied transcript input first. Evaluate an owned-caption adapter separately for scope, channel ownership, storage duration, deletion, and privacy. Do not add public transcript scraping.

**Acceptance:** manual transcript evidence is labelled with source and author; unapproved caption requests are blocked; public videos without permitted transcript evidence remain usable with explicit gaps.

**Handoff:** approved mode is producer-supplied evidence plus owned-channel captions through the official API; public transcript scraping remains prohibited. Reconnect the channel to grant the new caption scope before first live caption download.

### EPIC 9 — Draft generation and persistence

#### YA-DRAFT-01 — Build original draft receipts

**Status:** `DONE` — original draft directions are generated from the new topic and structural decisions without copying source wording; receipts record evidence refs, held/changed/tested decisions, review status, and originality guardrails.  
**Depends on:** YA-EVID-02  
**Scope:** Turn approved brick decisions into an original topic/offer direction. Record held/changed/tested bricks, source mechanism, evidence references, and originality guardrails.

**Acceptance:** output is materially new in wording and expression; the receipt makes structural reuse explicit; no source content is copied into a final draft without producer action.

**Handoff:** record a fixture draft receipt and originality review.

#### YA-DRAFT-02 — Add versioned draft persistence and approval

**Status:** `PARTIAL` — local versions, explicit approval, immutable approved-receipt locking, audit events, export, and deletion exist; Convex + Vercel is selected, and the project, schema, and adapter boundary are present, but authenticated deployment and runtime verification remain.  
**Depends on:** YA-DRAFT-01 and owner decision on durable storage  
**Scope:** Persist source evidence, analysis version, draft versions, producer edits, approval state, and audit events. Do not choose a production database silently.

**Acceptance:** edits are versioned; approvals are explicit; locked/approved content is not overwritten; a storage decision and migration path are recorded before production deployment.

**Handoff:** record the storage decision, migration risk, and approval-gate tests.

### EPIC 10 — Hardening and release

#### YA-SHIP-01 — Make the analyzer deployable and privacy-safe

**Status:** `BLOCKED` — Supabase is now the selected multi-user provider and the deployment gate requires it explicitly; deployment still needs a dedicated ProducerOS Supabase project, server-only service secret, schema/RLS adapter, retention policy, isolation key, and Vercel target before filesystem storage can be replaced.  
**Depends on:** YA-CON-01, YA-PERF-02, YA-METRIC-02, YA-DRAFT-02  
**Scope:** Move beyond local filesystem token storage, implement disconnect/deletion/export, define retention windows, isolate channel data, and document deployment secrets and privacy policy requirements.

**Acceptance:** deployment does not depend on local disk; private channel data is isolated; deletion/export/disconnect are testable; policy documentation covers every enabled source.

**Handoff:** record deployment target, environment contract, privacy checks, and known limitations.

#### YA-SHIP-02 — End-to-end verification and handoff

**Status:** `PARTIAL` — demo/live/partial/delayed/unavailable/blocked/error route receipts have been smoke-tested locally, including live public/Analytics/retention paths; Reporting first-data, OAuth consent/revocation, transcript policy, and deployment verification remain outstanding.  
**Depends on:** YA-SHIP-01  
**Scope:** Verify the full producer workflow from source intake through performance evidence, brick analysis, draft receipt, and audit trail. Run lint, creative tests, production build, and adapter smoke tests with live credentials only in an approved environment.

**Acceptance:** the workflow passes with live, demo, partial, delayed, unavailable, blocked, and error scenarios; no hidden fixture substitution occurs; documentation matches the shipped proof boundary.

**Handoff:** publish the final verification receipt, known blockers, and next release recommendation.

## Blockers and owner decisions

- Repository redaction is complete and the owner confirmed the exposed Google credential was rotated on 2026-07-17; full consent/revocation replay is still a separate verification step.
- Public transcript scraping is not a fallback and remains prohibited.
- Owned-caption access is approved through the official `youtube.force-ssl` path; the connected token must be re-authorised once before first download.
- Durable database/token storage is selected as Convex + Vercel; the dedicated project, schema/adapter boundary, retention fields, and isolation fields are present, but authenticated deployment, runtime verification, and production target credentials are still required before the local filesystem can be replaced.
- A blocked or delayed external source must remain visibly blocked or delayed until the external state changes.

## Validation checklist

- Every status and limitation agrees with the current routes, contracts, dashboard, [README.md](README.md), [EXTERNAL_DATA_HANDOFF.md](EXTERNAL_DATA_HANDOFF.md), and [status.md](status.md).
- `npm run lint` passes.
- `npm run test:creative` passes.
- `npm run build -- --webpack` is used for production-build verification in this environment when required.
- No credentials or token contents appear in tracked files, receipts, or docs.
- No Castles, podcast-briefing, or race-workflow scope is introduced into the analyzer.
