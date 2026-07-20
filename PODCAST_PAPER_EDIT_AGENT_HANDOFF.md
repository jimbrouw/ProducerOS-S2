# Podcast Paper Edit for Premiere: AI Agent Handoff

Status: `scoped`

Prepared: 18 July 2026

## Decision

Build this as an **Edit Desk inside ProducerOS**, not as another standalone app and not as a clone of Throughline.

Use Throughline manually on one real episode first. That proof run should establish whether its six-beat paper edit and marker CSV save enough edit time to justify a native ProducerOS generator.

The first ProducerOS release should handle the reliable round trip:

1. Import a transcript exported from the synced Premiere sequence.
2. Preserve speaker labels and source timecodes.
3. Create or import a paper edit made from verbatim source ranges.
4. Let the producer approve, reject, and swap selects.
5. Export a paper edit document and Premiere marker CSV.
6. Record what was exported, by whom, and from which transcript version.

Do not build a Premiere extension in the first transcript bridge. Add sequence assembly as a separate, reversible phase after the paper-edit proof works. Do not upload full-resolution media or pretend the generated sequence is a finished edit.

## What was verified

Throughline describes its output as a production document rather than a screenplay. Its current structure is:

- Strategy Brief
- Hook
- Conflict
- Initiation
- Journey
- Resolution
- Jab
- Swap Shop of alternate verbatim quotes

Its own guide recommends opening the paper edit and source transcript side by side, pulling each timecoded quote, watching the assembly, then replacing weak beats from the Swap Shop. It also recommends Autopilot first and Co-Pilot when the first story spine misses something.

Observed in the live Throughline client on 18 July 2026:

- Text uploads include `.txt`, `.srt`, `.vtt`, `.csv`, and `.md`.
- A transcript-only upload can produce a paper edit, but click-to-source playback requires uploaded audio or video.
- Editor handoff exports include Markdown and an `EDL Markers (CSV)` file.
- The marker CSV contains `Marker Name`, `Description`, `In`, `Out`, `Duration`, and `Marker Type` columns.
- The export is a set of range markers. It is not an assembled Premiere timeline.

That is the gap we can close. ProducerOS can export an approved review-sequence manifest, and a small Premiere UXP panel can use that manifest to create a new selects sequence from the active source sequence. Adobe's current UXP API exposes project sequence creation, sequence editing actions, clip in/out actions, and marker actions. This route is promising for Premiere Pro 2026, but it still needs a real proof test on the user's installation.

The authenticated project workflow was not run because no account was created. Treat upload parsing, quote accuracy, marker import, pricing, and processing time as unverified until the proof run.

Adobe currently documents transcript export from Premiere in its native format, TXT, CSV, and SRT. V1 should use **CSV** because it offers the best chance of retaining structured time and speaker fields. Adobe also warns that importing a corrected TXT transcript is only for spelling corrections; deleting sections can break the import. A cut-down paper edit must therefore return as markers or selects, not as a replacement transcript.

Sources:

- [Throughline](https://throughline.film/)
- [Reading Your Paper Edit](https://throughline.film/learn/reading-your-paper-edit)
- [Autopilot vs. Co-Pilot](https://throughline.film/learn/autopilot-vs-copilot)
- [Adobe: Export transcripts](https://helpx.adobe.com/premiere/desktop/render-and-export/export-files/export-transcripts.html)
- [Adobe: Edit transcripts using Text-Based Editing](https://helpx.adobe.com/premiere/desktop/edit-projects/edit-video-using-text-based-editing/edit-transcripts-using-text-based-editing.html)
- [Adobe: Edit sequences using Text-Based Editing](https://helpx.adobe.com/premiere/desktop/edit-projects/edit-video-using-text-based-editing/edit-sequences-using-text-based-editing.html)

## Immediate workflow using Throughline

Use this before writing product code.

### In Premiere

1. Sync the interview and build the clean multicam or interview stringout.
2. Generate a **sequence transcript**, not a transcript from an unrelated source clip.
3. Correct guest names, technical terms, and obvious transcription mistakes.
4. Confirm that the host and guest have distinct speaker labels.
5. Note the sequence frame rate, drop-frame setting, and start timecode.
6. Export the transcript as CSV from `Text > Transcript > … > Export > Export to CSV file`.
7. Duplicate the sequence and name the duplicate `[EPISODE] — PAPER EDIT TEST`.

### In Throughline

1. Upload the CSV only. Do not upload media for the first test.
2. Create one narrowly defined deliverable:
   - a 45–90 second cold open, or
   - an 8–15 minute YouTube story cut.
3. Do not ask it to replace the full conversational podcast edit. Its six-beat structure is better used as the episode spine, cold open, trailer, or condensed YouTube version.
4. Add a short brief containing:
   - intended viewer;
   - target duration;
   - what the episode should make them feel or understand;
   - mandatory topics or exclusions;
   - whether host questions may remain in the cut.
5. Run Autopilot first.
6. Check every selected quote against the transcript.
7. Use Co-Pilot only if the story spine is wrong, rather than refining weak output indefinitely in chat.
8. Export the Markdown paper edit and marker CSV.

### Back in Premiere

1. Import the marker CSV into the duplicate sequence using the Premiere 2026 marker workflow.
2. Confirm ten marker ranges against the transcript and waveform.
3. Use Premiere Text-Based Editing to lift the approved source ranges into a selects sequence.
4. Watch the assembly for meaning, pacing, continuity, audio joins, and reaction shots.
5. Use Swap Shop quotes only when a beat is weak.
6. Keep the human editor responsible for pauses, interruptions, false starts, legal sensitivity, tone, multicam choices, music, and final pacing.

### Fast review sequence

Once the paper edit is approved, the preferred fast-review path is:

1. ProducerOS exports a JSON review-sequence manifest containing the source sequence ID, sequence timebase, approved ranges, beat labels, speaker names, and handle length.
2. A Premiere UXP panel is opened with the original synced sequence active.
3. The panel verifies that the source sequence ID and frame rate match the manifest.
4. The panel creates a new sequence named `[EPISODE] — PAPER EDIT REVIEW [version]`.
5. For each approved range, it finds the overlapping clips in the active sequence and inserts or clones the linked audio and video into the new sequence in paper-edit order.
6. It adds a marker for each beat with the beat name, speaker, source timecode, and quote text.
7. It adds a small handle before and after each range, defaulting to 1 second and allowing the editor to change it.
8. The editor reviews the assembled selects sequence, then returns to the original sequence for the real cut.

This sequence is a review aid. It may contain jump cuts, duplicated reactions, camera changes, and rough audio joins. It must never overwrite the source sequence.

If the UXP panel cannot safely identify the source clips, the fallback is still useful: import the range markers and use Premiere Text-Based Editing to build the selects manually.

If the marker CSV cannot be imported directly, record the exact Premiere error and stop. Do not compensate by building XML until the CSV contract has been understood.

## Product outcome

Add an **Edit Desk** route to ProducerOS. The visible outcome is a producer-controlled paper edit with traceable, timecoded selects that can be returned to Premiere.

The product promise should be:

> Find and organise the strongest interview moments without inventing dialogue or hiding where a quote came from.

## V1 scope

### Include

- One Premiere sequence transcript per edit.
- CSV import with a mapping and validation screen.
- Speaker renaming without changing source text.
- Story brief with target audience, goal, output type, and duration.
- Six editorial beats plus alternate quotes.
- Verbatim quote enforcement.
- Producer review states: `draft`, `approved`, `rejected`.
- Versioned paper edits.
- Markdown export.
- Premiere marker CSV export.
- Review-sequence manifest export for the Premiere UXP panel.
- A visible evidence receipt for source file, hash, import time, author, and output version.
- Local single-owner persistence first.

### Exclude

- Media upload or cloud transcoding.
- Direct control of Premiere from the web app.
- UXP sequence assembly in the first transcript-bridge release. This is a later, separately verified phase.
- Final Cut Pro XML, EDL timeline assembly, or automatic ripple edits.
- Word-level transcript editing.
- Automatic publication.
- Public transcript scraping.
- Undocumented Throughline APIs or browser automation.
- Copying Throughline's prompts, branding, interface, or proprietary teaching material.
- Multi-user production launch until the existing Clerk/Convex auth gate is live verified.

## Producer flow

### 1. New edit

Create an edit with:

- Episode title
- Deliverable: `cold-open`, `youtube-cut`, or `episode-spine`
- Target duration in seconds
- Audience
- Editorial goal
- Mandatory inclusions
- Exclusions or sensitivities
- Host questions: `keep`, `remove-where-possible`, or `editor-decides`

### 2. Import transcript

Accept CSV only in V1.

Show:

- detected headers;
- a ten-row preview;
- proposed mappings for speaker, text, in timecode, and out timecode;
- frame rate, drop-frame setting, and sequence start timecode;
- validation errors and precision warnings.

Never silently guess ambiguous mappings. The producer must confirm them.

### 3. Transcript review

Show the normalized transcript with speaker, in, out, and text. Allow speaker renaming only. Preserve the raw upload and its checksum.

Block paper-edit generation when:

- no text column is mapped;
- no usable start time exists;
- more than 5% of rows fail parsing;
- sequence frame rate or start timecode is missing;
- speaker labeling is required but unresolved.

### 4. Generate or import paper edit

V1 should support two paths behind the same interface:

- `external`: import a reviewed Throughline Markdown/marker export;
- `native`: call a configured model through the ProducerOS paper-edit engine.

Ship the external path first. Keep the native path behind a feature flag until a model provider, cost limit, and client-data policy are approved.

### 5. Review

Each beat must display:

- beat label;
- exact source quote;
- speaker;
- source in/out;
- estimated duration;
- source segment IDs;
- `verbatim`, `stitched`, or `invalid` integrity state;
- approve, reject, and swap controls.

The editor must be able to open the surrounding transcript context before approving a quote.

### 6. Export

Generate:

- `[episode]-paper-edit-v[number].md`
- `[episode]-premiere-markers-v[number].csv`
- an export receipt containing transcript version, paper-edit version, frame rate, timeline start, exporter, and time.

Do not label the CSV as a rough cut or timeline. Call it `Premiere range markers` in the ProducerOS interface.

## Canonical data contracts

Use strict TypeScript types. Do not expand the existing `ManualTranscriptEvidence` type into an unbounded catch-all.

```ts
type TranscriptImport = {
  id: string;
  episodeId: string;
  source: "premiere-sequence-csv";
  fileName: string;
  sha256: string;
  importedBy: string;
  importedAt: string;
  frameRate: 23.976 | 24 | 25 | 29.97 | 30 | 50 | 59.94 | 60;
  dropFrame: boolean;
  sequenceStartTimecode: string;
  rowCount: number;
  rejectedRowCount: number;
  status: "mapping" | "ready" | "invalid";
};

type TranscriptSegment = {
  id: string;
  transcriptId: string;
  index: number;
  speaker: string | null;
  text: string;
  sourceIn: string;
  sourceOut: string | null;
  startFrame: number;
  endFrame: number | null;
};

type PaperEdit = {
  id: string;
  episodeId: string;
  transcriptId: string;
  version: number;
  origin: "throughline-import" | "produceros-native";
  deliverable: "cold-open" | "youtube-cut" | "episode-spine";
  targetDurationSeconds: number;
  strategyBrief: string;
  status: "draft" | "in-review" | "approved" | "exported";
  createdAt: string;
  createdBy: string;
};

type PaperEditBeat = {
  id: string;
  paperEditId: string;
  beat: "hook" | "conflict" | "initiation" | "journey" | "resolution" | "jab";
  order: number;
  sourceRanges: Array<{
    segmentId: string;
    inFrame: number;
    outFrame: number;
  }>;
  integrity: "verbatim" | "stitched" | "invalid";
  reviewState: "draft" | "approved" | "rejected";
  reviewerNote?: string;
};

type AlternateQuote = {
  id: string;
  paperEditId: string;
  compatibleBeats: PaperEditBeat["beat"][];
  sourceRanges: PaperEditBeat["sourceRanges"];
  reviewState: "draft" | "approved" | "rejected";
};
```

For Convex, store transcript segments and beat ranges as child records. Do not put a growing transcript array in one Convex document. Do not place this feature in the YouTube-specific `youtubeWorkspaceRecords` table.

## Integrity rule for native AI

The model must select source IDs. It must not return authoritative quote text.

Input to the model:

- story brief;
- normalized segment IDs;
- speaker labels;
- exact segment text;
- time ranges.

Output from the model:

- strategy brief prose;
- beat type;
- ordered source segment/range IDs;
- short editorial reason;
- alternate source range IDs.

The server reconstructs the displayed quote from the source segments. If a model returns missing IDs, reversed ranges, out-of-bounds frames, or free-written dialogue, mark the beat `invalid` and do not export it.

Stitched quotes must remain visible as multiple source ranges. Never join separated statements and present them as one continuous quote.

## Timecode rules

Use frame math as the canonical representation. Milliseconds alone are not enough for drop-frame sequences.

- Preserve the original timecode string.
- Convert to an integer frame number using the confirmed frame rate and drop-frame setting.
- Export from frames back to Premiere timecode.
- Reject impossible values.
- Do not assume every sequence starts at `00:00:00:00`.
- If the transcript only has second precision, label the import `second-precision` and require a Premiere spot check before export.

## API plan

Follow the repository's existing authenticated Next route-handler pattern.

- `POST /api/edit-desk/transcripts/import`
- `POST /api/edit-desk/transcripts/:id/confirm-mapping`
- `GET /api/edit-desk/transcripts/:id`
- `POST /api/edit-desk/paper-edits`
- `POST /api/edit-desk/paper-edits/:id/import-throughline`
- `PATCH /api/edit-desk/paper-edits/:id/beats/:beatId`
- `POST /api/edit-desk/paper-edits/:id/export/markers`
- `GET /api/edit-desk/paper-edits/:id/export/review-sequence`
- `GET /api/edit-desk/paper-edits/:id/export/markdown`

Treat every `request.json()` value as `unknown` and validate it before use. Keep model keys, raw provider errors, and private transcript data server-side.

## Suggested file map

- `app/edit-desk/page.tsx`
- `app/edit-desk/[episodeId]/page.tsx`
- `app/edit-desk/components/transcript-import.tsx`
- `app/edit-desk/components/paper-edit-review.tsx`
- `app/api/edit-desk/...`
- `lib/podcast-edit-contracts.ts`
- `lib/premiere-transcript.ts`
- `lib/premiere-timecode.ts`
- `lib/premiere-marker-csv.ts`
- `lib/premiere-review-sequence.ts`
- `lib/paper-edit-engine.ts`
- `lib/podcast-edit-store.ts`
- `premiere-uxp/` (separate Premiere 25.6+ / 2026 panel, only after the web bridge is verified)
- `scripts/verify-podcast-edit.mjs`

Reuse the current ProducerOS typography, controls, evidence labels, and status language. Do not add the entire workflow to the existing `app/dashboard.tsx` monolith.

## Build order

### Phase 0: proof run

- Run one real Premiere CSV through Throughline.
- Keep the input CSV, paper edit Markdown, marker CSV, and Premiere import result as private test evidence.
- Record time spent before and after.
- Decide whether the six-beat output is useful for a cold open, YouTube cut, or full episode spine.

Exit gate: at least 8 of 10 sampled quote ranges land on the correct words, no quote is invented, and the marker CSV can be used in Premiere without manual timecode repair.

### Phase 1: local ProducerOS bridge

- Build CSV parsing, mapping, transcript review, Throughline output import, beat approval, and marker/Markdown export.
- Persist to a new local single-owner store under `.producer-os/`.
- Keep all statuses explicit: `fixture`, `imported`, `validated`, `invalid`, `approved`, `exported`.

Exit gate: a real Premiere transcript completes the full local round trip.

### Phase 2: review-sequence assembly

- Define a versioned review-sequence manifest.
- Build the smallest Premiere UXP panel that reads the manifest and creates a new sequence.
- Match the active source sequence ID, frame rate, and start timecode before making changes.
- Use an undoable transaction where the UXP API supports it.
- Clone or insert source track items with handles; never modify or delete the source sequence.
- Add beat markers and clear failure messages for ranges that cannot be matched.

Exit gate: one real episode produces a new review sequence with the correct approved ranges, linked audio/video, beat order, and markers.

### Phase 3: native AI behind a feature flag

- Add the source-ID selection contract.
- Add model cost and timeout limits.
- Add provider-neutral error receipts.
- Compare native output against the approved Throughline proof episode.

Exit gate: zero invented quote text across the test set and no invalid beat can be exported.

### Phase 4: managed storage

- Add authenticated, owner-isolated Convex tables with explicit validators and indexes.
- Store transcript segments as child documents.
- Add retention and deletion handling for transcript and paper-edit data.
- Complete a two-owner isolation test and a production deployment test.

Exit gate: Clerk identity reaches Convex, cross-owner reads fail, deletion removes the transcript and derived edits, and the production app is live verified.

## Verification

Add automated checks for:

- Premiere CSV header mapping;
- quoted commas and multiline cells;
- missing speakers;
- malformed and drop-frame timecodes;
- non-zero sequence start timecode;
- duplicate rows;
- transcript hash and version changes;
- model source IDs that do not exist;
- stitched quote visibility;
- marker CSV escaping;
- blocked export when any approved beat is invalid;
- no provider secret or raw provider error in API responses;
- owner isolation when Convex is enabled.

Run the existing checks plus:

```bash
npm run lint
./node_modules/.bin/tsc --noEmit
npm run test:creative
npm run test:analyzer
npm run test:secrets
npm run test:deployment
node --experimental-strip-types scripts/verify-podcast-edit.mjs
npm run build -- --webpack
```

Manual release check in Premiere Pro 2026:

1. Import markers into a duplicate sequence.
2. Spot-check ten in/out ranges at the project frame rate.
3. Confirm speaker and quote text appear in marker comments.
4. Build the six selects using Text-Based Editing.
5. Confirm the exported paper edit version matches the marker file version.
6. Run the UXP review-sequence action on a duplicate project and confirm the original sequence is unchanged.
7. Check that every approved beat appears in order with the expected handles and linked audio/video.

## Definition of done

The transcript bridge is `locally verified` when one real podcast episode moves from Premiere transcript CSV to approved ProducerOS paper edit to usable Premiere markers without invented dialogue or manual timecode repair.

The sequence-assembly phase is `locally verified` when that same episode creates a separate Premiere review sequence with the approved ranges in order, without changing the source sequence.

It is not `integrated/live verified` until the current Clerk/Convex production auth gate is completed. It is not `production proven` until an editor uses it on a real episode, measures the saved time, and ships the cut.

## Blockers the coding agent must not guess

- A private, representative Premiere CSV fixture is required before the parser contract can be frozen.
- The Premiere 2026 marker import route must be verified on the user's installation.
- The Premiere UXP panel must be tested against the user's actual synced sequence, including multicam or nested-clip behaviour.
- A model provider and client-data policy must be approved before native AI is enabled.
- Throughline has no verified public integration API. Do not reverse-engineer its authenticated endpoints.
