import type { PerformanceVideo } from "@/lib/creative-intelligence";
import type { PerformanceResponse } from "@/lib/data-contracts";
import { getPerformanceSnapshot } from "@/lib/producer-os-data";
import { getRecentVideoPerformance } from "@/lib/youtube-analytics";
import { getAuthorizedAccessToken, getStoredConnection } from "@/lib/youtube-oauth";
import { readWorkspaceStore } from "@/lib/local-store";
import { safeYouTubeProviderFailure } from "@/lib/provider-errors";

const DATA_API_URL = "https://www.googleapis.com/youtube/v3/videos";

export async function getPerformanceResponse(videoId?: string, mode: "auto" | "demo" | "live" = "auto"): Promise<PerformanceResponse> {
  const connection = await getStoredConnection();
  if (mode === "demo") {
    const snapshot = getPerformanceSnapshot(videoId);
    if (!snapshot) throw new Error("Performance video not found.");
    return snapshot;
  }
  if (!connection) {
    if (mode === "live") throw new Error("Live performance is unavailable until an owned YouTube channel is connected.");
    const snapshot = getPerformanceSnapshot(videoId);
    if (!snapshot) throw new Error("Performance video not found.");
    return snapshot;
  }
  const report = await getRecentVideoPerformance();
  const workspace = await readWorkspaceStore();
  const reachRow = workspace.reachJobs
    .filter((job) => !job.channelId || job.channelId === connection.channelId)
    .flatMap((job) => job.rows ?? [])
    .sort((a, b) => new Date(b.endDate ?? b.startDate ?? 0).getTime() - new Date(a.endDate ?? a.startDate ?? 0).getTime())
    .find((candidate) => candidate.videoId === (videoId ?? report.rows[0]?.videoId));
  const row = (videoId ? report.rows.find((candidate) => candidate.videoId === videoId) : report.rows[0]);
  if (!row) throw new Error("The authorised channel returned no video performance rows for the requested period.");
  const metadata = await fetchMetadata(row.videoId);
  const video = toPerformanceVideo(row.videoId, metadata, row, reachRow);
  return {
    video,
    channel: report.channel,
    dateRange: report.dateRange,
    receipt: {
      mode: "live",
      source: "YouTube Analytics API · reports",
      retrievedAt: report.retrievedAt,
      coverage: "partial",
      authorisation: "owned-channel",
      dataAge: `${report.dateRange.startDate} to ${report.dateRange.endDate}`,
      note: "Owned-channel Analytics values are private to the authorising channel. Reach metrics and retention require separate adapters.",
    },
    metricCoverage: {
      views: row.views === null ? "unavailable" : "live",
      estimatedMinutesWatched: row.estimatedMinutesWatched === null ? "unavailable" : "live",
      averageViewDuration: row.averageViewDuration === null ? "unavailable" : "live",
      averageViewPercentage: row.averageViewPercentage === null ? "unavailable" : "live",
      retention: "unavailable",
      impressions: reachRow?.impressions === null || reachRow?.impressions === undefined ? "delayed" : "live",
      ctr: reachRow?.ctr === null || reachRow?.ctr === undefined ? "delayed" : "live",
    },
  };
}

export async function getRetentionResponse(videoId: string) {
  const connection = await getStoredConnection();
  if (!connection) throw new Error("Retention is unavailable until an owned YouTube channel is connected.");
  const token = await getAuthorizedAccessToken();
  const url = new URL("https://youtubeanalytics.googleapis.com/v2/reports");
  url.search = new URLSearchParams({ ids: "channel==MINE", startDate: "2000-01-01", endDate: toIsoDate(new Date()), metrics: "audienceWatchRatio,relativeRetentionPerformance", dimensions: "elapsedVideoTimeRatio", filters: `video==${videoId}`, sort: "elapsedVideoTimeRatio", maxResults: "200" }).toString();
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  const payload = await response.json() as { columnHeaders?: Array<{ name?: string }>; rows?: Array<Array<string | number | null>>; error?: { message?: string } };
  if (!response.ok) throw new Error(safeYouTubeProviderFailure("YouTube Analytics API", "retention retrieval", response.status));
  const columns = payload.columnHeaders?.map((header) => header.name) ?? [];
  const index = (name: string) => columns.indexOf(name);
  const points = (payload.rows ?? []).flatMap((row) => {
    const ratio = numberAt(row[index("elapsedVideoTimeRatio")]);
    if (ratio === null) return [];
    return [{ elapsedVideoTimeRatio: ratio, audienceWatchRatio: numberAt(row[index("audienceWatchRatio")]), relativeRetentionPerformance: numberAt(row[index("relativeRetentionPerformance")]) }];
  });
  const metadata = await fetchMetadata(videoId);
  const durationSeconds = metadata.durationSeconds ?? 0;
  return {
    videoId,
    channelId: connection.channelId,
    points,
    normalizedPoints: points.flatMap((point) => point.audienceWatchRatio === null ? [] : [{ seconds: point.elapsedVideoTimeRatio * durationSeconds, percentage: point.audienceWatchRatio * 100 }]),
    receipt: { mode: "live" as const, source: "YouTube Analytics API · audience retention report", retrievedAt: new Date().toISOString(), coverage: points.length ? "live" as const : "unavailable" as const, authorisation: "owned-channel" as const, note: "Retention is only available for one authorised owned video at a time; no points are invented." },
    note: points.length ? "Normalized from the supplied elapsed-video-time ratios." : "The authorised source returned no retention points for this video.",
  };
}

function toPerformanceVideo(videoId: string, metadata: { title?: string; durationSeconds?: number }, row: { views: number | null; estimatedMinutesWatched: number | null; averageViewDuration: number | null; averageViewPercentage: number | null }, reachRow?: { impressions: number | null; ctr: number | null }): PerformanceVideo {
  const durationSeconds = metadata.durationSeconds ?? 0;
  return {
    id: videoId,
    title: metadata.title ?? `Owned video ${videoId}`,
    format: durationSeconds <= 60 ? "Short" : "Long-form",
    durationSeconds,
    views: row.views,
    averageViewDuration: row.averageViewDuration,
    impressions: reachRow?.impressions ?? null,
    ctr: reachRow?.ctr ?? null,
    averageViewPercentage: row.averageViewPercentage,
    estimatedMinutesWatched: row.estimatedMinutesWatched,
    baselineCtr: [null, null],
    baselineViewPercentage: [null, null],
    retention: [],
    diagnoses: [
      { label: "Click", state: "Evidence pending", body: "Reach and CTR are not supplied by the current Analytics query. Reporting API coverage is delayed until a reach report arrives." },
      { label: "Watch", state: row.averageViewPercentage === null ? "Evidence pending" : "Strong", body: row.averageViewPercentage === null ? "Average view percentage was not supplied by the authorised source." : "Average view percentage is an owned-channel signal; compare it with a like-for-like channel cohort before changing the edit." },
      { label: "Continue", state: "Evidence pending", body: "Retention requires a separate single-video query and is not inferred from average view percentage." },
      { label: "Next experiment", state: "Evidence pending", body: "Hold conclusions until the missing reach and retention evidence arrives." },
    ],
  };
}

async function fetchMetadata(videoId: string): Promise<{ title?: string; durationSeconds?: number }> {
  const token = await getAuthorizedAccessToken();
  const url = new URL(DATA_API_URL);
  url.search = new URLSearchParams({ part: "snippet,contentDetails", id: videoId }).toString();
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  const payload = await response.json() as { items?: Array<{ snippet?: { title?: string }; contentDetails?: { duration?: string } }>; error?: { message?: string } };
  if (!response.ok) throw new Error(safeYouTubeProviderFailure("YouTube Data API", "video metadata retrieval", response.status));
  const item = payload.items?.[0];
  return { title: item?.snippet?.title, durationSeconds: parseDuration(item?.contentDetails?.duration) };
}

function parseDuration(value?: string) {
  if (!value) return 0;
  const match = value.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  return Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
}

function numberAt(value: string | number | null | undefined) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function toIsoDate(value: Date) {
  return value.toISOString().slice(0, 10);
}
