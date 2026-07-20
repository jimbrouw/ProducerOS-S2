import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";
import type { AuditEvent } from "./data-contracts";
import type { WorkspaceStore } from "./local-store";

type ConvexEnvironment = Record<string, string | undefined>;
type ConvexRecordType = "source" | "video" | "analysis" | "draft" | "reach-job" | "transcript" | "connection-state";

const listRecords = makeFunctionReference<"query">("workspace:listWorkspaceRecords");
const upsertRecord = makeFunctionReference<"mutation">("workspace:upsertWorkspaceRecord");
const appendAudit = makeFunctionReference<"mutation">("workspace:appendAuditEvent");
const replaceRecords = makeFunctionReference<"mutation">("workspace:replaceWorkspaceRecords");

export function getConvexConfiguration(environment: ConvexEnvironment = process.env) {
  const url = environment.YOUTUBE_ANALYZER_CONVEX_URL?.trim() || null;
  const projectId = environment.YOUTUBE_ANALYZER_CONVEX_PROJECT_ID?.trim() || null;
  const deployment = environment.YOUTUBE_ANALYZER_CONVEX_DEPLOYMENT?.trim() || null;
  const clerkIssuer = environment.CLERK_JWT_ISSUER_DOMAIN?.trim() || null;

  return {
    configured: Boolean(url && projectId && deployment && clerkIssuer),
    url,
    projectId,
    deployment,
    clerkIssuer,
  };
}

function requireConvexConfiguration(environment?: ConvexEnvironment) {
  const config = getConvexConfiguration(environment);
  if (!config.configured || !config.url || !config.clerkIssuer) {
    throw new Error("Convex storage is not fully configured; no managed write was attempted.");
  }
  return config;
}

async function createClient(config: ReturnType<typeof requireConvexConfiguration>) {
  const { auth } = await import("@clerk/nextjs/server");
  const session = await auth();
  // The Clerk Convex integration adds the `aud: "convex"` claim to the
  // session token itself. There is no separately named JWT template to fetch.
  const token = await session.getToken();
  if (!token) throw new Error("Not authenticated; Convex storage requires a signed-in ProducerOS user.");
  const client = new ConvexHttpClient(config.url!, { logger: false });
  client.setAuth(token);
  return client;
}

export async function readConvexWorkspaceStore(
  environment?: ConvexEnvironment,
): Promise<WorkspaceStore> {
  const config = requireConvexConfiguration(environment);
  const client = await createClient(config);
  const records = (await client.query(listRecords, {})) as Array<{ recordType: ConvexRecordType; payload: unknown }>;

  const store: WorkspaceStore = {
    sources: [],
    videos: [],
    analyses: [],
    drafts: [],
    reachJobs: [],
    audit: [],
    transcripts: [],
  };

  for (const record of records) {
    if (record.recordType === "source") store.sources.push(record.payload as WorkspaceStore["sources"][number]);
    if (record.recordType === "video") store.videos.push(record.payload as WorkspaceStore["videos"][number]);
    if (record.recordType === "analysis") store.analyses.push(record.payload as WorkspaceStore["analyses"][number]);
    if (record.recordType === "draft") store.drafts.push(record.payload as WorkspaceStore["drafts"][number]);
    if (record.recordType === "reach-job") store.reachJobs.push(record.payload as WorkspaceStore["reachJobs"][number]);
    if (record.recordType === "transcript") store.transcripts.push(record.payload as WorkspaceStore["transcripts"][number]);
    if (record.recordType === "connection-state") store.connectionState = record.payload as WorkspaceStore["connectionState"];
  }

  return store;
}

export async function writeConvexWorkspaceStore(store: WorkspaceStore, environment?: ConvexEnvironment) {
  const config = requireConvexConfiguration(environment);
  const client = await createClient(config);
  const retentionExpiresAt = Date.now() + retentionWindow(environment);
  const records: Array<{ recordType: ConvexRecordType; recordId: string; channelId?: string; payload: unknown; retentionExpiresAt: number }> = [];
  const add = (recordType: ConvexRecordType, items: Array<{ id: string; channelId?: string }>, id: (item: { id: string; channelId?: string }) => string, channelId?: (item: { id: string; channelId?: string }) => string | undefined) => {
    for (const item of items) records.push({ recordType, recordId: id(item), channelId: channelId?.(item), payload: item, retentionExpiresAt });
  };

  add("source", store.sources, (item) => item.id);
  add("video", store.videos, (item) => item.id, (item) => item.channelId);
  add("analysis", store.analyses, (item) => item.id, (item) => item.channelId);
  add("draft", store.drafts, (item) => item.id, (item) => item.channelId);
  add("reach-job", store.reachJobs, (item) => item.id, (item) => item.channelId);
  add("transcript", store.transcripts, (item) => item.id);
  if (store.connectionState) records.push({ recordType: "connection-state", recordId: "connection-state", payload: store.connectionState, retentionExpiresAt });

  return client.mutation(replaceRecords, {
    records,
  } as never);
}

export async function upsertConvexWorkspaceRecord(
  recordType: ConvexRecordType,
  recordId: string,
  payload: unknown,
  environment?: ConvexEnvironment,
) {
  const config = requireConvexConfiguration(environment);
  const client = await createClient(config);
  return client.mutation(upsertRecord, {
    recordType,
    recordId,
    payload,
    retentionExpiresAt: Date.now() + retentionWindow(environment),
  } as never);
}

export async function appendConvexAuditEvent(
  event: Omit<AuditEvent, "id" | "occurredAt">,
  environment?: ConvexEnvironment,
) {
  const config = requireConvexConfiguration(environment);
  const client = await createClient(config);
  return client.mutation(appendAudit, {
    action: event.action,
    note: event.note,
    channelId: event.channelId,
    recordId: event.sourceId ?? event.draftId,
    retentionExpiresAt: Date.now() + retentionWindow(environment),
  } as never);
}

function retentionWindow(environment?: ConvexEnvironment) {
  const days = Number(environment?.YOUTUBE_ANALYZER_RETENTION_DAYS ?? process.env.YOUTUBE_ANALYZER_RETENTION_DAYS ?? 30);
  return (Number.isFinite(days) && days > 0 ? days : 30) * 24 * 60 * 60 * 1000;
}
