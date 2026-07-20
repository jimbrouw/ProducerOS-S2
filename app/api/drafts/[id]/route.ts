import { addAuditEvent, readWorkspaceStore, updateWorkspaceStore } from "@/lib/local-store";
import { approvedDraftLockMessage } from "@/lib/draft-review";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json() as { approvalState?: "draft" | "approved" | "rejected"; reviewerNote?: string };
  const store = await readWorkspaceStore();
  const existing = store.drafts.filter((draft) => draft.id === id).sort((a, b) => b.version - a.version)[0];
  if (!existing) return Response.json({ error: "Draft was not found." }, { status: 404 });
  const lockMessage = approvedDraftLockMessage(existing.approvalState);
  if (lockMessage) return Response.json({ error: lockMessage }, { status: 409 });
  const next = { ...existing, approvalState: body.approvalState ?? existing.approvalState, updatedAt: new Date().toISOString(), receipt: { ...existing.receipt, note: body.reviewerNote ? `${existing.receipt.note} Reviewer note: ${body.reviewerNote}` : existing.receipt.note } };
  await updateWorkspaceStore((current) => ({ ...current, drafts: current.drafts.map((draft) => draft.id === id && draft.version === existing.version ? next : draft) }));
  await addAuditEvent({ action: body.approvalState === "approved" ? "draft-approve" : "draft-save", draftId: id, note: `Draft ${id} moved to ${next.approvalState}.` });
  return Response.json(next, { headers: { "Cache-Control": "no-store" } });
}
