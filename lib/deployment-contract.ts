export type DeploymentStorageMode = "local-single-owner" | "managed";
export type DeploymentContractState = "local-only" | "blocked" | "adapter-missing" | "verified";

export type DeploymentContract = {
  state: DeploymentContractState;
  storageMode: DeploymentStorageMode;
  managedProvider: "convex" | null;
  tokenStore: "encrypted-local-filesystem" | "managed-secret-store";
  dataStore: "local-json" | "managed-database";
  retentionDays: number | null;
  isolationKey: string | null;
  deploymentTarget: string | null;
  issues: string[];
  note: string;
};

type DeploymentEnvironment = Record<string, string | undefined>;

/**
 * Returns a non-secret deployment receipt. This is intentionally a contract
 * and gate, not a provider adapter: no managed backend is selected here.
 */
export function getDeploymentContract(environment: DeploymentEnvironment = process.env): DeploymentContract {
  const requestedStorageMode = environment.YOUTUBE_ANALYZER_STORAGE_MODE?.trim();
  const storageMode = requestedStorageMode === "managed" ? "managed" : "local-single-owner";
  const managedProvider = environment.YOUTUBE_ANALYZER_MANAGED_PROVIDER?.trim() === "convex" ? "convex" : null;
  const retentionDays = parsePositiveInteger(environment.YOUTUBE_ANALYZER_RETENTION_DAYS);
  const isolationKey = environment.CLERK_JWT_ISSUER_DOMAIN?.trim() ? "authenticated-clerk-identity" : null;
  const deploymentTarget = environment.YOUTUBE_ANALYZER_DEPLOYMENT_TARGET?.trim() || null;

  if (requestedStorageMode && requestedStorageMode !== "managed" && requestedStorageMode !== "local-single-owner") {
    return {
      state: "blocked",
      storageMode,
      managedProvider,
      tokenStore: "encrypted-local-filesystem",
      dataStore: "local-json",
      retentionDays,
      isolationKey: "single-owner-local",
      deploymentTarget,
      issues: [`YOUTUBE_ANALYZER_STORAGE_MODE must be either local-single-owner or managed; received ${requestedStorageMode}.`],
      note: "Deployment configuration is invalid; no storage mode was selected implicitly.",
    };
  }

  if (storageMode === "local-single-owner") {
    return {
      state: "local-only",
      storageMode,
      managedProvider: null,
      tokenStore: "encrypted-local-filesystem",
      dataStore: "local-json",
      retentionDays,
      isolationKey: "single-owner-local",
      deploymentTarget,
      issues: [
        "Managed token and analyzer-data storage has not been selected.",
        "The local filesystem adapter is not deployable as a multi-user store.",
        ...(retentionDays === null ? ["An owner-approved retention window is not configured."] : []),
        ...(deploymentTarget === null ? ["An owner-approved deployment target is not configured."] : []),
      ],
      note: "Local single-owner mode is suitable for workstation verification only; it is not a production deployment receipt.",
    };
  }

  const issues = [
    ...(!managedProvider ? ["YOUTUBE_ANALYZER_MANAGED_PROVIDER must be convex for the selected multi-user deployment."] : []),
    ...requiredEnvironmentIssues(environment, [
      "YOUTUBE_ANALYZER_CONVEX_URL",
      "YOUTUBE_ANALYZER_CONVEX_PROJECT_ID",
      "YOUTUBE_ANALYZER_CONVEX_DEPLOYMENT",
      "CLERK_JWT_ISSUER_DOMAIN",
      "YOUTUBE_ANALYZER_RETENTION_DAYS",
      "YOUTUBE_ANALYZER_DEPLOYMENT_TARGET",
    ]),
    ...(retentionDays === null ? ["YOUTUBE_ANALYZER_RETENTION_DAYS must be a positive integer."] : []),
  ];

  return {
    state: issues.length ? "blocked" : "adapter-missing",
    storageMode,
    managedProvider,
    tokenStore: "managed-secret-store",
    dataStore: "managed-database",
    retentionDays,
    isolationKey,
    deploymentTarget,
    issues,
    note: issues.length
      ? "Managed deployment is blocked until the owner supplies the contract values; no provider is inferred."
      : "The managed contract is specified, but a provider adapter and deployment verification are still required.",
  };
}

function requiredEnvironmentIssues(environment: DeploymentEnvironment, names: string[]) {
  return names.filter((name) => !environment[name]?.trim()).map((name) => `${name} is required for managed deployment.`);
}

function parsePositiveInteger(value: string | undefined) {
  if (!value?.trim() || !/^\d+$/.test(value.trim())) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}
