import { getYouTubeIntegrationStatus } from "@/lib/producer-os-data";

export async function GET() {
  return Response.json(await getYouTubeIntegrationStatus(), {
    headers: { "Cache-Control": "no-store" },
  });
}
