# ProducerOS external-data handoff

The current dashboard is a local, evidence-labelled analyzer. This document defines the external
adapter and deployment proof boundary; demo data is always labelled and never presented as live.

## YouTube

Use official Google OAuth and YouTube APIs only.

- Public Signals: YouTube Data API for channel/video metadata and public statistics.
- Owned-channel Performance: YouTube Analytics API for audience retention and watch metrics.
- Owned-channel reach: YouTube Reporting API reach reports for thumbnail impressions and CTR.
- Never scrape YouTube pages, Studio, comments, or public transcripts; owned captions use only the official API adapter below.
- Keep an authorisation receipt with the connected channel ID, account owner, scopes, and refresh time.
- Store private analytics separately for each authorising channel. Do not combine analytics across
  unrelated content owners.

Required server-only environment variables:

```text
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_OAUTH_REDIRECT_URI=
GOOGLE_TOKEN_ENCRYPTION_KEY=
YOUTUBE_DATA_API_KEY=
YOUTUBE_REACH_REPORT_TYPE_ID=
```

The client must never receive these values. `YOUTUBE_DATA_API_KEY` is optional when a connected
read-only OAuth token is available. `GOOGLE_TOKEN_ENCRYPTION_KEY` is a distinct 32-byte
base64 secret, generated with `openssl rand -base64 32`. The local single-owner adapter stores the
encrypted OAuth token in `.producer-os/`, which is ignored by Git. It is not a multi-user or
serverless token store; move the encrypted token record into a managed database before deployment.

The analyzer also stores non-secret watchlist sources, public video evidence, brick reviews, draft
receipts, reach-job metadata, and audit events in `.producer-os/youtube-data.json`. This is a local
single-owner implementation for the current build. It must be replaced with an owner-approved managed
store, per-channel isolation, retention windows, and deletion/export controls before deployment.

`GET /api/integrations/youtube/deployment` exposes a non-secret provider-neutral gate receipt, and
the dashboard top bar shows its current state. Set
The owner selected Convex for the multi-user backend. Set `YOUTUBE_ANALYZER_STORAGE_MODE=managed`
and `YOUTUBE_ANALYZER_MANAGED_PROVIDER=convex`, then supply the Convex deployment URL, project ID,
deployment name, server-only auth secret, retention days, isolation key, and deployment target.
The route reports `blocked` when any contract value is missing and `adapter-missing` when the
contract is complete but the provider adapter has not yet been verified; it never treats local JSON
as production storage. The schema and adapter boundary are [convex/schema.ts](convex/schema.ts),
[convex/workspace.ts](convex/workspace.ts), and [lib/convex-store.ts](lib/convex-store.ts); they are
live in the development deployment after the isolation check, while production cutover remains gated
on authenticated user identity and the server-only Convex auth secret. The production deployment URL
is `https://optimistic-armadillo-607.eu-west-1.convex.cloud`.

Once the Google Cloud project, redirect URL, privacy policy, and authorised test channel are
available, open `/api/integrations/youtube/connect` to start consent. The callback verifies a
server-only state cookie, requests the approved YouTube, Analytics, and owned-caption scopes, identifies the owned
channel, and writes an encrypted receipt. It deliberately never exposes an access or refresh token
to the browser.

Producer-supplied transcript evidence is accepted through `/api/evidence/transcript`, which records
the supplying author and never fetches captions. The approved owned-caption adapter is exposed through
`/api/evidence/captions`; it verifies the video belongs to the connected channel, requires the
`youtube.force-ssl` OAuth scope, lists tracks before a producer selects one, and stores only the
downloaded transcript text with an owned-channel receipt. Public transcript scraping remains blocked.

Public source intake uses the official `channels.list`, `playlistItems.list`, and `videos.list`
endpoints only. Configure `YOUTUBE_DATA_API_KEY` to use an API-key adapter, or connect the owned
read-only OAuth channel to use a server-side bearer token. Enter the explicit `demo` source only for
representative fixture evidence. Source refreshes are idempotent by stable channel/video ID and
retain the original receipt, age, cohort, sample-size, and uncertainty fields.

The current public refresh path uses one `channels.list` call, one `playlistItems.list` call, and one
`videos.list` call for up to 50 uploads per refresh; it never calls `search.list`. A blocked,
unavailable, or failed request is retained as its exact receipt state and never replaced with demo
videos.

`/api/performance` maps the authorised Analytics report into the Performance workspace. Retention is a
separate single-video query at `/api/performance/retention`. Reporting jobs are scheduled and polled at
`/api/performance/reach`; `/api/performance/reach/report-types` lists non-deprecated report types for
producer selection. Configure `YOUTUBE_REACH_REPORT_TYPE_ID` only after selecting an approved report
type from that official `reportTypes.list` response; the server rejects IDs that are not in the current
non-deprecated catalog. Jobs remain `delayed` until a report arrives.
The producer-approved report is `channel_reach_combined_a1`; report-type IDs remain explicit configuration,
not an automatically selected default.
Its metrics are `video_thumbnail_impressions` and `video_thumbnail_impressions_ctr`; the CSV adapter
maps those exact official field names and preserves missing values as `null`.

Disconnect, export, and deletion are available at `/api/integrations/youtube/disconnect`,
`/api/integrations/youtube/export`, and `/api/integrations/youtube/data`. Export excludes credentials;
disconnect revokes the refresh token before removing the local token record while retaining a non-secret
historical connection receipt. OAuth provider error
descriptions are reduced to stable recovery categories before they are written to the local audit
trail or returned by integration routes.

## Recent Research

Last30Days is an internal producer-operated research tool, not a bundled application dependency.

- Accept a reviewed Markdown or JSON brief through a future authenticated import flow.
- Preserve every source URL, published/retrieved time, source status, and uncertainty note.
- Exclude its YouTube, YouTube-comment, transcript-scraping, cookie-reading, and any other source
  paths that have not passed a platform-policy review.

## Crawl4AI

Use Crawl4AI only through a server-side adapter after a source registry exists.

- Start from an explicit domain allowlist.
- Deny YouTube, Google, local addresses, private networks, file URLs, and redirect chains outside
  the allowlist.
- Respect robots.txt, source terms, concurrency limits, and retrieval timestamps.
- Save source evidence separately from any generated interpretation.

## Delivery gate

Before enabling any external adapter, verify:

1. Authentication and secrets stay server-side.
2. Users can see the source, data age, authorisation, and partial-coverage state.
3. A blocked, rate-limited, unavailable, or low-volume source cannot be represented as a negative result.
4. The production privacy policy covers every enabled data source.
