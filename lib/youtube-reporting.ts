import { randomUUID } from "node:crypto";
import type { ReachJob, ReachMetricRow, ReachReportType } from "@/lib/data-contracts";
import { addAuditEvent, readWorkspaceStore, updateWorkspaceStore } from "@/lib/local-store";
import { getAuthorizedAccessToken, getStoredConnection } from "@/lib/youtube-oauth";
import { parseReachCsv } from "./reach-csv";
import { normalizeReachReports } from "./reach-report-metadata";
import { safeYouTubeProviderFailure } from "@/lib/provider-errors";

export { normalizeReachReports } from "./reach-report-metadata";

const REPORTING_API_URL = "https://youtubereporting.googleapis.com/v1";

export async function listReachReportTypes() {
  const connection = await getStoredConnection();
  if (!connection) throw new ReachError("Reach report types are blocked until an owned YouTube channel is connected.", "blocked");
  const token = await getAuthorizedAccessToken();
  const response = await fetch(`${REPORTING_API_URL}/reportTypes`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  const payload = await response.json() as { reportTypes?: ReachReportType[]; error?: { message?: string } };
  if (!response.ok) throw new ReachError(safeYouTubeProviderFailure("YouTube Reporting API", "report type discovery", response.status), response.status === 403 ? "blocked" : "error");
  return {
    reportTypes: (payload.reportTypes ?? []).filter((reportType) => reportType.id && !reportType.deprecationTime),
    receipt: { mode: "live" as const, source: "YouTube Reporting API · reportTypes.list", retrievedAt: new Date().toISOString(), coverage: "live" as const, authorisation: "owned-channel" as const, note: "Report types are listed for producer selection; ProducerOS never guesses an approved reach report." },
  };
}

export async function scheduleReachJob(reportTypeId = process.env.YOUTUBE_REACH_REPORT_TYPE_ID?.trim()) {
  const connection = await getStoredConnection();
  if (!connection) throw new ReachError("Reach reporting is blocked until an owned YouTube channel is connected.", "blocked");
  if (!reportTypeId) throw new ReachError("Reach reporting is blocked until an approved report type ID is configured. List available report types first; do not guess a report type.", "blocked");
  const existingStore = await readWorkspaceStore();
  const existingJob = existingStore.reachJobs.find((job) => job.channelId === connection.channelId && job.reportTypeId === reportTypeId && job.status !== "error");
  if (existingJob) return existingJob;
  const available = await listReachReportTypes();
  if (!available.reportTypes.some((reportType) => reportType.id === reportTypeId)) {
    throw new ReachError("Reach reporting is blocked because the selected report type is not in the current non-deprecated reportTypes.list catalog. Select an approved type first.", "blocked");
  }
  const token = await getAuthorizedAccessToken();
  const response = await fetch(`${REPORTING_API_URL}/jobs`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ reportTypeId, name: "ProducerOS channel reach" }), cache: "no-store" });
  const payload = await response.json() as { id?: string; reportTypeId?: string; createTime?: string; error?: { message?: string } };
  if (!response.ok || !payload.id) throw new ReachError(response.ok ? "YouTube Reporting API did not return a reach job id; retry the request from ProducerOS." : safeYouTubeProviderFailure("YouTube Reporting API", "reach job creation", response.status), response.status === 403 ? "blocked" : "error");
  const now = new Date();
  const job: ReachJob = {
    id: randomUUID(), providerJobId: payload.id, channelId: connection.channelId, reportTypeId: payload.reportTypeId ?? reportTypeId, status: "pending", createdAt: now.toISOString(), firstReportDueAt: new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString(), reports: [], receipt: { mode: "live", source: "YouTube Reporting API · jobs.create", retrievedAt: now.toISOString(), coverage: "delayed", authorisation: "owned-channel", dataAge: "first report expected within 24–48 hours", note: "Reporting is asynchronous. A missing first report is delayed, not zero CTR or a negative finding." },
  };
  await updateWorkspaceStore((store) => ({ ...store, reachJobs: [...store.reachJobs.filter((item) => item.providerJobId !== job.providerJobId), job] }));
  await addAuditEvent({ action: "reach-job", channelId: connection.channelId, note: `Created a reach report job for report type ${job.reportTypeId}.` });
  return job;
}

export async function listReachJobs() {
  const store = await readWorkspaceStore();
  const connection = await getStoredConnection();
  if (!connection) return [];
  return store.reachJobs.filter((job) => !job.channelId || job.channelId === connection.channelId);
}

export async function pollReachJob(id: string) {
  const store = await readWorkspaceStore();
  const job = store.reachJobs.find((item) => item.id === id);
  if (!job) throw new ReachError("Reach job was not found.", "unavailable");
  try {
    const connection = await getStoredConnection();
    if (!connection || (job.channelId && job.channelId !== connection.channelId)) throw new ReachError("This reach job belongs to a different authorising channel.", "blocked");
    if (!job.providerJobId) return job;
    const token = await getAuthorizedAccessToken();
    const response = await fetch(`${REPORTING_API_URL}/jobs/${encodeURIComponent(job.providerJobId)}/reports`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    const payload = await response.json() as { reports?: Array<{ id?: string; startTime?: string; endTime?: string; downloadUrl?: string; createTime?: string }>; error?: { message?: string } };
    if (!response.ok) throw new ReachError(safeYouTubeProviderFailure("YouTube Reporting API", "report listing", response.status), response.status === 403 ? "blocked" : "error");
    const reports = normalizeReachReports(payload.reports ?? []);
    const next: ReachJob = { ...job, status: reports.length ? "ready" : "pending", lastCheckedAt: new Date().toISOString(), reports, receipt: { ...job.receipt, coverage: reports.length ? "live" : "delayed", retrievedAt: new Date().toISOString(), note: reports.length ? "The report metadata arrived; ingest its download URL before using impressions or CTR." : "No report has arrived yet. Reporting delay is preserved as delayed, never zero." } };
    await updateWorkspaceStore((current) => ({ ...current, reachJobs: current.reachJobs.map((item) => item.id === id ? next : item) }));
    return next;
  } catch (error: unknown) {
    const coverage = error instanceof ReachError ? error.coverage : "error" as const;
    const message = error instanceof Error ? error.message : "The reach report could not be checked.";
    await persistReachFailure(id, job, coverage, message);
    if (error instanceof ReachError) throw error;
    throw new ReachError(message, coverage);
  }
}

export async function ingestReachReport(id: string) {
  const store = await readWorkspaceStore();
  const job = store.reachJobs.find((item) => item.id === id);
  const report = job ? normalizeReachReports(job.reports)[0] : undefined;
  if (!job || !report?.downloadUrl) throw new ReachError("No downloadable reach report is available yet.", "delayed");
  try {
    const connection = await getStoredConnection();
    if (!connection || (job.channelId && job.channelId !== connection.channelId)) throw new ReachError("This reach job belongs to a different authorising channel.", "blocked");
    const token = await getAuthorizedAccessToken();
    const response = await fetch(report.downloadUrl, { headers: { Authorization: `Bearer ${token}`, "Accept-Encoding": "gzip" }, cache: "no-store" });
    if (!response.ok) throw new ReachError("The reach report download failed; the report remains available for a later retry.", "error");
    const csv = await response.text();
    const rows = parseReachCsv(csv);
    const next = { ...job, status: "ready" as const, rows: rows as ReachMetricRow[], receipt: { ...job.receipt, coverage: rows.length ? "live" as const : "partial" as const, retrievedAt: new Date().toISOString(), note: rows.length ? "Reach rows were parsed from the official report download." : "The official report contained headers but no rows; this is not a zero result." } };
    await updateWorkspaceStore((current) => ({ ...current, reachJobs: current.reachJobs.map((item) => item.id === id ? next : item) }));
    return { job: next, rows };
  } catch (error: unknown) {
    const coverage = error instanceof ReachError ? error.coverage : "error" as const;
    const message = error instanceof Error ? error.message : "The reach report could not be ingested.";
    await persistReachFailure(id, job, coverage, message);
    if (error instanceof ReachError) throw error;
    throw new ReachError(message, coverage);
  }
}

async function persistReachFailure(id: string, job: ReachJob, coverage: ReachError["coverage"], message: string) {
  if (coverage === "delayed") return;
  const next: ReachJob = { ...job, status: coverage === "blocked" ? "blocked" : "error", lastCheckedAt: new Date().toISOString(), error: message, receipt: { ...job.receipt, coverage, retrievedAt: new Date().toISOString(), note: `Reach reporting ${coverage}: ${message}` } };
  await updateWorkspaceStore((current) => ({ ...current, reachJobs: current.reachJobs.map((item) => item.id === id ? next : item) }));
}

export class ReachError extends Error {
  constructor(message: string, public readonly coverage: "blocked" | "delayed" | "unavailable" | "error") {
    super(message);
    this.name = "ReachError";
  }
}
