import { getRecentVideoPerformance } from "@/lib/youtube-analytics";

export async function GET() {
  try {
    return Response.json(await getRecentVideoPerformance(), { headers: { "Cache-Control": "no-store" } });
  } catch (error: unknown) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Live YouTube performance is unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
