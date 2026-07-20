import { getAuthorizedAccessToken, getStoredConnection } from "@/lib/youtube-oauth";
import { parseVideoPerformanceRows, type LivePerformanceRow } from "@/lib/analytics-parser";
import { safeYouTubeProviderFailure } from "@/lib/provider-errors";

const YOUTUBE_ANALYTICS_URL = "https://youtubeanalytics.googleapis.com/v2/reports";

export type { LivePerformanceRow } from "@/lib/analytics-parser";

export type LivePerformanceReport = {
  channel: { id: string; title: string };
  dateRange: { startDate: string; endDate: string };
  retrievedAt: string;
  rows: LivePerformanceRow[];
  coverage: {
    retention: "not supplied by this targeted query";
    impressionsAndCtr: "require an approved Reporting API report and may arrive later";
  };
};

type AnalyticsPayload = {
  columnHeaders?: Array<{ name?: string }>;
  rows?: Array<Array<string | number | null>>;
  error?: { message?: string };
};

export async function getRecentVideoPerformance(days = 28): Promise<LivePerformanceReport> {
  const connection = await getStoredConnection();
  if (!connection) throw new Error("No authorised YouTube channel is connected.");
  const endDate = new Date();
  endDate.setUTCDate(endDate.getUTCDate() - 2);
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - days + 1);
  const url = new URL(YOUTUBE_ANALYTICS_URL);
  url.search = new URLSearchParams({
    ids: "channel==MINE",
    startDate: toIsoDate(startDate),
    endDate: toIsoDate(endDate),
    metrics: "views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage",
    dimensions: "video",
    sort: "-views",
    maxResults: "25",
  }).toString();

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${await getAuthorizedAccessToken()}` },
    cache: "no-store",
  });
  const payload = await response.json() as AnalyticsPayload;
  if (!response.ok) throw new Error(safeYouTubeProviderFailure("YouTube Analytics API", "performance retrieval", response.status));

  return {
    channel: { id: connection.channelId, title: connection.channelTitle },
    dateRange: { startDate: toIsoDate(startDate), endDate: toIsoDate(endDate) },
    retrievedAt: new Date().toISOString(),
    rows: parseVideoPerformanceRows(payload),
    coverage: {
      retention: "not supplied by this targeted query",
      impressionsAndCtr: "require an approved Reporting API report and may arrive later",
    },
  };
}

function toIsoDate(value: Date) {
  return value.toISOString().slice(0, 10);
}
