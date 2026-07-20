import { CaptionError, downloadOwnedCaption, listOwnedCaptionTracks } from "@/lib/youtube-captions";

export async function GET(request: Request) {
  const videoId = new URL(request.url).searchParams.get("videoId")?.trim();
  if (!videoId) return Response.json({ error: "videoId is required.", coverage: "blocked" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  try {
    return Response.json(await listOwnedCaptionTracks(videoId), { headers: { "Cache-Control": "no-store" } });
  } catch (error: unknown) {
    if (error instanceof CaptionError) return Response.json({ error: error.message, coverage: error.coverage }, { status: error.status, headers: { "Cache-Control": "no-store" } });
    return Response.json({ error: "Owned captions could not be listed.", coverage: "error" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as { videoId?: string; captionId?: string };
  if (!body.videoId?.trim() || !body.captionId?.trim()) return Response.json({ error: "videoId and captionId are required.", coverage: "blocked" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  try {
    return Response.json(await downloadOwnedCaption(body.videoId.trim(), body.captionId.trim()), { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error: unknown) {
    if (error instanceof CaptionError) return Response.json({ error: error.message, coverage: error.coverage }, { status: error.status, headers: { "Cache-Control": "no-store" } });
    return Response.json({ error: "Owned caption could not be downloaded.", coverage: "error" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
