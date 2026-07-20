import { getDeploymentContract } from "@/lib/deployment-contract";
import { readConvexWorkspaceStore } from "@/lib/convex-store";

export async function GET() {
  const contract = getDeploymentContract();
  if (contract.state !== "adapter-missing") {
    return Response.json(contract, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  try {
    await readConvexWorkspaceStore();
    return Response.json({
      ...contract,
      state: "verified",
      note: "The signed-in user reached Convex successfully; workspace reads are scoped to the authenticated Clerk identity.",
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(contract, {
    headers: { "Cache-Control": "no-store" },
    });
  }
}
