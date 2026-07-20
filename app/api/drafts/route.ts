import { randomUUID } from "node:crypto";
import type { DraftReceipt } from "@/lib/data-contracts";
import type { BrickDecision } from "@/lib/creative-intelligence";
import { buildOriginalDraft } from "@/lib/draft-generator";
import { addAuditEvent, readWorkspaceStore, updateWorkspaceStore } from "@/lib/local-store";
import { approvedDraftLockMessage } from "@/lib/draft-review";

export async function GET(request: Request) {
  const videoId = new URL(request.url).searchParams.get("videoId");
  const store = await readWorkspaceStore();
  return Response.json({ drafts: videoId ? store.drafts.filter((draft) => draft.videoId === videoId) : store.drafts }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const body = await request.json() as Partial<DraftReceipt>;
  if (!body.videoId || !body.topic?.trim()) return Response.json({ error: "videoId and topic are required." }, { status: 400 });
  const store = await readWorkspaceStore();
  const existing = body.id ? store.drafts.filter((draft) => draft.id === body.id).sort((a, b) => b.version - a.version)[0] : undefined;
  if (existing) {
    const lockMessage = approvedDraftLockMessage(existing.approvalState);
    if (lockMessage) return Response.json({ error: `${lockMessage} Create a new version instead.` }, { status: 409 });
  }
  const sourceVideo = store.videos.find((video) => video.id === body.videoId);
  const now = new Date().toISOString();
  const generated = buildOriginalDraft(body.topic, (body.decisions ?? {}) as Record<string, BrickDecision>);
  const draft: DraftReceipt = {
    id: existing?.id ?? randomUUID(), version: (existing?.version ?? 0) + 1, videoId: body.videoId, topic: body.topic, sourceMechanism: body.sourceMechanism ?? "Diagnosis → proof → rule → payoff", decisions: body.decisions ?? {}, evidenceRefs: body.evidenceRefs ?? [body.videoId], originalityGuardrail: body.originalityGuardrail ?? "Use original wording, footage, music, proof, and brand expression.", generatedTextStatus: body.generatedTextStatus ?? "pending-review", approvalState: "draft", createdAt: existing?.createdAt ?? now, updatedAt: now, receipt: { mode: sourceVideo?.receipt.mode ?? "demo", source: sourceVideo?.receipt.source ?? "ProducerOS draft workspace", retrievedAt: now, coverage: sourceVideo ? "partial" : "demo", authorisation: sourceVideo?.receipt.authorisation ?? "none", note: "Draft output remains producer-controlled and is not silently published or copied from source content." }, hook: body.hook ?? generated.hook, scriptDirection: body.scriptDirection ?? generated.scriptDirection,
  };
  await updateWorkspaceStore((current) => ({ ...current, drafts: [...current.drafts.filter((item) => !(item.id === draft.id && item.version === draft.version)), draft] }));
  await addAuditEvent({ action: "draft-save", draftId: draft.id, note: `Saved draft ${draft.id}, version ${draft.version}.` });
  return Response.json(draft, { status: 201, headers: { "Cache-Control": "no-store" } });
}
