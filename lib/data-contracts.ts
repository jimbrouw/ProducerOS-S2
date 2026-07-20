import type { LegoBrickAnalysis, PerformanceVideo } from "./creative-intelligence";

export type DataMode = "demo" | "live";
export type EvidenceCoverage = "live" | "demo" | "partial" | "delayed" | "unavailable" | "blocked" | "error";
export type EvidenceAuthorisation = "public" | "owned-channel" | "manual-import" | "none";

export type EvidenceReceipt = {
  mode: DataMode;
  source: string;
  retrievedAt: string;
  coverage: EvidenceCoverage;
  authorisation: EvidenceAuthorisation;
  dataAge?: string;
  note: string;
};

/** Backwards-compatible name for the original demo contract. */
export type DataReceipt = EvidenceReceipt;

export type PerformanceMetricCoverage = Record<
  "views" | "estimatedMinutesWatched" | "averageViewDuration" | "averageViewPercentage" | "retention" | "impressions" | "ctr",
  EvidenceCoverage
>;

export type PerformanceResponse = {
  video: PerformanceVideo;
  receipt: EvidenceReceipt;
  channel?: { id: string; title: string };
  dateRange?: { startDate: string; endDate: string };
  metricCoverage?: PerformanceMetricCoverage;
};

export type SourceAccess = "official-api" | "manual-import" | "allowlisted-crawl" | "blocked";
export type SourceRegistryState = "available" | "requires-review" | "blocked" | "not-configured";

export type SourceRegistryEntry = {
  id: string;
  name: string;
  access: SourceAccess;
  state: SourceRegistryState;
  purpose: string;
  policy: string;
};

export type IntegrationState = "connected" | "configured" | "not-configured" | "disconnected" | "expired" | "failed";

export type IntegrationStatus = {
  id: "youtube";
  state: IntegrationState;
  mode: DataMode;
  message: string;
  storageMode: "encrypted-local-single-owner";
  requiredEnvironment: string[];
  receipt?: EvidenceReceipt;
  connection?: {
    channelId: string;
    channelTitle: string;
    connectedAt: string;
    refreshedAt: string;
    disconnectedAt?: string;
    scopes: string[];
  };
};

export type WatchlistSourceStatus = "queued" | "connected" | "demo" | "blocked" | "unavailable" | "error";

export type WatchlistSource = {
  id: string;
  input: string;
  channelId?: string;
  channelTitle?: string;
  handle?: string;
  watchlist: string;
  status: WatchlistSourceStatus;
  createdAt: string;
  updatedAt: string;
  lastRefreshedAt?: string;
  videosCount: number;
  receipt: EvidenceReceipt;
  error?: string;
};

export type OutlierAssessment = {
  score: number | null;
  baseline: { metric: "views"; value: number | null; definition: string };
  cohort: string;
  sampleSize: number;
  dataAge?: string;
  uncertainty: "low" | "medium" | "high" | "unavailable";
  formulaVersion: string;
  note: string;
};

export type VideoEvidence = {
  id: string;
  sourceId: string;
  channelId: string;
  channelTitle: string;
  title: string;
  publishedAt: string;
  durationSeconds: number;
  format: "Short" | "Long-form";
  views: number | null;
  likes: number | null;
  comments: number | null;
  thumbnailUrl?: string;
  outlier: OutlierAssessment;
  receipt: EvidenceReceipt;
  unavailableFields: string[];
};

export type SignalsResponse = {
  sources: WatchlistSource[];
  videos: VideoEvidence[];
  receipt: EvidenceReceipt;
};

export type RetentionPointEvidence = {
  elapsedVideoTimeRatio: number;
  audienceWatchRatio: number | null;
  relativeRetentionPerformance: number | null;
};

export type RetentionSeries = {
  videoId: string;
  channelId: string;
  points: RetentionPointEvidence[];
  normalizedPoints: Array<{ seconds: number; percentage: number }>;
  receipt: EvidenceReceipt;
  note: string;
};

export type ReachJob = {
  id: string;
  channelId?: string;
  providerJobId?: string;
  reportTypeId: string;
  status: "pending" | "ready" | "error" | "blocked";
  createdAt: string;
  lastCheckedAt?: string;
  firstReportDueAt?: string;
  reports: Array<{ id: string; startDate?: string; endDate?: string; downloadUrl?: string; retrievedAt?: string }>;
  rows?: ReachMetricRow[];
  receipt: EvidenceReceipt;
  error?: string;
};

export type ReachReportType = {
  id: string;
  name?: string;
  type?: string;
  deprecationTime?: string;
};

export type ReachMetricRow = {
  videoId: string | null;
  impressions: number | null;
  ctr: number | null;
  startDate: string | null;
  endDate: string | null;
};

export type ManualTranscriptEvidence = {
  id: string;
  videoId: string;
  text: string;
  author: string;
  suppliedAt: string;
  captionId?: string;
  language?: string;
  trackKind?: string;
  receipt: EvidenceReceipt;
};

export type BrickReviewState = "draft" | "approved" | "rejected";

export type BrickObservation = LegoBrickAnalysis & {
  evidenceRefs: string[];
  sourceType: "public-signal" | "owned-performance" | "producer-observation" | "manual-transcript";
  reviewState: BrickReviewState;
  reviewedAt?: string;
  reviewerNote?: string;
};

export type BrickAnalysisRecord = {
  id: string;
  videoId: string;
  version: number;
  observations: BrickObservation[];
  createdAt: string;
  updatedAt: string;
  receipt: EvidenceReceipt;
};

export type DraftReceipt = {
  id: string;
  version: number;
  videoId: string;
  topic: string;
  sourceMechanism: string;
  decisions: Record<string, "Hold" | "Change" | "Test">;
  evidenceRefs: string[];
  originalityGuardrail: string;
  generatedTextStatus: "producer-authored" | "illustrative" | "pending-review";
  approvalState: "draft" | "approved" | "rejected";
  createdAt: string;
  updatedAt: string;
  receipt: EvidenceReceipt;
  hook: string;
  scriptDirection: string;
};

export type AuditEvent = {
  id: string;
  action: "connect" | "refresh" | "disconnect" | "delete" | "export" | "analysis-update" | "draft-save" | "draft-approve" | "reach-job";
  occurredAt: string;
  channelId?: string;
  sourceId?: string;
  draftId?: string;
  note: string;
};
