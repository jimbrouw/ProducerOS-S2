import { getRuntimeSourceRegistry } from "@/lib/producer-os-data";

export async function GET() {
  return Response.json(
    {
      sources: await getRuntimeSourceRegistry(),
      receipt: {
        mode: "demo",
        source: "ProducerOS source registry",
        retrievedAt: new Date().toISOString(),
        coverage: "demo",
        authorisation: "none",
        note: "Source states are policy declarations, not active data connections.",
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
