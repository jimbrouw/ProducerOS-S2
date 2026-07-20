import { signals } from "@/lib/creative-intelligence";
import type {
  EvidenceReceipt,
  SignalsResponse,
  VideoEvidence,
  WatchlistSource,
} from "@/lib/data-contracts";
import { addAuditEvent, readWorkspaceStore, updateWorkspaceStore } from "@/lib/local-store";
import { calculateOutlierAssessment } from "@/lib/outlier-scoring";
import { getAuthorizedAccessToken, getStoredConnection } from "@/lib/youtube-oauth";
import { summarizeSourceCoverage } from "./source-coverage";
import { safeYouTubeProviderFailure } from "@/lib/provider-errors";

const DATA_API_URL = "https://www.googleapis.com/youtube/v3";

type YouTubeChannel = {
  id: string;
  title: string;
  handle?: string;
  uploadsPlaylistId?: string;
};

type YouTubeVideo = {
  id: string;
  title: string;
  publishedAt: string;
  durationSeconds: number;
  views: number | null;
  likes: number | null;
  comments: number | null;
  thumbnailUrl?: string;
};

type DataApiAuth = { apiKey?: string; accessToken?: string };

export function getYouTubeDataApiKey() {
  return process.env.YOUTUBE_DATA_API_KEY?.trim() || null;
}

export function isDemoInput(input: string) {
  const normalized = input.trim().toLowerCase();
  return normalized === "demo" || normalized === "@demo" || normalized.startsWith("demo://");
}

export function parseChannelInput(input: string): { channelId?: string; handle?: string } | null {
  const value = input.trim();
  if (!value || isDemoInput(value)) return null;
  if (value.startsWith("@")) return { handle: value.slice(1) };
  let url: URL;
  try {
    url = new URL(value.startsWith("http") ? value : `https://${value}`);
  } catch {
    return null;
  }
  if (!/^(www\.)?youtube\.com$/i.test(url.hostname)) return null;
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0]?.toLowerCase() === "channel" && parts[1]) return { channelId: parts[1] };
  if (parts[0]?.startsWith("@")) return { handle: parts[0].slice(1) };
  if (parts[0] && !["watch", "shorts", "playlist", "results", "feed", "user"].includes(parts[0].toLowerCase())) return { handle: parts[0] };
  return null;
}

export async function addWatchlistSource(input: string, watchlist: string): Promise<{ source: WatchlistSource; videos: VideoEvidence[] }> {
  const now = new Date().toISOString();
  if (isDemoInput(input)) {
    const source = demoSource(input, watchlist, now);
    const videos = scoreVideoEvidence(source, demoVideos());
    await updateWorkspaceStore((store) => ({
      ...store,
      sources: [...store.sources.filter((item) => item.id !== source.id), { ...source, videosCount: videos.length }],
      videos: [...store.videos.filter((item) => item.sourceId !== source.id), ...videos],
    }));
    await addAuditEvent({ action: "refresh", sourceId: source.id, note: "Created the explicit ProducerOS demo source." });
    return { source: { ...source, videosCount: videos.length }, videos };
  }

  const parsed = parseChannelInput(input);
  if (!parsed) return persistBlockedSource(input, watchlist, "Unsupported source. Use a YouTube channel URL, @handle, or the explicit demo source.", "blocked");
  const auth = await getDataApiAuth();
  if (!auth) return persistBlockedSource(input, watchlist, "YouTube public ingestion is unavailable until YOUTUBE_DATA_API_KEY is configured or an owned OAuth channel is connected server-side.", "blocked");

  let channel: YouTubeChannel;
  try {
    channel = await fetchChannel(parsed, auth);
  } catch (error: unknown) {
    if (error instanceof SourceInputError) return persistBlockedSource(input, watchlist, error.message, error.coverage);
    return persistBlockedSource(input, watchlist, error instanceof Error ? error.message : "The official YouTube channel request failed.", "error");
  }
  const source: WatchlistSource = {
    id: `yt-${channel.id}`,
    input,
    channelId: channel.id,
    channelTitle: channel.title,
    handle: channel.handle,
    watchlist: watchlist || "Creative references",
    status: "connected",
    createdAt: now,
    updatedAt: now,
    videosCount: 0,
    receipt: receipt("live", "YouTube Data API · channels.list", "public", "Channel identity resolved through the official API."),
  };
  let publicVideos: YouTubeVideo[];
  try {
    publicVideos = await fetchVideos(channel, auth);
  } catch (error: unknown) {
    if (error instanceof SourceInputError) return persistBlockedSource(input, watchlist, error.message, error.coverage, channel.id, channel.title);
    return persistBlockedSource(input, watchlist, error instanceof Error ? error.message : "The official YouTube video request failed.", "error", channel.id, channel.title);
  }
  const sourceWithVideoReceipt = { ...source, receipt: receipt("live", "YouTube Data API · channels.list + playlistItems.list + videos.list", "public", "Channel identity and public video evidence were retrieved through the official API.") };
  const videos = scoreVideoEvidence(sourceWithVideoReceipt, publicVideos);
  const persisted = { ...sourceWithVideoReceipt, videosCount: videos.length, lastRefreshedAt: now, updatedAt: now };
  await updateWorkspaceStore((store) => ({
    ...store,
    sources: [...store.sources.filter((item) => item.id !== source.id), persisted],
    videos: [...store.videos.filter((item) => item.sourceId !== source.id), ...videos],
  }));
  await addAuditEvent({ action: "refresh", sourceId: source.id, channelId: source.channelId, note: `Fetched ${videos.length} public videos through the official YouTube Data API.` });
  return { source: persisted, videos };
}

export async function refreshWatchlistSource(sourceId: string) {
  const store = await readWorkspaceStore();
  const existing = store.sources.find((item) => item.id === sourceId);
  if (!existing) throw new SourceInputError("Watchlist source was not found.", "unavailable");
  if (existing.status === "demo") {
    const videos = scoreVideoEvidence(existing, demoVideos());
    const refreshed = { ...existing, videosCount: videos.length, updatedAt: new Date().toISOString(), lastRefreshedAt: new Date().toISOString(), receipt: receipt("demo", "ProducerOS representative fixture", "none", "Explicit demo source refreshed; this is not channel data.") };
    await updateWorkspaceStore((next) => ({ ...next, sources: next.sources.map((item) => item.id === sourceId ? refreshed : item), videos: [...next.videos.filter((item) => item.sourceId !== sourceId), ...videos] }));
    await addAuditEvent({ action: "refresh", sourceId, note: "Refreshed the explicit demo source." });
    return { source: refreshed, videos };
  }
  try {
    const parsed = parseChannelInput(existing.input);
    const auth = await getDataApiAuth();
    if (!parsed || !auth || !existing.channelId) throw new SourceInputError("Public refresh is blocked until the official YouTube Data API is configured or an owned OAuth channel is connected.", "blocked");
    const channel = await fetchChannel({ channelId: existing.channelId, handle: existing.handle }, auth);
    const videos = scoreVideoEvidence(existing, await fetchVideos(channel, auth));
    const refreshed = { ...existing, channelTitle: channel.title, videosCount: videos.length, updatedAt: new Date().toISOString(), lastRefreshedAt: new Date().toISOString(), receipt: receipt("live", "YouTube Data API · playlistItems.list + videos.list", "public", "Public video evidence refreshed idempotently by stable video ID.") };
    await updateWorkspaceStore((next) => ({ ...next, sources: next.sources.map((item) => item.id === sourceId ? refreshed : item), videos: [...next.videos.filter((item) => item.sourceId !== sourceId), ...videos] }));
    await addAuditEvent({ action: "refresh", sourceId, channelId: existing.channelId, note: `Refreshed ${videos.length} public videos through the official API.` });
    return { source: refreshed, videos };
  } catch (error: unknown) {
    const coverage = error instanceof SourceInputError ? error.coverage : "error" as const;
    const message = error instanceof Error ? error.message : "The official YouTube API refresh failed.";
    const failed = { ...existing, status: coverage === "blocked" ? "blocked" as const : coverage === "unavailable" ? "unavailable" as const : "error" as const, updatedAt: new Date().toISOString(), receipt: receipt("demo", "ProducerOS source refresh gate", "none", message, coverage), error: message };
    const currentVideos = store.videos.filter((video) => video.sourceId === sourceId);
    await updateWorkspaceStore((next) => ({ ...next, sources: next.sources.map((item) => item.id === sourceId ? failed : item) }));
    await addAuditEvent({ action: "refresh", sourceId, channelId: existing.channelId, note: `Source refresh retained ${coverage} coverage: ${message}` });
    return { source: failed, videos: currentVideos };
  }
}

export async function getSignalsResponse(): Promise<SignalsResponse> {
  const store = await readWorkspaceStore();
  if (store.sources.length) {
    const liveSourceCount = store.sources.filter((source) => source.status === "connected").length;
    const coverage = summarizeSourceCoverage(store.sources.map((source) => source.status));
    // Re-score cached public/demo videos on read so a formula-version change cannot
    // leave the dashboard displaying stale outlier values.
    const videos = store.sources.flatMap((source) => scoreVideoEvidence(source, store.videos
      .filter((video) => video.sourceId === source.id)
      .map((video) => ({ id: video.id, title: video.title, publishedAt: video.publishedAt, durationSeconds: video.durationSeconds, views: video.views, likes: video.likes, comments: video.comments, thumbnailUrl: video.thumbnailUrl }))));
    const note = coverage === "blocked" ? "A stored source is blocked; no demo videos were substituted." : coverage === "unavailable" ? "A stored source is unavailable; no demo videos were substituted." : coverage === "error" ? "A stored source failed; no demo videos were substituted." : coverage === "delayed" ? "A stored source is queued; evidence has not arrived yet." : "Cached evidence is shown with its original source receipt.";
    return { sources: store.sources, videos, receipt: { ...receipt(liveSourceCount ? "live" : "demo", "ProducerOS local source cache", liveSourceCount ? "public" : "none", note), coverage } };
  }
  const source = demoSource("demo", "Creative references", new Date().toISOString());
  const videos = scoreVideoEvidence(source, demoVideos());
  return { sources: [{ ...source, videosCount: videos.length }], videos, receipt: receipt("demo", "ProducerOS representative fixture", "none", "No source has been connected. Demo evidence is not channel data.") };
}

export function scoreVideoEvidence(source: WatchlistSource, videos: YouTubeVideo[]): VideoEvidence[] {
  const now = new Date();
  return videos.map((video) => {
    const format = video.durationSeconds <= 60 ? "Short" : "Long-form";
    const outlier = calculateOutlierAssessment(videos, video, source.channelTitle ?? "this source");
    const age = video.publishedAt ? formatAge(now.getTime() - new Date(video.publishedAt).getTime()) : undefined;
    return {
      id: video.id,
      sourceId: source.id,
      channelId: source.channelId ?? "demo-channel",
      channelTitle: source.channelTitle ?? "ProducerOS Demo Channel",
      title: video.title,
      publishedAt: video.publishedAt,
      durationSeconds: video.durationSeconds,
      format,
      views: video.views,
      likes: video.likes,
      comments: video.comments,
      thumbnailUrl: video.thumbnailUrl,
      outlier: { ...outlier, dataAge: age },
      receipt: source.receipt,
      unavailableFields: ["transcript", "impressions", "ctr"],
    } satisfies VideoEvidence;
  });
}

class SourceInputError extends Error {
  constructor(message: string, public readonly coverage: "blocked" | "unavailable" | "error") {
    super(message);
    this.name = "SourceInputError";
  }
}

export { SourceInputError };


function receipt(mode: "live" | "demo", source: string, authorisation: "public" | "none", note: string, coverage: EvidenceReceipt["coverage"] = mode): EvidenceReceipt {
  return { mode, source, retrievedAt: new Date().toISOString(), coverage, authorisation, note };
}

async function persistBlockedSource(input: string, watchlist: string, message: string, coverage: "blocked" | "unavailable" | "error", channelId?: string, channelTitle?: string) {
  const now = new Date().toISOString();
  const source: WatchlistSource = {
    id: `blocked-${stableInputId(input)}`,
    input,
    channelId,
    channelTitle,
    watchlist: watchlist || "Creative references",
    status: coverage === "error" ? "error" : coverage === "unavailable" ? "unavailable" : "blocked",
    createdAt: now,
    updatedAt: now,
    videosCount: 0,
    receipt: receipt("demo", "ProducerOS source policy gate", "none", message, coverage),
    error: message,
  };
  await updateWorkspaceStore((store) => ({ ...store, sources: [...store.sources.filter((item) => item.id !== source.id), source], videos: store.videos.filter((video) => video.sourceId !== source.id) }));
  await addAuditEvent({ action: "refresh", sourceId: source.id, note: `Source intake retained ${coverage} coverage: ${message}` });
  return { source, videos: [] };
}

function stableInputId(input: string) {
  return [...input].reduce((total, character) => (total * 31 + character.charCodeAt(0)) % 1_000_000, 17).toString(36);
}

function demoSource(input: string, watchlist: string, now: string): WatchlistSource {
  return { id: "demo-source", input, channelId: "demo-channel", channelTitle: "ProducerOS Demo Channel", watchlist: watchlist || "Creative references", status: "demo", createdAt: now, updatedAt: now, videosCount: 0, receipt: receipt("demo", "ProducerOS representative fixture", "none", "Explicit demo source; no YouTube request was made.") };
}

function demoVideos(): YouTubeVideo[] {
  return signals.map((signal, index) => ({
    id: `demo-video-${signal.id}`,
    title: signal.title,
    publishedAt: new Date(Date.now() - (index + 1) * 2 * 86_400_000).toISOString(),
    durationSeconds: signal.duration === "1:12" ? 72 : 60 - index * 5,
    views: parseViews(signal.views),
    likes: null,
    comments: null,
    thumbnailUrl: undefined,
  }));
}

function parseViews(value: string) {
  const match = value.match(/^([\d.]+)([MK])?$/i);
  if (!match) return null;
  const multiplier = match[2]?.toUpperCase() === "M" ? 1_000_000 : match[2]?.toUpperCase() === "K" ? 1_000 : 1;
  return Math.round(Number(match[1]) * multiplier);
}

async function fetchChannel(parsed: { channelId?: string; handle?: string }, auth: DataApiAuth): Promise<YouTubeChannel> {
  const params = new URLSearchParams({ part: "snippet,statistics,contentDetails" });
  if (parsed.channelId) params.set("id", parsed.channelId);
  else if (parsed.handle) params.set("forHandle", parsed.handle);
  else throw new SourceInputError("A channel ID or handle is required.", "blocked");
  const payload = await fetchJson(`${DATA_API_URL}/channels?${params}`, auth);
  const item = payload.items?.[0] as { id?: string; snippet?: { title?: string; customUrl?: string }; contentDetails?: { relatedPlaylists?: { uploads?: string } } } | undefined;
  if (!item?.id || !item.snippet?.title) throw new SourceInputError("YouTube did not return a permitted public channel for that input.", "unavailable");
  return { id: item.id, title: item.snippet.title, handle: item.snippet.customUrl, uploadsPlaylistId: item.contentDetails?.relatedPlaylists?.uploads };
}

async function fetchVideos(channel: YouTubeChannel, auth: DataApiAuth): Promise<YouTubeVideo[]> {
  if (!channel.uploadsPlaylistId) return [];
  const playlistParams = new URLSearchParams({ part: "contentDetails", playlistId: channel.uploadsPlaylistId, maxResults: "50" });
  const playlist = await fetchJson(`${DATA_API_URL}/playlistItems?${playlistParams}`, auth);
  const playlistItems = (playlist.items ?? []) as Array<{ contentDetails?: { videoId?: string } }>;
  const ids = playlistItems.map((item) => item.contentDetails?.videoId).filter(Boolean) as string[];
  if (!ids.length) return [];
  const videoParams = new URLSearchParams({ part: "snippet,statistics,contentDetails", id: ids.join(",") });
  const payload = await fetchJson(`${DATA_API_URL}/videos?${videoParams}`, auth);
  const videoItems = (payload.items ?? []) as Array<{ id?: string; snippet?: { title?: string; publishedAt?: string; thumbnails?: { medium?: { url?: string } } }; statistics?: { viewCount?: string; likeCount?: string; commentCount?: string }; contentDetails?: { duration?: string } }>;
  return videoItems.flatMap((item) => {
    if (!item.id || !item.snippet?.title || !item.snippet.publishedAt) return [];
    return [{ id: item.id, title: item.snippet.title, publishedAt: item.snippet.publishedAt, durationSeconds: parseDuration(item.contentDetails?.duration), views: toNumber(item.statistics?.viewCount), likes: toNumber(item.statistics?.likeCount), comments: toNumber(item.statistics?.commentCount), thumbnailUrl: item.snippet.thumbnails?.medium?.url }];
  });
}

async function fetchJson(url: string, auth: DataApiAuth): Promise<{ items?: unknown[]; error?: { message?: string } }> {
  const requestUrl = new URL(url);
  if (auth.apiKey) requestUrl.searchParams.set("key", auth.apiKey);
  const response = await fetch(requestUrl, { headers: auth.accessToken ? { Authorization: `Bearer ${auth.accessToken}` } : undefined, cache: "no-store" });
  const payload = await response.json() as { items?: unknown[]; error?: { message?: string } };
  if (!response.ok) throw new SourceInputError(safeYouTubeProviderFailure("YouTube Data API", "source request", response.status), response.status === 403 ? "blocked" : "error");
  return payload;
}

async function getDataApiAuth(): Promise<DataApiAuth | null> {
  const apiKey = getYouTubeDataApiKey();
  if (apiKey) return { apiKey };
  try {
    if (!await getStoredConnection()) return null;
    return { accessToken: await getAuthorizedAccessToken() };
  } catch {
    return null;
  }
}

function parseDuration(value?: string) {
  if (!value) return 0;
  const match = value.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  return Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
}

function toNumber(value?: string) {
  if (!value) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function formatAge(milliseconds: number) {
  const days = Math.max(0, Math.floor(milliseconds / 86_400_000));
  return days === 0 ? "today" : `${days}d old`;
}
