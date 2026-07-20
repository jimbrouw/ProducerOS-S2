import type { ReachMetricRow } from "./data-contracts";

export function parseReachCsv(csv: string): ReachMetricRow[] {
  const lines = csv.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = splitCsvLine(lines[0]).map((header) => header.trim().toLowerCase());
  return lines.slice(1).map((line) => {
    const cells = splitCsvLine(line);
    const get = (...names: string[]) => {
      const index = names.map((name) => headers.indexOf(name)).find((candidate) => candidate >= 0);
      return index === undefined ? null : cells[index] ?? null;
    };
    return {
      videoId: get("video_id", "video"),
      impressions: toNumber(get("video_thumbnail_impressions", "impressions", "thumbnail_impressions")),
      ctr: toNumber(get("video_thumbnail_impressions_ctr", "impression_click_through_rate", "ctr")),
      startDate: get("start_date", "start_time", "day"),
      endDate: get("end_date", "end_time", "day"),
    };
  });
}

function splitCsvLine(line: string) {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (const character of line) {
    if (character === '"') quoted = !quoted;
    else if (character === "," && !quoted) { cells.push(current); current = ""; }
    else current += character;
  }
  cells.push(current);
  return cells.map((cell) => cell.replace(/^"|"$/g, ""));
}

function toNumber(value: string | null) {
  if (value === null || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
