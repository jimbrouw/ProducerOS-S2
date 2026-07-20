import { getRetentionResponse } from "@/lib/youtube-performance";

export async function GET(request: Request) {
  const videoId = new URL(request.url).searchParams.get("videoId");
  if (!videoId) return Response.json({ error: "videoId is required.", coverage: "unavailable" }, { status: 400 });
  try {
    return Response.json(await getRetentionResponse(videoId), { headers: { "Cache-Control": "no-store" } });
  } catch (error: unknown) {
    return Response.json({ error: error instanceof Error ? error.message : "Retention is unavailable.", coverage: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
