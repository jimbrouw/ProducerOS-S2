export type LivePerformanceRow = {
  videoId: string;
  views: number | null;
  estimatedMinutesWatched: number | null;
  averageViewDuration: number | null;
  averageViewPercentage: number | null;
};

type AnalyticsPayload = {
  columnHeaders?: Array<{ name?: string }>;
  rows?: Array<Array<string | number | null>>;
};

export function parseVideoPerformanceRows(payload: AnalyticsPayload): LivePerformanceRow[] {
  const columns = payload.columnHeaders?.map((header) => header.name) ?? [];
  const index = (name: string) => columns.indexOf(name);
  const valueAt = (row: Array<string | number | null>, name: string) => {
    const value = row[index(name)];
    return typeof value === "number" ? value : null;
  };
  const videoIndex = index("video");
  if (videoIndex < 0) return [];
  return (payload.rows ?? []).flatMap((row) => {
    const videoId = row[videoIndex];
    if (typeof videoId !== "string") return [];
    return [{
      videoId,
      views: valueAt(row, "views"),
      estimatedMinutesWatched: valueAt(row, "estimatedMinutesWatched"),
      averageViewDuration: valueAt(row, "averageViewDuration"),
      averageViewPercentage: valueAt(row, "averageViewPercentage"),
    }];
  });
}
