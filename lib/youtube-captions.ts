import { randomUUID } from "node:crypto";
import type { ManualTranscriptEvidence } from "@/lib/data-contracts";
import { addAuditEvent, readWorkspaceStore, updateWorkspaceStore } from "@/lib/local-store";
import { getAuthorizedAccessToken, getStoredConnection } from "@/lib/youtube-oauth";
import { safeYouTubeProviderFailure } from "@/lib/provider-errors";
import { captionTextToPlainText } from "@/lib/caption-text";

const DATA_API_URL = "https://www.googleapis.com/youtube/v3";
export const YOUTUBE_CAPTIONS_SCOPE = "https://www.googleapis.com/auth/youtube.force-ssl";

export type OwnedCaptionTrack = {
  id: string;
  language?: string;
  name?: string;
  trackKind?: string;
  isDraft?: boolean;
  lastUpdated?: string;
};

type CaptionErrorCoverage = "blocked" | "unavailable" | "error";

export class CaptionError extends Error {
  public readonly coverage: CaptionErrorCoverage;
  public readonly status: number;

  constructor(message: string, coverage: CaptionErrorCoverage, status = coverage === "blocked" ? 403 : 502) {
    super(message);
    this.name = "CaptionError";
    this.coverage = coverage;
    this.status = status;
  }
}

export async function listOwnedCaptionTracks(videoId: string) {
  const connection = await requireCaptionConnection();
  await assertOwnedVideo(videoId, connection.channelId);
  const token = await getAuthorizedAccessToken();
  const url = new URL(`${DATA_API_URL}/captions`);
  url.search = new URLSearchParams({ part: "id,snippet", videoId }).toString();
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  const payload = await response.json() as { items?: Array<{ id?: string; snippet?: { language?: string; name?: string; trackKind?: string; isDraft?: boolean; lastUpdated?: string } }> };
  if (!response.ok) throw new CaptionError(safeYouTubeProviderFailure("YouTube Data API", "caption listing", response.status), response.status === 403 ? "blocked" : "error", response.status);
  const tracks = (payload.items ?? []).flatMap((item) => item.id ? [{ id: item.id, language: item.snippet?.language, name: item.snippet?.name, trackKind: item.snippet?.trackKind, isDraft: item.snippet?.isDraft, lastUpdated: item.snippet?.lastUpdated }] : []);
  return { videoId, tracks, receipt: { mode: "live" as const, source: "YouTube Data API · captions.list", retrievedAt: new Date().toISOString(), coverage: tracks.length ? "live" as const : "unavailable" as const, authorisation: "owned-channel" as const, note: tracks.length ? "Caption tracks were listed for the verified owned video; download is limited to a selected track." : "The owned video has no caption tracks available through the authorised API." } };
}

export async function downloadOwnedCaption(videoId: string, captionId: string) {
  const listing = await listOwnedCaptionTracks(videoId);
  const track = listing.tracks.find((candidate) => candidate.id === captionId);
  if (!track) throw new CaptionError("The selected caption track is not associated with this owned video.", "blocked", 400);
  const token = await getAuthorizedAccessToken();
  const response = await fetch(`${DATA_API_URL}/captions/${encodeURIComponent(captionId)}?tfmt=vtt`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!response.ok) throw new CaptionError(safeYouTubeProviderFailure("YouTube Data API", "caption download", response.status), response.status === 403 ? "blocked" : "error", response.status);
  const text = captionTextToPlainText(await response.text());
  if (!text) throw new CaptionError("The selected caption track contained no readable transcript text.", "unavailable", 422);
  const connection = await getStoredConnection();
  if (!connection) throw new CaptionError("The owned YouTube connection is no longer available; reconnect before saving captions.", "blocked");
  const suppliedAt = new Date().toISOString();
  const transcript: ManualTranscriptEvidence = { id: randomUUID(), videoId, text, author: connection.channelTitle, suppliedAt, captionId: track.id, language: track.language, trackKind: track.trackKind, receipt: { mode: "live", source: "YouTube Data API · captions.download", retrievedAt: suppliedAt, coverage: "live", authorisation: "owned-channel", note: "Downloaded through the authorised owned-channel captions API. ProducerOS did not scrape a public transcript." } };
  await updateWorkspaceStore((store) => ({ ...store, transcripts: [...store.transcripts, transcript] }));
  await addAuditEvent({ action: "analysis-update", channelId: connection.channelId, note: `Stored owned caption evidence ${transcript.id}; no public transcript scraping was used.` });
  return transcript;
}

async function requireCaptionConnection() {
  const connection = await getStoredConnection();
  if (!connection) throw new CaptionError("Owned captions are unavailable until a YouTube channel is connected.", "blocked");
  if (!connection.scopes.includes(YOUTUBE_CAPTIONS_SCOPE)) throw new CaptionError("Reconnect YouTube to grant the approved owned-caption permission before requesting captions.", "blocked");
  return connection;
}

async function assertOwnedVideo(videoId: string, channelId: string) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) throw new CaptionError("The video id is not a valid YouTube video id.", "blocked", 400);
  const token = await getAuthorizedAccessToken();
  const url = new URL(`${DATA_API_URL}/videos`);
  url.search = new URLSearchParams({ part: "snippet", id: videoId }).toString();
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  const payload = await response.json() as { items?: Array<{ snippet?: { channelId?: string } }> };
  if (!response.ok) throw new CaptionError(safeYouTubeProviderFailure("YouTube Data API", "owned-video verification", response.status), response.status === 403 ? "blocked" : "error", response.status);
  if (payload.items?.[0]?.snippet?.channelId !== channelId) throw new CaptionError("Caption access is limited to videos owned by the connected channel.", "blocked", 403);
}

export async function listStoredTranscripts(videoId?: string) {
  const store = await readWorkspaceStore();
  return videoId ? store.transcripts.filter((transcript) => transcript.videoId === videoId) : store.transcripts;
}
