import { disconnectYouTube, getStoredConnection, safeOAuthFailure } from "@/lib/youtube-oauth";
import { addAuditEvent, updateWorkspaceStore } from "@/lib/local-store";

export async function POST() {
  const connection = await getStoredConnection();
  try {
    await disconnectYouTube();
    const disconnectedAt = new Date().toISOString();
    await updateWorkspaceStore((store) => ({ ...store, connectionState: { state: "disconnected", occurredAt: disconnectedAt, connection: connection ?? undefined, note: "Google token revoked and local token record removed; the non-secret connection receipt remains." } }));
    await addAuditEvent({ action: "disconnect", note: "Revoked the Google refresh token and removed the encrypted local token record." });
    return Response.json({ state: "disconnected", connection: connection ? { channelId: connection.channelId, channelTitle: connection.channelTitle, scopes: connection.scopes } : undefined, message: "The YouTube channel was disconnected and its local token record was removed." }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: `${safeOAuthFailure("disconnect")} Retry after checking the server-side Google configuration.` }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
