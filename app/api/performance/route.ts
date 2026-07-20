import { getPerformanceResponse } from "@/lib/youtube-performance";

export async function GET(request: Request) {
  const videoId = new URL(request.url).searchParams.get("videoId") ?? undefined;
  const mode = new URL(request.url).searchParams.get("mode") === "demo" ? "demo" : "auto";
  try {
    return Response.json(await getPerformanceResponse(videoId, mode), { headers: { "Cache-Control": "no-store" } });
  } catch (error: unknown) {
    return Response.json({ error: error instanceof Error ? error.message : "Performance data is unavailable.", coverage: "error" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
