import { randomUUID } from "node:crypto";
import { getStoredConnection } from "@/lib/youtube-oauth";
import { addAuditEvent, readWorkspaceStore } from "@/lib/local-store";

export async function GET() {
  const store = await readWorkspaceStore();
  const connection = await getStoredConnection();
  const event = await addAuditEvent({ action: "export", channelId: connection?.channelId, note: "Exported non-secret connection and analyzer data; tokens are never included." });
  const reachJobs = connection ? store.reachJobs.filter((job) => !job.channelId || job.channelId === connection.channelId) : [];
  return Response.json({ exportedAt: event.occurredAt, exportId: randomUUID(), connection: connection ? { channelId: connection.channelId, channelTitle: connection.channelTitle, connectedAt: connection.connectedAt, refreshedAt: connection.refreshedAt, scopes: connection.scopes } : null, workspace: { sources: store.sources, videos: store.videos, analyses: store.analyses, drafts: store.drafts, reachJobs, transcripts: store.transcripts, audit: [...store.audit, event] } }, { headers: { "Cache-Control": "no-store", "Content-Disposition": "attachment; filename=produceros-youtube-export.json" } });
}
