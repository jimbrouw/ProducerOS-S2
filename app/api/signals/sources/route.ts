import { addWatchlistSource, SourceInputError } from "@/lib/youtube-signals";
import { readWorkspaceStore } from "@/lib/local-store";

export async function GET() {
  const store = await readWorkspaceStore();
  return Response.json({ sources: store.sources }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { input?: string; watchlist?: string };
    if (!body.input?.trim()) return Response.json({ error: "A channel URL, @handle, or explicit demo source is required." }, { status: 400 });
    return Response.json(await addWatchlistSource(body.input, body.watchlist ?? "Creative references"), { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error: unknown) {
    if (error instanceof SourceInputError) return Response.json({ error: error.message, coverage: error.coverage }, { status: error.coverage === "blocked" ? 403 : 422 });
    return Response.json({ error: "The source could not be added.", coverage: "error" }, { status: 500 });
  }
}

