import { listReachReportTypes, ReachError } from "@/lib/youtube-reporting";

export async function GET() {
  try {
    return Response.json(await listReachReportTypes(), { headers: { "Cache-Control": "no-store" } });
  } catch (error: unknown) {
    if (error instanceof ReachError) return Response.json({ error: error.message, coverage: error.coverage }, { status: error.coverage === "blocked" ? 403 : 502, headers: { "Cache-Control": "no-store" } });
    return Response.json({ error: "Reach report types are unavailable.", coverage: "error" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
