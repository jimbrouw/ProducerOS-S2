import assert from "node:assert/strict";
import { getDeploymentContract } from "../lib/deployment-contract.ts";

const local = getDeploymentContract({});
assert.equal(local.state, "local-only");
assert.equal(local.storageMode, "local-single-owner");
assert.equal(local.managedProvider, null);
assert.equal(local.tokenStore, "encrypted-local-filesystem");
assert.equal(local.dataStore, "local-json");
assert.ok(local.issues.some((issue) => issue.includes("retention")));

const blocked = getDeploymentContract({ YOUTUBE_ANALYZER_STORAGE_MODE: "managed" });
assert.equal(blocked.state, "blocked");
assert.equal(blocked.managedProvider, null);
assert.ok(blocked.issues.some((issue) => issue.includes("YOUTUBE_ANALYZER_CONVEX_URL")));

const invalid = getDeploymentContract({ YOUTUBE_ANALYZER_STORAGE_MODE: "postgres" });
assert.equal(invalid.state, "blocked");
assert.ok(invalid.issues[0].includes("local-single-owner or managed"));

const configured = getDeploymentContract({
  YOUTUBE_ANALYZER_STORAGE_MODE: "managed",
  YOUTUBE_ANALYZER_MANAGED_PROVIDER: "convex",
  YOUTUBE_ANALYZER_CONVEX_URL: "https://convex.example.invalid",
  YOUTUBE_ANALYZER_CONVEX_PROJECT_ID: "convex-test-project",
  YOUTUBE_ANALYZER_CONVEX_DEPLOYMENT: "convex-test-deployment",
  CLERK_JWT_ISSUER_DOMAIN: "https://clerk.example.invalid",
  YOUTUBE_ANALYZER_RETENTION_DAYS: "90",
  YOUTUBE_ANALYZER_ISOLATION_KEY: "organisation-user-channel",
  YOUTUBE_ANALYZER_DEPLOYMENT_TARGET: "approved-target",
});
assert.equal(configured.state, "adapter-missing");
assert.equal(configured.managedProvider, "convex");
assert.equal(configured.retentionDays, 90);
assert.equal(configured.isolationKey, "authenticated-clerk-identity");
assert.equal(configured.issues.length, 0);
assert.doesNotMatch(JSON.stringify(configured), /redacted-test-secret/);

console.log("Deployment contract checks passed.");
