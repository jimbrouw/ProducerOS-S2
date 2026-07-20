import { refreshWatchlistSource, SourceInputError } from "@/lib/youtube-signals";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    return Response.json(await refreshWatchlistSource(id), { headers: { "Cache-Control": "no-store" } });
  } catch (error: unknown) {
    if (error instanceof SourceInputError) return Response.json({ error: error.message, coverage: error.coverage }, { status: error.coverage === "blocked" ? 403 : 422 });
    return Response.json({ error: "The source could not be refreshed.", coverage: "error" }, { status: 500 });
  }
}
