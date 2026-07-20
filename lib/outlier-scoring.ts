import type { OutlierAssessment } from "./data-contracts";

export type ScorableVideo = { durationSeconds: number; views: number | null };

export const OUTLIER_FORMULA_VERSION = "channel-format-median-v1";

export function calculateOutlierAssessment(videos: ScorableVideo[], target: ScorableVideo, channelTitle: string): OutlierAssessment {
  const format = target.durationSeconds <= 60 ? "Short" : "Long-form";
  const cohort = videos.filter((candidate) => (candidate.durationSeconds <= 60 ? "Short" : "Long-form") === format && candidate.views !== null);
  const sorted = cohort.map((candidate) => candidate.views as number).sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const baseline = sorted.length ? sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle] : null;
  const score = baseline && target.views !== null ? Math.round((target.views / baseline) * 100) / 100 : null;
  const uncertainty = score === null ? "unavailable" : sorted.length < 3 ? "high" : sorted.length < 5 ? "medium" : "low";
  return {
    score,
    baseline: { metric: "views", value: baseline, definition: `${format} videos in this channel source; median views` },
    cohort: `${format} videos from ${channelTitle}`,
    sampleSize: sorted.length,
    uncertainty,
    formulaVersion: OUTLIER_FORMULA_VERSION,
    note: score === null ? "No usable public view evidence was supplied." : "Relative performance evidence, not a prediction of future performance.",
  };
}
