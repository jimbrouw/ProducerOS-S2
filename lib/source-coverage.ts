import type { EvidenceCoverage, WatchlistSourceStatus } from "./data-contracts";

export function summarizeSourceCoverage(statuses: WatchlistSourceStatus[]): EvidenceCoverage {
  const live = statuses.filter((status) => status === "connected").length;
  const demo = statuses.filter((status) => status === "demo").length;
  const queued = statuses.filter((status) => status === "queued").length;
  const blocked = statuses.filter((status) => status === "blocked").length;
  const unavailable = statuses.filter((status) => status === "unavailable").length;
  const error = statuses.filter((status) => status === "error").length;
  const nonLive = blocked + unavailable + error;
  if (live > 0) return demo > 0 || nonLive > 0 ? "partial" : "live";
  if (demo > 0) return nonLive > 0 ? "partial" : "demo";
  if (queued > 0) return nonLive > 0 ? "partial" : "delayed";
  if (blocked > 0 && unavailable === 0 && error === 0) return "blocked";
  if (unavailable > 0 && blocked === 0 && error === 0) return "unavailable";
  if (error > 0 && blocked === 0 && unavailable === 0) return "error";
  if (nonLive > 0) return "partial";
  return "demo";
}
