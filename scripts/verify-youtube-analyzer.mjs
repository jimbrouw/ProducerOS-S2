import assert from "node:assert/strict";
import { defaultBricks } from "../lib/creative-intelligence.ts";
import { calculateOutlierAssessment } from "../lib/outlier-scoring.ts";
import { buildOriginalDraft } from "../lib/draft-generator.ts";
import { summarizeSourceCoverage } from "../lib/source-coverage.ts";
import { parseReachCsv } from "../lib/reach-csv.ts";
import { normalizeReachReports } from "../lib/reach-report-metadata.ts";
import { APPROVED_DRAFT_LOCK_MESSAGE, approvedDraftLockMessage } from "../lib/draft-review.ts";

assert.equal(defaultBricks.length, 7, "the analyzer must expose seven creative bricks");
assert.deepEqual(defaultBricks.map((brick) => brick.name), ["Hook", "Promise", "Tension", "Structure", "Value", "Key visuals", "Payoff"]);

const cohort = [
  { durationSeconds: 42, views: 100 },
  { durationSeconds: 55, views: 200 },
  { durationSeconds: 48, views: 300 },
  { durationSeconds: 1_200, views: 10_000 },
];
const assessment = calculateOutlierAssessment(cohort, { durationSeconds: 42, views: 300 }, "Test channel");
assert.equal(assessment.score, 1.5, "uses the channel-format median as the reproducible baseline");
assert.equal(assessment.baseline.value, 200);
assert.equal(assessment.sampleSize, 3);
assert.equal(assessment.formulaVersion, "channel-format-median-v1");
assert.equal(assessment.uncertainty, "medium", "small cohorts remain explicitly uncertain");
assert.equal(calculateOutlierAssessment([{ durationSeconds: 42, views: 100 }, { durationSeconds: 42, views: 200 }], { durationSeconds: 42, views: 200 }, "Test channel").baseline.value, 150, "even cohorts use the true median");
assert.equal(calculateOutlierAssessment([{ durationSeconds: 42, views: null }], { durationSeconds: 42, views: null }, "Test channel").score, null, "missing evidence is not converted to zero");
assert.equal(summarizeSourceCoverage(["unavailable"]), "unavailable", "unavailable sources must not collapse into demo coverage");
assert.equal(summarizeSourceCoverage(["queued"]), "delayed", "queued sources must remain delayed until evidence arrives");
assert.equal(summarizeSourceCoverage(["blocked", "error"]), "partial", "mixed blocked and error sources must retain partial coverage");
assert.equal(summarizeSourceCoverage(["connected", "blocked"]), "partial", "live and blocked sources must retain partial coverage");
assert.equal(summarizeSourceCoverage(["connected", "demo"]), "partial", "mixed live and demo sources must retain partial coverage");
assert.deepEqual(parseReachCsv("video_id,day,video_thumbnail_impressions,video_thumbnail_impressions_ctr\nabc123,2026-07-16,1234,4.5"), [{ videoId: "abc123", impressions: 1234, ctr: 4.5, startDate: "2026-07-16", endDate: "2026-07-16" }], "maps official Reach Basic metric names");
const normalizedReports = normalizeReachReports([
  { id: "older", startTime: "2026-07-01T00:00:00Z", endTime: "2026-07-07T00:00:00Z", createTime: "2026-07-08T00:00:00Z" },
  { id: "newer", startTime: "2026-07-08T00:00:00Z", endTime: "2026-07-14T00:00:00Z", createTime: "2026-07-15T00:00:00Z", downloadUrl: "https://example.test/newer.csv" },
  { id: "older", startTime: "2026-07-01T00:00:00Z", endTime: "2026-07-09T00:00:00Z", createTime: "2026-07-10T00:00:00Z", downloadUrl: "https://example.test/older-replaced.csv" },
  { startTime: "2026-07-15T00:00:00Z" },
]);
assert.deepEqual(normalizedReports.map((report) => report.id), ["newer", "older"], "reach metadata is newest-first and excludes entries without ids");
assert.equal(normalizedReports[1].endDate, "2026-07-09T00:00:00Z", "a repeated report id keeps the newest replacement metadata");
assert.equal(normalizedReports[1].downloadUrl, "https://example.test/older-replaced.csv");
assert.deepEqual(normalizeReachReports(normalizedReports), normalizedReports, "normalizing persisted metadata is idempotent");
assert.deepEqual(normalizeReachReports([{ id: "invalid-date", endTime: "not-a-date" }, { id: "no-date" }]).map((report) => report.id), ["invalid-date", "no-date"], "malformed provider dates do not destabilize report ordering");
assert.equal(approvedDraftLockMessage("approved"), APPROVED_DRAFT_LOCK_MESSAGE, "approved drafts expose an immutable lock receipt");
assert.equal(approvedDraftLockMessage("draft"), null, "drafts remain editable before approval");

const generatedDraft = buildOriginalDraft("a launch film for a new gravel bike", { hook: "Hold", promise: "Change", payoff: "Test" });
assert.match(generatedDraft.hook, /gravel bike/);
assert.match(generatedDraft.scriptDirection, /proof/);
assert.doesNotMatch(generatedDraft.hook, /Most gravel bikes are designed to look fast standing still/);

console.log("YouTube Analyzer contract checks passed.");
