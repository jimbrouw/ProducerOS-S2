# ProducerOS V1. MASTER BUILD PROMPT (revised)

Use this as the single source of truth for building ProducerOS Version 1.
It replaces producerOS_PLANING.MD. The original doc contradicted itself
(full spec vs "scrappy" appendix). This version resolves every conflict.
Where this doc and any older doc disagree, this doc wins.

You are a senior product engineer. Build exactly what is in scope. Nothing else.

---

## 1. WHAT PRODUCEROS V1 IS

A producer workspace that turns a guest name into an approved briefing,
publishes it to Notion, and remembers everything for next time.

ProducerOS does not replace the producer. It does the research, drafting
and formatting; the producer edits, approves and delivers. Nothing leaves
the system without explicit producer approval.

The core claim to test:

> Can ProducerOS cut guest-preparation from hours to ~15 minutes while
> improving what the host receives?

---

## 2. V1 SCOPE. FINAL DECISIONS (do not relitigate)

### IN

- Auth (Supabase, magic link)
- Shows, hosts, guests, episodes (CRUD)
- Guest research workflow with source provenance
- Producer brief (full) and host brief (short), both editable
- Section-level edit, lock, and regenerate
- Delivery via adapter pattern. V1 ships ONE adapter: **Notion**
- Data feeds via adapter pattern. V1 ships ONE feed: **ProCyclingStats race results** (for cycling shows; feeds are per-show optional)
- Show memory (pgvector + metadata retrieval)
- Approval gates + audit log

### OUT of V1 (build as later modules, do not scaffold now)

- WhatsApp anything, including voice notes
- Text-to-speech and voice cloning
- Transcript processing, show notes, chapters
- Clip suggestions (this lives in ClipShip, a separate tool; do not duplicate)
- Promotional/social content generation
- Guest outreach or discovery
- n8n, Teams, Slack (Slack is the SECOND delivery adapter, post-V1)
- Mobile apps, analytics, multi-language

### THE INTERCHANGEABILITY RULE (core architecture requirement)

Every input and every output goes through an adapter interface.
The research/briefing core must never know which platform is on either side.

```ts
// Ingest side
interface IngestAdapter {
  pullGuests(showId: string): Promise<GuestInput[]>;
}
// Delivery side
interface DeliveryAdapter {
  deliverBriefing(req: {
    destination: string;
    recipient: string;
    content: BriefingPayload;
    attachments?: FileRef[];
  }): Promise<DeliveryResult>;
}
// Data feed side
interface DataFeedAdapter {
  fetchContext(config: FeedConfig, episode: Episode): Promise<FeedResult>;
}
```

V1 implementations: NotionIngestAdapter, NotionDeliveryAdapter,
PcsRaceFeedAdapter, plus a ManualIngestAdapter (the web form).
Slack, email, Teams, WhatsApp, Dropbox, Drive = later adapters, same interfaces.

---

## 3. THE V1 VERTICAL SLICE (build this first, end to end)

```text
Create show
→ Add guest (form or Notion pull)
→ Research guest (web research + optional race data feed)
→ Generate producer brief
→ Edit, lock sections, approve
→ Generate host brief (short version)
→ Publish to Notion (host-facing page)
→ Save everything to show memory
```

Do not start memory search UI, feeds beyond PCS, or a second delivery
adapter until this slice works with seed data.

---

## 4. STACK. FINAL DECISIONS

- Next.js (App Router) + TypeScript strict + Tailwind + shadcn/ui
- Supabase: Postgres, Auth, Storage, pgvector, RLS on every table
- AI: Anthropic API primary, behind a provider abstraction
  (model configurable per skill; briefs default to a Sonnet-class model)
- Web research: Anthropic web search tool primary; abstraction allows
  Tavily/Exa swap
- Notion: official Notion API (this is deployed software, not an MCP client)
- Background jobs: simple DB-backed job table + Vercel cron. No n8n in V1.
- Deploy: Vercel + Supabase

---

## 5. DATA MODEL (minimum tables)

users, organisations, organisation_members, shows, hosts, guests, episodes,
guest_sources, research_runs, research_claims, briefs, brief_sections,
interview_questions, data_feeds, feed_results, deliveries, show_memory_items,
embeddings, workflow_runs, prompt_versions, audit_logs

Every table: created_at, updated_at, created_by, organisation_id,
show_id where relevant, status fields, approval fields. RLS everywhere.
Source provenance: every research claim stores source URL + retrieval date.

Removed from the original doc's table list (out of V1): audio_briefings,
transcripts, transcript_segments, clip_candidates, generated_assets, messages
(deliveries table replaces messages).

---

## 6. AI SKILLS (each: input schema, output schema, Zod validation, versioned prompt, logs, test fixture)

1. **Guest Research Skill** — web research, returns claims each with source URL, retrieval date, confidence flag. Never fabricates. Uncertain = flagged.
2. **Interview Angle Skill** — ranked angles, strongest first, plus overused-topics list.
3. **Question Writer Skill** — grouped questions (warm open / career / deeper / topical / personal-appropriate / closing) + follow-ups.
4. **Briefing Writer Skill** — producer brief from research: Guest Snapshot, Why Now, Key Talking Points, Angles (ranked), Avoid Repeating, Useful Connections, Questions, Follow-ups, Sensitive Areas, Source List.
5. **Host Brief Skill** — the short version: five key facts, three strong angles, ten questions, emergency fallbacks. One screen.
6. **Show Memory Skill** — retrieval: has the host met this guest, covered this topic, asked this question before. pgvector + metadata filters (never vector-only).
7. **Race Data Skill** (feed-driven, cycling shows only) — turns PCS feed JSON into a race context block for the brief: top-10 result, storylines, Specialized-equipped teams flagged FROM DATA. `[DATA MISSING]` where absent. Never guesses results or bike sponsors.

Prompts stored in /prompts, versioned in prompt_versions, never hardcoded.

---

## 7. DATA FEEDS MODULE (kept from prior work, now formalised)

Per-show optional context feeds, configured in show settings.

V1 feed: ProCyclingStats race results.

- Primary route: Apify actor `lexis-solutions/procyclingstats-com-scraper`
  called via HTTP with an org-level Apify token; results stored in feed_results.
- Fallback route: direct page fetch + parse (brittle; behind the same adapter).
- Facts: PCS has no official public API. All routes are wrappers/scrapers over
  public pages; respect PCS terms, cache results, never hammer the site.
- PCS team pages expose bike sponsor (e.g. "bike": "Specialized"); the Race
  Data Skill uses this to flag sponsor-relevant teams from data, not guesswork.

The adapter interface means a football feed, news feed, or Drive folder feed
can be added later without touching the core.

---

## 8. APPROVAL GATES AND ETHICS (non-negotiable)

Producer approval required before: finalising research, approving questions,
publishing anything to Notion or any external surface.

- The AI prepares drafts. It never communicates externally on its own.
- Never overwrite human edits without confirmation. Locked sections are immutable to regeneration.
- No fabricated facts. No concealed uncertainty. No scraping private accounts.
- Row-level security, encrypted secrets, audit log on every generate/edit/approve/deliver event, user deletion, data export.

---

## 9. INTERFACE (do not over-design)

Nav: Dashboard / Shows / Guests / Episodes / Briefings / Memory / Settings

- Dashboard: upcoming recordings, research in progress, briefs awaiting approval, recent deliveries
- Guest page: details, sources, brief, questions, delivery status, related episodes
- Brief editor: section blocks with Edit / Lock / Regenerate-section / Approve
- Delivery screen: preview → Send to Notion → confirm → status stored

---

## 10. ACCEPTANCE CRITERIA (V1 complete when a producer can)

1. Sign in
2. Create a show and host
3. Add a guest (form) and pull guests from a Notion database
4. Run research and inspect every source
5. Edit, lock and regenerate brief sections
6. Approve the producer brief
7. Generate and edit the host brief
8. Attach a race data feed to a show and see race context in a brief
9. Publish the approved host brief to Notion
10. Search show memory and see prior-episode connections in new research
11. See a full audit trail

---

## 11. FIRST TASK FOR THE BUILDING MODEL

Produce, in order: concise architecture → schema + migrations → folder
structure → adapter interfaces → then IMPLEMENT the vertical slice.
Do not describe the whole platform. Build the slice.
Work from BUILD_TASKS.md one task at a time.
