import { listReachJobs, ReachError, scheduleReachJob } from "@/lib/youtube-reporting";

export async function GET() {
  return Response.json({ jobs: await listReachJobs() }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({})) as { reportTypeId?: string };
    return Response.json(await scheduleReachJob(body.reportTypeId), { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error: unknown) {
    if (error instanceof ReachError) return Response.json({ error: error.message, coverage: error.coverage }, { status: error.coverage === "blocked" ? 403 : 422 });
    return Response.json({ error: "The reach job could not be scheduled.", coverage: "error" }, { status: 500 });
  }
}
