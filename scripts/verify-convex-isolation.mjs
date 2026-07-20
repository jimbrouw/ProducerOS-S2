import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#") && line.includes("="))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index), line.slice(index + 1)];
    }),
);

assert.ok(env.YOUTUBE_ANALYZER_CONVEX_URL, "Convex URL is required");
const client = new ConvexHttpClient(env.YOUTUBE_ANALYZER_CONVEX_URL);
const listRecords = makeFunctionReference("workspace:listWorkspaceRecords");

await assert.rejects(
  client.query(listRecords, {}),
  /Unauthenticated|Not authenticated|Authentication|authenticated/i,
);

console.log("Convex auth boundary check passed: unauthenticated workspace reads are rejected.");
console.log("Two-user positive isolation remains pending the first Clerk sign-in in the app.");
