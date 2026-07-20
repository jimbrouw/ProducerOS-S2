import { ingestReachReport, pollReachJob, ReachError } from "@/lib/youtube-reporting";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const action = new URL(request.url).searchParams.get("action") ?? "poll";
  try {
    return Response.json(action === "ingest" ? await ingestReachReport(id) : await pollReachJob(id), { headers: { "Cache-Control": "no-store" } });
  } catch (error: unknown) {
    if (error instanceof ReachError) return Response.json({ error: error.message, coverage: error.coverage }, { status: error.coverage === "blocked" ? 403 : 422 });
    return Response.json({ error: "The reach report could not be checked.", coverage: "error" }, { status: 500 });
  }
}
