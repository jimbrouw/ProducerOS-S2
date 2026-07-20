# ProducerOS Status Log

Running log of actions taken by Claude across ProducerOS blocks. Newest entries at the bottom.

---

## 2026-07-13 — Block 1: Notion workspace built

- Created parent page "Next Stage S2 ProducerOS": https://app.notion.com/p/39b4a2759a7d818380dec07a25548f4f
- Created **Races** database (Race, Date, Tier, Data source URL): https://app.notion.com/p/02f19890d33b42c1a4a594050b99dd93
- Created **Guests** database (Name, Role, Contact, Status, Availability, Last contact, Episode relation): https://app.notion.com/p/1dbba88e1cb7499dbfbcfd11e60b92f9
- Created **Episodes** database (Episode ID, Status, Race hook relation, Guest relation, Record date, Publish date, Brief link, Red flag, Notes) with two-way relations to Races ("Covered by") and Guests ("Episode"): https://app.notion.com/p/ec769d7ec18e40f78771a60808fd44b2
- Created 24 episode rows NS2-E01 through NS2-E24, all Status = Slotted
- Created views: Episodes "Board by Status" (board, grouped by Status), Episodes "Record Calendar" (calendar, on Record date), Guests "Needs Chasing" (table, filtered Status != Recorded, sorted by Last contact ascending)

---

## 2026-07-16 — YouTube Analyzer implementation pass

- Redacted the exposed Google OAuth example value and added `npm run test:secrets`; repository-side security checks pass, while external credential rotation remains an owner blocker.
- Added typed evidence receipts, local single-owner persistence, official YouTube Data API source intake/refresh, channel-format outlier scoring, owned Analytics/retention adapters, delayed Reporting job lifecycle, seven-brick review records, versioned draft receipts, audit events, disconnect, export, and deletion routes.
- Wired Signals, Performance, and Drafts to the new contracts with explicit demo/live/partial/delayed/unavailable/blocked/error labels and no silent fixture fallback after live errors.
- Added dashboard controls for source refresh, delayed reach-job scheduling/checks, per-brick review states, and draft approval actions; cached signals are re-scored against the current formula on read.
- Verified `npm run lint`, `npm run test:creative`, `npm run test:secrets`, `./node_modules/.bin/tsc --noEmit`, and `npm run build -- --webpack`.
- Browser-smoked Signals, Performance, and Drafts through the local server with no console errors; browser automation used the in-app browser surface because the standalone Playwright binary was unavailable.
- Closed locally-completable analyzer gaps: topic-driven original draft generation, selected-signal evidence detail, null-preserving signal scores, explicit failed-load states, reach-report ingestion controls, source-refresh failure receipts, serialized local writes, and provenance checks for brick observations.
- Local runtime smoke-tested source add, signals, performance, analysis, drafts, status, reach listing, and export. Full Google consent/revocation, first Reporting report, transcript policy approval, managed storage, and deployment remain outside this checkout.
- Re-verified the configured owned channel through the local browser: Performance rendered `Owned live` with the 28-day Analytics receipt, and the single-video retention adapter loaded supplied points (`72%` at 7 seconds, `40.4%` at 30 seconds). Public Data API ingestion and Reporting reach remain blocked by their missing server configuration; no credentials were printed.
- Added and browser-verified `/api/performance/reach/report-types`; the connected Reporting API returned selectable non-deprecated types including `Reach basic` and `Reach combined`. No report type was guessed or configured; first report delivery remains delayed until the producer selects the approved type.
- Corrected the public Data API uploads lookup to request `contentDetails`; with the connected OAuth fallback, the live source now refreshes 50 unique public videos and selected rows show exact channel-relative evidence receipts. API-key configuration remains supported but is no longer required when an owned read-only OAuth connection is active.
- Final browser smoke after the live-source load reports mixed live/demo coverage explicitly and no console errors; signal IDs were widened after the 55-row watchlist exposed duplicate React keys.
- Corrected Reach Basic CSV mapping to the official `video_thumbnail_impressions` and `video_thumbnail_impressions_ctr` fields, added contract coverage for those names, and made the report-type selector require an explicit producer choice instead of defaulting to the first returned report.
- Expanded the live Performance surface to render views, average duration, watch time, average percentage, impressions, and CTR with per-metric coverage; browser verification also shows the connection storage receipt without exposing token material.
- Added a Signals detail control for producer-supplied manual transcript evidence, recording the supplying author and an explicit no-scraping receipt; owned-caption access remains policy-blocked.
- Browser-verified the manual transcript control and dynamic source registry; YouTube correctly reports `available` while Last30Days and Crawl4AI remain `requires review`.
- Hardened OAuth failure handling so provider error descriptions cannot enter local audit/export payloads or disconnect responses; added regression coverage for redacted failure categories. Full consent/revocation replay and managed deployment gates remain external.
- Added an explicit token-expiry predicate and regression checks for expired versus future connection states; authorised requests still retain the five-minute refresh window.
- Preserved the last non-secret channel identity, scopes, and timestamps in the disconnected/deleted status receipt so revocation remains auditable without retaining token material.
- Added server-side validation that reach jobs may use only a current non-deprecated `reportTypes.list` entry; idempotent existing jobs still return without creating a duplicate external job.
- Added a provider-neutral deployment contract and `/api/integrations/youtube/deployment` gate receipt; managed storage remains intentionally unselected and the route distinguishes `local-only`, `blocked`, and `adapter-missing` states without exposing secrets.
- Surfaced the deployment-gate state in the dashboard top bar so the local-only/blocked boundary is visible to the producer during normal use.
- Browser-verified the top bar shows `Storage gate · local only` with the explanatory non-production receipt and no console errors; the same smoke showed the connected token had entered its explicit `expired` state, with no silent live fallback.
- Exercised the expired-token refresh path on 2026-07-17: the server refreshed the encrypted token, `getStoredConnectionState()` returned `connected`, `/api/performance` returned an `owned-channel` live receipt for 2026-06-18–2026-07-15, and `/api/performance/retention` returned live supplied points for the owned video. No token material was exposed.
- Added pure OAuth callback classification coverage for denied consent, mismatched state, missing code, and valid callback shapes; route responses continue to clear the state cookie and persist only redacted failure categories.
- Added pure delayed-reach metadata normalization: duplicate report IDs resolve to the newest replacement, entries without IDs are ignored, ordering is deterministic, and persisted metadata is idempotent on re-normalization. `npm run test:analyzer` covers the contract.
- Re-ran the release checks after the reach lifecycle hardening: `npm run lint`, `./node_modules/.bin/tsc --noEmit`, `npm run test:creative`, `npm run test:analyzer`, `npm run test:secrets`, `npm run test:deployment`, `git diff --check`, and `npm run build -- --webpack` all pass. No secrets were printed; managed deployment, credential rotation, consent/revocation replay, approved reach-job configuration/first report, and transcript policy remain owner-held gates.
- Closed the approved-draft mutation edge case: both draft save and review routes now reject any write against an approved receipt, including reviewer-note updates; analyzer contract checks cover the immutable lock.
- Hardened reach metadata ordering against malformed provider dates; invalid timestamps now fall back deterministically and remain covered by analyzer contract checks.
- Read-only runtime verification on 2026-07-17 returned `/api/integrations/youtube/status` as `connected`/`live` for Jim Brouwer with owned-channel read-only scopes, `/api/integrations/youtube/deployment` as `local-only` with the expected non-production issues, and `/api/performance/reach` with no scheduled jobs. No token material was printed.
- Rechecked the live Reporting catalog: both `channel_reach_basic_a1` and `channel_reach_combined_a1` are current non-deprecated choices, so no external reach job was created without producer approval. Also redacted non-OAuth Data, Analytics, and Reporting provider errors before they enter receipts or local failure records; creative contract checks cover the safe messages.
- The owner confirmed Google OAuth credential rotation, approved the combined reach report, approved owned-caption access, and selected multi-user deployment. Configured `channel_reach_combined_a1` and scheduled provider job `00cdb9b3-73ac-4709-8056-0a60544e9f99`; the local receipt is `pending`/`delayed` with first data expected within 24–48 hours. Provider job identifiers are recorded here for handoff; no token material was printed.
- Added the official owned-caption adapter at `/api/evidence/captions`: it verifies the connected channel owns the video, requires `youtube.force-ssl`, lists tracks, downloads only a producer-selected track, stores an owned-channel receipt, and never scrapes public transcripts. The current token correctly returns `blocked` until the owner reconnects to grant the new scope.
- The earlier Supabase selection was replaced by Convex after the owner ran out of Supabase database credits; the current deployment contract now requires `YOUTUBE_ANALYZER_MANAGED_PROVIDER=convex`.
- The earlier `SUPABASE_YOUTUBE_ANALYZER_SCHEMA.sql` remains an un-applied historical draft and is not used by the current adapter.
- Selected Convex + Vercel for multi-user deployment. Created the dedicated Convex project `ProducerOS YouTube Analyzer` with cloud development deployment `astute-wren-153` in Europe (Ireland), added the Convex schema, workspace functions, and server adapter boundary, and verified the workspace functions are deployed to the development URL. Production deployment and end-to-end managed-storage verification remain; no token material is stored in the repository.
- Connected the app storage boundary to Convex when the managed Convex configuration is complete, preserving local JSON as the explicit fallback. Added a live temporary two-owner isolation check with cleanup; owner A and owner B could only read their own records. Created and deployed the production Convex deployment `optimistic-armadillo-607`; production app cutover remains gated until Convex authentication is configured, because public Convex functions must not be treated as multi-user-secure without authenticated identity.

## 2026-07-13 — Block 2: Race brief — blocked, awaiting input

- Attempted to run Block 2 (race data -> presenter brief) twice; user had no real episode ID or race data/URL to supply
- Declined to fabricate race results, rider names, or stats per master brief honesty rules ([DATA MISSING] / no invented data)
- Awaiting: episode ID, a real PCS race URL (or pasted results/CSV/JSON), optional guest name/role, before this block can run

## 2026-07-13 — GitHub repo created

- Committed untracked files (status.md, context/Workflow Analysis.md, context/toms writing style.md, toms writing style.md)
- Created public GitHub repo https://github.com/jimbrouw/ProducerOS-S2 and pushed main branch
