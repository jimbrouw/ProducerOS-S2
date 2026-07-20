import { getSignalsResponse } from "@/lib/youtube-signals";

export async function GET(request: Request) {
  const response = await getSignalsResponse();
  const params = new URL(request.url).searchParams;
  const query = params.get("q")?.toLowerCase().trim();
  const watchlist = params.get("watchlist");
  const requestedMinScore = Number(params.get("minScore") ?? "0");
  const minScore = Number.isFinite(requestedMinScore) ? requestedMinScore : 0;
  const videos = response.videos
    .filter((video) => !query || `${video.title} ${video.channelTitle}`.toLowerCase().includes(query))
    .filter((video) => !watchlist || watchlist === "All watchlists" || response.sources.find((source) => source.id === video.sourceId)?.watchlist === watchlist)
    .filter((video) => video.outlier.score === null || video.outlier.score >= minScore)
    .sort((a, b) => (b.outlier.score ?? -1) - (a.outlier.score ?? -1));
  return Response.json({ ...response, videos }, { headers: { "Cache-Control": "no-store" } });
}
