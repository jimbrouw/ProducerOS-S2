import type { ReachJob } from "@/lib/data-contracts";

type ReachReportCandidate = Partial<ReachJob["reports"][number]> & {
  id?: string;
  startTime?: string;
  endTime?: string;
  createTime?: string;
};

function reportTimestamp(report: ReachJob["reports"][number]) {
  for (const value of [report.endDate, report.startDate, report.retrievedAt]) {
    if (!value) continue;
    const timestamp = Date.parse(value);
    if (Number.isFinite(timestamp)) return timestamp;
  }
  return 0;
}

function reportFingerprint(report: ReachJob["reports"][number]) {
  return [report.startDate, report.endDate, report.downloadUrl, report.retrievedAt].join("|");
}

/**
 * Normalize Reporting API metadata before it is persisted or ingested.
 * The provider can return reports in any order and can repeat an id while
 * its metadata is replaced; callers should only ever see one deterministic,
 * newest-first entry per report id.
 */
export function normalizeReachReports(reports: ReachReportCandidate[]): ReachJob["reports"] {
  const byId = new Map<string, ReachJob["reports"][number]>();
  for (const report of reports) {
    const id = report.id?.trim();
    if (!id) continue;
    const candidate: ReachJob["reports"][number] = {
      id,
      startDate: report.startDate ?? report.startTime,
      endDate: report.endDate ?? report.endTime,
      downloadUrl: report.downloadUrl,
      retrievedAt: report.retrievedAt ?? report.createTime,
    };
    const current = byId.get(id);
    if (!current) {
      byId.set(id, candidate);
      continue;
    }
    const timestampDelta = reportTimestamp(candidate) - reportTimestamp(current);
    const shouldReplace = timestampDelta > 0
      || (timestampDelta === 0 && !!candidate.downloadUrl && !current.downloadUrl)
      || (timestampDelta === 0 && reportFingerprint(candidate) > reportFingerprint(current));
    if (shouldReplace) byId.set(id, candidate);
  }
  return [...byId.values()].sort((a, b) => reportTimestamp(b) - reportTimestamp(a) || a.id.localeCompare(b.id));
}
