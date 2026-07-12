Use this as the master build prompt for Codex or Claude Code.

# Build ProducerOS Version 1

You are a senior product engineer and AI systems architect.

Build the first working version of **ProducerOS**, an AI-assisted podcast production workflow for professional producers, hosts, radio presenters, musicians, DJs and production companies.

ProducerOS must not replace the human producer.

Its purpose is to help the producer complete research, preparation, briefing and post-production tasks much faster, while keeping the producer in control of all final outputs and communication with the host.

The producer should be able to review, edit and approve everything before it is sent.

---

# 1. Product Summary

ProducerOS is an AI production assistant that helps a human producer:

- research podcast guests
- prepare interview briefs
- generate talking points and questions
- convert written research into short audio briefings
- deliver approved briefings to hosts through WhatsApp
- retain a searchable memory of guests, episodes and previous conversations
- process completed episode transcripts
- generate clips, show notes and promotional content

The host should not need to use a new app.

The host mainly receives:

- WhatsApp messages
- WhatsApp voice notes
- calendar information
- links to relevant materials

The producer uses the ProducerOS interface.

---

# 2. Version 1 Goal

Build a functional internal tool that can be used by a real podcast production company.

Version 1 should prove this workflow:

1. A producer creates a show.
2. The producer adds a guest and recording date.
3. ProducerOS researches the guest.
4. ProducerOS creates a structured research brief.
5. ProducerOS creates suggested interview angles and questions.
6. ProducerOS generates a concise audio briefing script.
7. The producer edits and approves the script.
8. ProducerOS converts the approved script into an audio file.
9. The producer sends the audio briefing and summary to the host through WhatsApp.
10. After recording, the producer uploads or imports a transcript.
11. ProducerOS creates show notes, chapters, clip suggestions and promotional copy.
12. All guest and episode information is saved into the show’s memory.

Do not build a full podcast recording or editing platform.

Do not attempt to replace Riverside, Descript, Premiere Pro or existing recording tools.

ProducerOS should sit around those tools and coordinate the workflow.

---

# 3. Primary Users

## Producer

The main user of the software.

The producer:

- creates shows
- adds guests
- reviews research
- edits briefs
- approves audio briefings
- sends materials to hosts
- uploads transcripts
- reviews post-production outputs

## Host

The host does not need a ProducerOS account in Version 1.

The host receives:

- text summaries
- audio briefings
- links
- reminders

These should be delivered through WhatsApp where possible.

## Administrator

For Version 1, the producer and administrator may be the same account.

---

# 4. Core Product Principle

ProducerOS must make the producer look more prepared, not make the AI visible.

The workflow should feel like:

> The producer prepared and sent an excellent briefing.

Not:

> An AI agent contacted the host.

All generated work must remain editable and require producer approval before external delivery.

Do not automatically contact guests or hosts without explicit approval.

---

# 5. Version 1 Features

## 5.1 Authentication

Build secure authentication.

Preferred stack:

- Supabase Auth
- email magic link or email and password
- basic organisation support if practical

Each user should only access their own shows and content.

---

## 5.2 Show Management

The producer can create and manage a show.

Each show should include:

- show name
- description
- host name
- host WhatsApp number
- host email
- show tone
- target audience
- typical episode length
- preferred briefing length
- preferred briefing tone
- recurring themes
- topics to avoid
- sponsor information
- custom production instructions

Allow the producer to edit these settings.

---

## 5.3 Guest Management

The producer can create a guest record.

Fields:

- full name
- role or profession
- organisation
- website
- social links
- Wikipedia or biography link
- recording date
- episode theme
- notes from producer
- guest contact details
- status

Suggested statuses:

- proposed
- contacted
- booked
- research in progress
- brief ready
- sent to host
- recorded
- published

---

## 5.4 Guest Research Workflow

Create a research workflow that uses public sources.

Research should include:

- concise biography
- current role
- recent projects
- recent interviews
- relevant news
- notable career moments
- useful personal or professional context
- previous podcast appearances
- potentially overused interview topics
- less obvious interview angles
- controversies or sensitive areas requiring caution
- connections to the host
- connections to previous show episodes
- suggested source links

Use current web research where available.

Every factual claim should retain its source URL and retrieval date.

The producer should be able to inspect sources.

Do not fabricate facts.

Clearly flag uncertain claims.

---

## 5.5 Research Brief

Generate a structured producer brief.

The brief should include:

### Guest Snapshot

A short summary of who the guest is and why they matter.

### Why Now

Why this interview is timely.

### Key Talking Points

The most useful themes for the episode.

### Strong Interview Angles

Ranked from strongest to weakest.

### Avoid Repeating

Questions or topics the guest is asked constantly.

### Useful Connections

Links between the guest, host, show history or previous episodes.

### Suggested Questions

Organised into:

- warm opening questions
- career questions
- deeper questions
- topical questions
- personal but appropriate questions
- closing questions

### Follow-up Prompts

Potential follow-ups based on likely answers.

### Sensitive Areas

Potential reputational, legal or personal risks.

### Source List

Every source used.

The brief must be editable.

---

## 5.6 Audio Briefing Generator

The main differentiating feature is a personalised audio briefing.

Create a workflow that converts the approved research brief into a natural spoken summary.

The producer selects:

- 2-minute briefing
- 5-minute briefing
- 10-minute briefing

The generated script should sound like a producer briefing a host, not like an encyclopaedia.

Example tone:

> Morning Huey. Tomorrow you’ve got Sarah Jones. There are three angles worth focusing on...

The script should:

- lead with the most useful information
- avoid reading long biographies
- identify three to five strong angles
- mention useful connections
- suggest fallback questions
- mention sensitive areas briefly
- sound natural when spoken
- avoid unnecessary jargon

The producer must be able to edit the script before audio generation.

---

## 5.7 Voice Generation

Convert approved briefing scripts into audio.

Version 1 should support:

- a standard synthetic voice
- optional producer voice cloning where the producer has supplied explicit consent and valid voice samples

The system must never clone a voice without explicit consent.

Preferred providers may include:

- OpenAI text-to-speech
- ElevenLabs
- another configurable provider

Build the voice layer behind an abstraction so providers can be changed later.

Output:

- MP3 or M4A file
- duration
- creation date
- associated guest and episode

---

## 5.8 WhatsApp Delivery

Integrate WhatsApp using an approved provider.

Preferred options:

- Meta WhatsApp Cloud API
- Twilio WhatsApp
- another provider with a documented API

The producer should be able to send:

- a short text summary
- the audio briefing
- a link to the detailed brief
- recording date and time

The message must not send automatically.

Required flow:

1. Producer reviews content.
2. Producer clicks Send.
3. Confirmation screen appears.
4. Producer confirms.
5. Message is sent.
6. Delivery status is stored.

Store:

- recipient
- timestamp
- message content
- delivery status
- related guest
- related episode

If direct WhatsApp voice-note formatting is not technically possible, send the audio as an attached audio file with a clear message.

---

## 5.9 Producer Notes and Human Overrides

The producer must be able to:

- add private notes
- rewrite AI-generated sections
- remove unwanted facts
- lock approved sections
- regenerate one section without replacing the entire brief
- add custom questions
- change tone
- change briefing duration
- approve or reject outputs

Never overwrite human edits without confirmation.

---

## 5.10 Episode Management

Each episode should contain:

- show
- guest
- working title
- recording date
- publication date
- status
- research brief
- audio briefing
- producer notes
- transcript
- generated post-production assets
- source files or links

---

## 5.11 Transcript Import

Allow the producer to:

- paste a transcript
- upload TXT
- upload DOCX
- upload SRT
- upload VTT
- upload JSON transcript
- optionally connect Riverside later

For Version 1, manual upload is acceptable.

Parse speaker names and timestamps where available.

---

## 5.12 Post-Production Outputs

From the transcript, generate:

### Show Notes

A concise episode summary.

### Chapter Markers

Timestamped sections.

### Title Options

At least 10 options with different styles.

### Episode Description

Short and long versions.

### Clip Suggestions

For each clip:

- start timestamp
- end timestamp
- speaker
- transcript excerpt
- reason it is strong
- suggested hook
- suggested caption
- estimated platform fit

Rank clips by:

- insight
- emotion
- humour
- controversy
- shareability
- relevance to the target audience

### Promotional Content

Generate:

- Instagram caption
- LinkedIn post
- X post
- YouTube description
- newsletter copy
- short website article

All outputs must remain editable.

---

# 6. Show Memory

Create a searchable memory for each show.

Store:

- guests
- transcripts
- briefs
- approved questions
- episode summaries
- topics
- recurring themes
- sponsors
- producer notes
- host preferences
- previous references to people and subjects

When researching a new guest, the system should retrieve relevant show history.

Examples:

- the host mentioned this guest previously
- the host interviewed a collaborator
- the same topic was covered recently
- the guest connects to a previous episode
- a suggested question duplicates a previous conversation

Use embeddings and retrieval where appropriate.

Preferred implementation:

- Supabase Postgres
- pgvector
- structured metadata
- chunked transcript embeddings

Do not rely only on vector search.

Use metadata filters such as:

- show ID
- guest ID
- episode ID
- date
- speaker
- topic
- content type

---

# 7. AI Architecture

Use multiple focused workflows rather than one giant prompt.

Suggested services or skills:

## Guest Research Skill

Finds and organises reliable guest information.

## Source Verification Skill

Checks claims, dates and source quality.

## Interview Angle Skill

Finds strong and less obvious conversation angles.

## Question Writer Skill

Creates host-appropriate interview questions.

## Briefing Writer Skill

Turns research into a concise producer brief.

## Audio Script Skill

Converts the brief into a natural spoken briefing.

## Transcript Analyst Skill

Processes the completed episode transcript.

## Clip Finder Skill

Finds and ranks useful clip moments.

## Repurposing Skill

Creates platform-specific promotional content.

## Show Memory Skill

Retrieves relevant previous episodes and context.

Each skill should have:

- a clear input schema
- a clear output schema
- validation
- versioning
- logs
- error handling
- test fixtures

Use structured JSON outputs where practical.

---

# 8. Human Approval Gates

The following actions require explicit producer approval:

- finalising research
- approving interview questions
- generating final audio
- sending WhatsApp messages
- contacting guests
- publishing content
- exporting promotional copy

The AI may prepare drafts automatically.

It must not publish or communicate externally without approval.

---

# 9. Suggested Technical Stack

Use this stack unless a better reason is documented.

## Frontend

- Next.js
- TypeScript
- React
- Tailwind CSS
- shadcn/ui

## Backend

- Next.js server actions or API routes
- Supabase
- PostgreSQL
- pgvector

## AI

- OpenAI API
- Anthropic API
- provider abstraction layer
- configurable model selection

## Automation

- n8n where useful
- background job queue
- webhook support

## Voice

- OpenAI text-to-speech or ElevenLabs
- provider abstraction

## Messaging

- Meta WhatsApp Cloud API or Twilio WhatsApp

## File Storage

- Supabase Storage

## Deployment

- Vercel
- Supabase

---

# 10. Data Model

Create a clean relational schema.

Minimum tables:

- users
- organisations
- organisation_members
- shows
- hosts
- guests
- episodes
- guest_sources
- research_runs
- research_claims
- briefs
- brief_sections
- interview_questions
- audio_briefings
- transcripts
- transcript_segments
- clip_candidates
- generated_assets
- messages
- show_memory_items
- embeddings
- workflow_runs
- prompt_versions
- audit_logs

Include:

- created_at
- updated_at
- created_by
- organisation_id
- show_id where relevant
- status fields
- approval fields
- source provenance

Use row-level security.

---

# 11. Interface

Keep the interface simple.

## Main Navigation

- Dashboard
- Shows
- Guests
- Episodes
- Briefings
- Memory
- Settings

## Dashboard

Show:

- upcoming recordings
- research in progress
- briefs awaiting approval
- messages ready to send
- recent transcripts
- post-production tasks

## Guest Page

Show:

- guest details
- research sources
- generated brief
- questions
- audio briefing
- WhatsApp delivery
- related episodes

## Episode Page

Show:

- preparation
- transcript
- show notes
- chapters
- clip suggestions
- promotional content
- export options

Do not over-design Version 1.

Optimise for speed and clarity.

---

# 12. Workflow Example

## Before Recording

1. Producer adds guest.
2. Producer adds recording date.
3. Research workflow runs.
4. Sources and claims are stored.
5. Guest brief is generated.
6. Producer edits and approves.
7. Audio script is generated.
8. Producer edits and approves.
9. Audio file is created.
10. Producer sends it to the host through WhatsApp.

## After Recording

1. Producer uploads transcript.
2. Transcript is parsed.
3. Episode summary is created.
4. Chapters are generated.
5. Clip candidates are ranked.
6. Promotional assets are generated.
7. Producer edits and exports approved outputs.
8. Episode knowledge is added to show memory.

---

# 13. Non-Goals for Version 1

Do not build:

- audio recording
- video recording
- multitrack editing
- automatic video clipping
- a public podcast hosting platform
- an RSS hosting service
- advanced CRM
- automatic guest outreach
- automatic publishing
- real-time AI co-hosting
- complex analytics
- mobile apps
- multi-language support unless easy

Version 1 is an internal producer workflow tool.

---

# 14. Security and Ethics

Implement:

- secure authentication
- row-level security
- encrypted secrets
- clear source provenance
- user deletion
- data export
- audit logs
- consent tracking for voice cloning
- human approval before communication
- clear separation between private notes and host-facing content

Do not:

- scrape private accounts
- impersonate people without consent
- send messages without approval
- invent guest information
- conceal uncertain claims
- expose one client’s data to another

---

# 15. Build Order

Build in this order.

## Phase 1: Foundation

- project setup
- Supabase schema
- authentication
- show management
- guest management
- episode management

## Phase 2: Research

- guest research workflow
- source storage
- structured briefs
- editable question generation

## Phase 3: Audio Briefings

- audio script generation
- producer editing
- text-to-speech
- audio storage
- playback

## Phase 4: WhatsApp

- message preview
- approval flow
- sending
- status tracking

## Phase 5: Transcript Processing

- transcript upload
- parsing
- show notes
- chapters
- titles
- clip suggestions
- promotional content

## Phase 6: Show Memory

- embeddings
- retrieval
- previous episode connections
- memory search interface

## Phase 7: Hardening

- tests
- validation
- logs
- retries
- security review
- deployment documentation

---

# 16. Required Deliverables

Produce:

1. Working application.
2. Database schema and migrations.
3. Environment variable template.
4. Setup instructions.
5. Deployment instructions.
6. API integration documentation.
7. Prompt and skill definitions.
8. Structured output schemas.
9. Seed data for a fictional podcast.
10. Tests for critical workflows.
11. A demo workflow using one fictional guest.
12. Known limitations list.
13. Version 2 recommendations.

---

# 17. Coding Standards

Use:

- TypeScript strict mode
- clear types
- schema validation with Zod
- modular services
- provider abstractions
- reusable UI components
- database migrations
- structured logging
- error boundaries
- retry logic for external APIs
- idempotent background jobs

Avoid:

- large unstructured files
- hardcoded prompts
- hardcoded API providers
- silent failures
- storing secrets in source control
- coupling business logic directly to UI components

Prompts should be stored separately and versioned.

---

# 18. Acceptance Criteria

ProducerOS Version 1 is complete when a producer can:

1. Sign in.
2. Create a show.
3. Add a host.
4. Add a guest.
5. Run guest research.
6. inspect research sources.
7. Edit and approve a guest brief.
8. Generate and edit an audio briefing script.
9. Generate an audio file.
10. Send the approved briefing through WhatsApp.
11. Upload an episode transcript.
12. Generate show notes and chapters.
13. Generate ranked clip suggestions.
14. Generate promotional copy.
15. Search previous show knowledge.
16. See a full audit trail of generated, edited and sent content.

---

# 19. First Task

Start by producing:

1. A concise technical architecture.
2. The database schema.
3. The project folder structure.
4. The main workflows.
5. The API/provider abstractions.
6. The implementation plan divided into small build tasks.
7. The first working vertical slice.

The first vertical slice should be:

> Create show → add guest → generate research brief → edit brief → generate audio briefing → play audio.

Do not begin with WhatsApp, transcript processing or advanced memory until this vertical slice works.

After presenting the architecture, begin implementing the project rather than only describing it.

The first vertical slice is the key constraint. It stops the model from trying to build the entire platform at once and gives you something testable quickly.

Drop WhatsApp and voice notes from Version 1.

The scrappiest useful version is:

> **A producer workspace that turns a guest name into an approved briefing, then posts it into Slack, Teams or email.**

## ProducerOS V1

### Input

The producer provides:

- Show
- Host
- Guest name
- Recording date
- A few links or notes
- Desired interview angle

### ProducerOS generates

1. **Guest research**

   - Current work
   - Recent interviews
   - Relevant background
   - Reliable sources
   - Sensitive areas

2. **Producer briefing**

   - Why this guest matters now
   - Best conversation angles
   - Questions and follow-ups
   - Topics to avoid
   - Links to previous episodes

3. **Host briefing**

   - A much shorter, readable version
   - Five key facts
   - Three strong angles
   - Ten suggested questions
   - Emergency fallback prompts

4. **Delivery draft**

   - Formats the approved briefing for Slack, Teams or email
   - Producer reviews and sends it

5. **Show memory**

   - Saves the guest, sources, questions and briefing
   - Uses previous episodes when preparing future guests

## Best delivery layer

### Start with Slack

Slack is the easiest proof-of-concept:

- Incoming webhooks can post formatted messages.
- A Slack app can send messages to channels, private channels and direct conversations.
- Interactive buttons can support actions such as **Approve**, **Rewrite**, or **Send to host**. ([Slack API][1])

### Add Teams second

Teams is viable, especially for production companies already using Microsoft 365, but its bot, Graph and permissions setup is generally heavier. Teams supports bot conversations and file delivery, so it is a sensible second connector rather than the first. ([Microsoft Learn][2])

### Keep the delivery layer interchangeable

Build one internal action:

```ts
deliverBriefing({
  destination,
  recipient,
  content,
  attachments,
});
```

Then implement adapters:

```text
Slack adapter
Teams adapter
Email adapter
WhatsApp adapter — later
```

The research and briefing system should not know which communication platform is being used.

## Even scrappier implementation

You may not need a full web application initially.

### Producer interface

Use a simple internal page or form:

```text
Guest name
Recording date
Show
Research links
Producer notes
[Generate briefing]
```

### Output screen

```text
Research
Host brief
Questions
Sources

[Edit]
[Regenerate section]
[Approve]
[Send to Slack]
```

### Stack

- Next.js interface
- Supabase database
- OpenAI or Claude for generation
- Tavily, Exa or another research API
- Slack webhook/app
- Vercel deployment
- Optional n8n for scheduled jobs

You could also build the first internal test with:

- Airtable or Notion as the producer database
- n8n as the workflow engine
- Claude or OpenAI API
- Slack as the interface

That is faster, but it will become awkward once you need permissions, source tracking, revisions and multiple clients.

## What to remove from V1

Remove:

- Voice cloning
- Text-to-speech
- WhatsApp
- Live transcription
- Automated guest discovery
- Guest outreach
- Social media generation
- Clip finding
- Riverside integration
- Complex analytics
- Full autonomous agents

Those are separate modules, not foundations.

## First vertical slice

Build only this:

```text
Create show
→ Add guest
→ Research guest
→ Generate producer brief
→ Edit and approve
→ Generate host version
→ Send to Slack
→ Save to show memory
```

That is enough to test the core claim:

> Can ProducerOS reduce a producer’s guest-preparation work from hours to about 15 minutes while improving what the host receives?

## Product summary

**ProducerOS V1 helps a human producer research a guest, turn that research into an editable interview briefing and deliver the approved version through the team’s existing communication platform.**

It is not yet an agent living inside Slack. Slack is simply the delivery surface. The producer remains visibly responsible for the final work.

[1]: https://api.slack.com/messaging/sending?utm_source=chatgpt.com "Sending and scheduling messages | Slack Developer Docs"
[2]: https://learn.microsoft.com/en-us/microsoftteams/platform/resources/bot-v3/bot-conversations/bots-conversations?utm_source=chatgpt.com "Send and receive messages with a bot - Teams"
