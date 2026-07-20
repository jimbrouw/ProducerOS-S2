import { performanceVideos } from "@/lib/creative-intelligence";
import type {
  IntegrationStatus,
  PerformanceResponse,
  SourceRegistryEntry,
} from "@/lib/data-contracts";
import { getOAuthConfiguration, getStoredConnection, getStoredConnectionState } from "@/lib/youtube-oauth";
import { getYouTubeDataApiKey } from "@/lib/youtube-signals";
import { readWorkspaceStore } from "@/lib/local-store";

export const sourceRegistry: SourceRegistryEntry[] = [
  {
    id: "youtube",
    name: "YouTube",
    access: "official-api",
    state: "not-configured",
    purpose: "Public video signals and authorised owned-channel performance.",
    policy: "Official Data, Analytics, and Reporting APIs only. Crawling is blocked.",
  },
  {
    id: "last30days",
    name: "Last30Days",
    access: "manual-import",
    state: "requires-review",
    purpose: "Reviewed, time-bound research briefs for producer decisions.",
    policy: "Import reviewed evidence only; exclude YouTube and unapproved scraping routes.",
  },
  {
    id: "crawl4ai",
    name: "Crawl4AI",
    access: "allowlisted-crawl",
    state: "requires-review",
    purpose: "Evidence extraction from permitted non-YouTube websites.",
    policy: "Explicit allowlist, terms and robots review, and a hard YouTube/Google denylist.",
  },
];

export async function getRuntimeSourceRegistry() {
  const connection = await getStoredConnection();
  const youtubeReady = Boolean(connection || getOAuthConfiguration() || getYouTubeDataApiKey());
  return sourceRegistry.map((source) => source.id === "youtube" ? { ...source, state: youtubeReady ? "available" as const : "not-configured" as const } : source);
}

export function getPerformanceSnapshot(videoId?: string): PerformanceResponse | null {
  const video = videoId
    ? performanceVideos.find((candidate) => candidate.id === videoId)
    : performanceVideos[0];

  if (!video) return null;

  return {
    video,
    receipt: {
      mode: "demo",
      source: "ProducerOS representative fixture",
      retrievedAt: new Date().toISOString(),
      coverage: "demo",
      authorisation: "none",
      note: "No connected YouTube account. These metrics are illustrative and not live channel data.",
    },
    metricCoverage: {
      views: "demo",
      estimatedMinutesWatched: "demo",
      averageViewDuration: "demo",
      averageViewPercentage: "demo",
      retention: "demo",
      impressions: "demo",
      ctr: "demo",
    },
  };
}

export async function getYouTubeIntegrationStatus(): Promise<IntegrationStatus> {
  const configured = Boolean(getOAuthConfiguration());
  const storedState = await getStoredConnectionState();
  const connection = storedState.connection ?? (configured ? await getStoredConnection() : null);
  const store = await readWorkspaceStore();
  const disconnected = !connection && store.connectionState?.state === "disconnected";
  const failed = !connection && store.connectionState?.state === "failed";
  const expired = storedState.state === "expired";
  const historicalConnection = !connection ? store.connectionState?.connection : undefined;

  return {
    id: "youtube",
    state: expired ? "expired" : connection ? "connected" : disconnected ? "disconnected" : failed || storedState.state === "failed" ? "failed" : configured ? "configured" : "not-configured",
    mode: connection && !expired ? "live" : "demo",
    storageMode: "encrypted-local-single-owner",
    message: connection
      ? expired ? `The connection for ${connection.channelTitle} needs a token refresh. Retry the owned-channel request; no private values are shown until Google refreshes the token.` : `Connected to ${connection.channelTitle}. Owned Analytics retrieval is live where the authorised report supplies a metric; reach and retention remain separately labelled until their adapters return evidence.`
      : failed
        ? "The last YouTube connection attempt failed. Retry consent; no credential was returned to the browser."
      : disconnected
        ? `The owned channel${historicalConnection ? ` ${historicalConnection.channelTitle}` : ""} is disconnected. Local token material has been removed; reconnect to authorise it again.`
        : configured
        ? "Google OAuth is configured. Use /api/integrations/youtube/connect to authorise one owned channel."
        : "Google OAuth is not configured. ProducerOS remains in evidence-labelled demo mode.",
    requiredEnvironment: [
      "GOOGLE_CLIENT_ID",
      "GOOGLE_CLIENT_SECRET",
      "GOOGLE_OAUTH_REDIRECT_URI",
      "GOOGLE_TOKEN_ENCRYPTION_KEY",
    ],
    ...(connection ? { receipt: { mode: expired ? "demo" as const : "live" as const, source: "ProducerOS encrypted local token store", retrievedAt: connection.refreshedAt, coverage: expired ? "unavailable" as const : "live" as const, authorisation: "owned-channel" as const, dataAge: expired ? "token refresh required" : undefined, note: expired ? "The stored connection is expired; refresh is required before treating owned metrics as live." : "Connection receipt: channel identity and read-only scopes are stored server-side; token material never reaches the browser." } } : !connection && (disconnected || failed) ? { receipt: { mode: "demo" as const, source: "ProducerOS local connection receipt", retrievedAt: store.connectionState?.occurredAt ?? new Date().toISOString(), coverage: failed ? "error" as const : "unavailable" as const, authorisation: historicalConnection ? "owned-channel" as const : "none" as const, note: store.connectionState?.note ?? (failed ? "Connection failed." : "Disconnected.") } } : {}),
    ...(connection ? { connection } : historicalConnection ? { connection: { ...historicalConnection, ...(disconnected ? { disconnectedAt: store.connectionState?.occurredAt } : {}) } } : {}),
  };
}
