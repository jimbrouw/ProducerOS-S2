import { randomUUID } from "node:crypto";
import { disconnectYouTube, getStoredConnection, safeOAuthFailure } from "@/lib/youtube-oauth";
import { updateWorkspaceStore } from "@/lib/local-store";

export async function DELETE() {
  const connection = await getStoredConnection();
  try {
    await disconnectYouTube();
  } catch {
    return Response.json({ error: `${safeOAuthFailure("disconnect")} No local data was deleted.` }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
  const deletedAt = new Date().toISOString();
  await updateWorkspaceStore((current) => ({
    sources: [], videos: [], analyses: [], drafts: [], reachJobs: [], transcripts: [],
    connectionState: { state: "disconnected", occurredAt: deletedAt, connection: connection ?? undefined, note: "Analyzer data deleted; the non-secret connection receipt and deletion audit remain without private source content." },
    audit: [...current.audit, { id: randomUUID(), action: "delete", occurredAt: deletedAt, note: "Deleted local analyzer source, performance, analysis, draft, and reach data. Secret material was not included." }],
  }));
  return Response.json({ state: "deleted", deletedAt, message: "Local analyzer data was deleted. The deletion receipt remains in the local audit trail." }, { headers: { "Cache-Control": "no-store" } });
}
