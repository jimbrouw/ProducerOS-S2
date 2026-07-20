import { randomUUID } from "node:crypto";
import type { ManualTranscriptEvidence } from "@/lib/data-contracts";
import { addAuditEvent, readWorkspaceStore, updateWorkspaceStore } from "@/lib/local-store";

export async function GET(request: Request) {
  const videoId = new URL(request.url).searchParams.get("videoId");
  const store = await readWorkspaceStore();
  return Response.json({ transcripts: videoId ? store.transcripts.filter((transcript) => transcript.videoId === videoId) : store.transcripts }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const body = await request.json() as { videoId?: string; text?: string; author?: string };
  if (!body.videoId || !body.text?.trim() || !body.author?.trim()) return Response.json({ error: "videoId, transcript text, and the supplying author are required." }, { status: 400 });
  const suppliedAt = new Date().toISOString();
  const transcript: ManualTranscriptEvidence = { id: randomUUID(), videoId: body.videoId, text: body.text, author: body.author, suppliedAt, receipt: { mode: "live", source: "Producer-supplied manual transcript", retrievedAt: suppliedAt, coverage: "live", authorisation: "manual-import", note: "This evidence was supplied by a producer. ProducerOS did not fetch captions or scrape a public transcript." } };
  await updateWorkspaceStore((store) => ({ ...store, transcripts: [...store.transcripts, transcript] }));
  await addAuditEvent({ action: "analysis-update", note: `Stored producer-supplied transcript evidence ${transcript.id}; no caption adapter was used.` });
  return Response.json(transcript, { status: 201, headers: { "Cache-Control": "no-store" } });
}
