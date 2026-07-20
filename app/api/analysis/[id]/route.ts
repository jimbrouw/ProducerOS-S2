import { addAuditEvent, readWorkspaceStore, updateWorkspaceStore } from "@/lib/local-store";
import type { BrickObservation } from "@/lib/data-contracts";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json() as { observations?: BrickObservation[]; reviewState?: "draft" | "approved" | "rejected"; reviewerNote?: string };
  const store = await readWorkspaceStore();
  const existing = store.analyses.find((analysis) => analysis.id === id);
  if (!existing) return Response.json({ error: "Brick analysis was not found." }, { status: 404 });
  if (body.observations && (body.observations.length !== 7 || new Set(body.observations.map((observation) => observation.id)).size !== 7)) return Response.json({ error: "A seven-brick analysis must contain exactly one observation for each brick." }, { status: 400 });
  if (body.observations?.some((observation) => observation.evidenceRefs.length === 0 && observation.sourceType !== "producer-observation")) return Response.json({ error: "Every non-producer observation must include at least one evidence reference." }, { status: 400 });
  if (body.observations?.some((observation) => observation.sourceType === "owned-performance" && existing.receipt.authorisation !== "owned-channel")) return Response.json({ error: "Owned-performance observations require an owned-channel evidence receipt." }, { status: 400 });
  if (body.observations?.some((observation) => observation.sourceType === "public-signal" && existing.receipt.authorisation !== "public")) return Response.json({ error: "Public-signal observations require a public source evidence receipt." }, { status: 400 });
  const now = new Date().toISOString();
  const observations = (body.observations ?? existing.observations).map((observation) => body.reviewState ? { ...observation, reviewState: body.reviewState, reviewedAt: now, reviewerNote: body.reviewerNote } : observation);
  const next = { ...existing, observations, updatedAt: now };
  await updateWorkspaceStore((current) => ({ ...current, analyses: current.analyses.map((analysis) => analysis.id === id ? next : analysis) }));
  await addAuditEvent({ action: "analysis-update", note: `Updated brick analysis ${id}; review state ${body.reviewState ?? "edited"}.` });
  return Response.json(next, { headers: { "Cache-Control": "no-store" } });
}
