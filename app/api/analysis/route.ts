import { randomUUID } from "node:crypto";
import { defaultBricks } from "@/lib/creative-intelligence";
import type { BrickAnalysisRecord, BrickObservation } from "@/lib/data-contracts";
import { addAuditEvent, readWorkspaceStore, updateWorkspaceStore } from "@/lib/local-store";

export async function GET(request: Request) {
  const videoId = new URL(request.url).searchParams.get("videoId");
  const store = await readWorkspaceStore();
  return Response.json({ analyses: videoId ? store.analyses.filter((analysis) => analysis.videoId === videoId) : store.analyses }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const body = await request.json() as { videoId?: string; observations?: BrickObservation[] };
  if (!body.videoId) return Response.json({ error: "videoId is required." }, { status: 400 });
  const store = await readWorkspaceStore();
  const sourceVideo = store.videos.find((video) => video.id === body.videoId);
  const previous = store.analyses.filter((analysis) => analysis.videoId === body.videoId).sort((a, b) => b.version - a.version)[0];
  const observations = body.observations ?? defaultBricks.map((brick) => ({ ...brick, evidenceRefs: [body.videoId as string], sourceType: sourceVideo ? "public-signal" as const : "producer-observation" as const, reviewState: "draft" as const }));
  if (observations.length !== 7 || new Set(observations.map((observation) => observation.id)).size !== 7) return Response.json({ error: "A seven-brick analysis must contain exactly one observation for each brick." }, { status: 400 });
  if (observations.some((observation) => observation.evidenceRefs.length === 0 && observation.sourceType !== "producer-observation")) return Response.json({ error: "Every non-producer observation must include at least one evidence reference." }, { status: 400 });
  if (observations.some((observation) => observation.sourceType === "owned-performance" && sourceVideo?.receipt.authorisation !== "owned-channel")) return Response.json({ error: "Owned-performance observations require an owned-channel evidence receipt." }, { status: 400 });
  if (observations.some((observation) => observation.sourceType === "public-signal" && sourceVideo?.receipt.authorisation !== "public")) return Response.json({ error: "Public-signal observations require a public source evidence receipt." }, { status: 400 });
  const now = new Date().toISOString();
  const analysis: BrickAnalysisRecord = { id: randomUUID(), videoId: body.videoId, version: (previous?.version ?? 0) + 1, observations, createdAt: now, updatedAt: now, receipt: { mode: sourceVideo?.receipt.mode ?? "demo", source: sourceVideo?.receipt.source ?? "ProducerOS producer observation", retrievedAt: now, coverage: sourceVideo ? "partial" : "demo", authorisation: sourceVideo?.receipt.authorisation ?? "none", note: "Brick observations are inspectable interpretations. Source creator intent is not asserted." } };
  await updateWorkspaceStore((current) => ({ ...current, analyses: [...current.analyses, analysis] }));
  await addAuditEvent({ action: "analysis-update", sourceId: sourceVideo?.sourceId, note: `Saved brick analysis ${analysis.id}, version ${analysis.version}.` });
  return Response.json(analysis, { status: 201, headers: { "Cache-Control": "no-store" } });
}
