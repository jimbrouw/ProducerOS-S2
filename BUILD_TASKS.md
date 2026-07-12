# ProducerOS V1. BUILD TASKS

For Sonnet / Codex execution. One task per session. Read
PRODUCEROS_V1_BUILD_PROMPT.md before every task; it is the constitution.

## HOW TO RUN A TASK

- Do ONLY the task named. Do not scaffold future tasks.
- Every task ends with: code compiles, tests for that task pass,
  a 5-line summary of what changed and what the next task needs to know.
- If a task reveals a spec conflict, STOP and flag it. Do not improvise scope.
- Never commit secrets. Env vars go in .env.example with comments.

---

## EPIC 0. FOUNDATION

**T01. Repo scaffold**
Next.js App Router + TypeScript strict + Tailwind + shadcn/ui + ESLint/Prettier.
Folder structure: /app, /lib/adapters, /lib/skills, /lib/db, /prompts, /tests.
Accept: dev server runs, one placeholder page, lint passes.

**T02. Supabase schema + migrations**
All tables from build prompt §5, with RLS policies, indexes, and the standard
columns (created_at, updated_at, created_by, organisation_id).
Accept: migrations run clean on fresh DB, RLS blocks cross-org reads in a test.

**T03. Auth**
Supabase magic-link auth, session handling, protected routes, single-org-per-user
for V1 (schema supports multi-org, UI does not).
Accept: sign in/out works, unauthenticated users bounced from app routes.

---

## EPIC 1. CORE CRUD

**T04. Shows + hosts**
Show CRUD with all settings fields (tone, audience, briefing length/tone,
themes, topics to avoid, sponsors, custom instructions). Host CRUD linked to show.
Accept: create/edit/list works, settings persist, RLS verified.

**T05. Guests + episodes**
Guest CRUD (all fields incl. status enum: proposed → contacted → booked →
research in progress → brief ready → sent to host → recorded → published).
Episode CRUD linking show + guest + recording date.
Accept: status transitions work, guest list filterable by status.

**T06. Dashboard**
Upcoming recordings, research in progress, briefs awaiting approval,
recent deliveries. Read-only aggregation, no new logic.
Accept: renders correctly against seed data.

---

## EPIC 2. AI CORE

**T07. LLM provider abstraction**
/lib/ai: provider interface, Anthropic implementation, per-skill model config,
retry with backoff, structured-output helper (Zod parse + one repair retry),
token/latency logging to workflow_runs.
Accept: unit tests with mocked provider; a bad JSON response gets one repair attempt then fails loudly.

**T08. Prompt registry**
/prompts as versioned files, prompt_versions table, loader that stamps every
workflow_run with the prompt version used. No prompt strings in code.
Accept: changing a prompt file creates a new version row on next use.

**T09. Web research adapter**
Research interface + Anthropic web search implementation. Returns raw findings
as candidate claims: text, source URL, retrieval date.
Accept: mocked tests + one live smoke test behind an env flag.

**T10. Guest Research Skill**
Pipeline: input (guest fields + producer links/notes + show memory hits) →
research adapter → structured claims stored in research_claims + guest_sources.
Every claim: source URL, retrieval date, confidence flag. No source = not stored.
Accept: research run on seed guest produces inspectable claims with sources; a claim without a URL is rejected by validation.

**T11. Angle + Question skills**
Interview Angle Skill (ranked angles + overused topics) and Question Writer
Skill (six groups + follow-ups), both consuming stored claims only.
Accept: outputs validate against Zod schemas; questions reference claims, not invented facts.

**T12. Briefing Writer Skill + brief storage**
Producer brief generated into briefs + brief_sections (one row per section,
per build prompt §6.4 structure). Source list assembled from claims.
Accept: full brief generated for seed guest, every factual sentence traceable to a claim id.

---

## EPIC 3. EDITOR + APPROVAL

**T13. Brief editor UI**
Section blocks: Edit (rich text), Lock, Regenerate-this-section, Approve-brief.
Regeneration never touches locked sections and never silently overwrites edits
(diff + confirm). Audit log rows for every action.
Accept: lock survives regeneration; edit-then-regenerate prompts for confirmation.

**T14. Host Brief Skill + editor**
Short host brief (5 facts, 3 angles, 10 questions, fallbacks) generated from
the APPROVED producer brief only. Same editor components.
Accept: cannot generate host brief from an unapproved producer brief.

---

## EPIC 4. ADAPTERS (the interchangeability layer)

**T15. Adapter interfaces + registry**
IngestAdapter, DeliveryAdapter, DataFeedAdapter interfaces per build prompt §2.
Config-driven registry so shows select adapters in settings. ManualIngestAdapter
(the guest form) as the trivial first implementation.
Accept: core skills compile with zero imports from any concrete adapter.

**T16. Notion delivery adapter**
Publishes approved host brief as a Notion page (blocks: facts, angles,
questions, fallbacks, recording date). Flow: preview → confirm → publish →
delivery row with status + page URL. Notion API token per org, encrypted.
Accept: seed brief lands in a test Notion workspace; nothing publishes without the confirm step; failure stores status=failed with error.

**T17. Notion ingest adapter**
Pull guest rows from a configured Notion database into guests (mapped fields,
dedupe on name+show, import preview before commit).
Accept: import from test database creates/updates guests correctly, no dupes.

**T18. PCS race data feed adapter**
DataFeedAdapter implementation: Apify actor call (HTTP, org token) primary,
direct fetch fallback, results cached in feed_results keyed by race URL + date.
Accept: mocked Apify response stored and retrievable; live smoke test behind env flag; rate-limit + cache respected.

**T19. Race Data Skill**
Feed JSON → race context block: top-10 table, storylines, Specialized-equipped
teams flagged from the team bike field. [DATA MISSING] for absent fields.
Injected into research input when a show has the feed enabled.
Accept: brief for a cycling show contains race context; brief for a non-feed show is unchanged; missing bike data yields [DATA MISSING], never a guess.

---

## EPIC 5. SHOW MEMORY

**T20. Memory write path**
On approval/delivery: guest, claims, approved questions, brief summary →
show_memory_items + embeddings (pgvector), with metadata (show, guest, episode,
date, content type).
Accept: approving a brief creates memory items; embeddings queryable.

**T21. Memory read path**
Show Memory Skill: hybrid retrieval (vector + metadata filters, never
vector-only) feeding T10 research input ("host interviewed X before",
"topic covered in episode N"). Plus a simple memory search page.
Accept: researching guest B after guest A surfaces the connection in B's brief.

---

## EPIC 6. HARDENING + SHIP

**T22. Tests + fixtures**
Critical-path tests: research pipeline, approval gates, adapter registry,
RLS. Fixture set: one fictional show, host, two guests, one race feed result.
Accept: CI green; approval-gate tests prove nothing external happens unapproved.

**T23. Seed + demo workflow**
Seed script builds the fictional podcast; scripted demo: create show → guest →
research → edit → approve → host brief → publish to Notion → memory search.
Accept: demo runs end to end on a fresh install in under 15 minutes.

**T24. Deploy + docs**
Vercel + Supabase deploy instructions, .env.example, README (setup, adapters,
adding a new adapter, known limitations, V2 recommendations: Slack + email
adapters, transcript module, TTS module, WhatsApp last).
Accept: a new developer can deploy from the README alone.

---

## SEQUENCE RULE

T01→T14 are strictly ordered. T15-T19 after T14. T20-T21 after T16.
T22-T24 last. The vertical slice = T01-T16 (with T15). Everything else waits
until the slice demos clean.
