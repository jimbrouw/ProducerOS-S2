import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type {
  AuditEvent,
  BrickAnalysisRecord,
  DraftReceipt,
  ReachJob,
  ManualTranscriptEvidence,
  VideoEvidence,
  WatchlistSource,
} from "./data-contracts";
import { getConvexConfiguration, readConvexWorkspaceStore, writeConvexWorkspaceStore } from "./convex-store";

const storeDirectory = path.join(process.cwd(), ".producer-os");
const storePath = path.join(storeDirectory, "youtube-data.json");
let writeQueue: Promise<void> = Promise.resolve();

export type WorkspaceStore = {
  sources: WatchlistSource[];
  videos: VideoEvidence[];
  analyses: BrickAnalysisRecord[];
  drafts: DraftReceipt[];
  reachJobs: ReachJob[];
  audit: AuditEvent[];
  transcripts: ManualTranscriptEvidence[];
  connectionState?: {
    state: "disconnected" | "failed";
    occurredAt: string;
    note: string;
    connection?: {
      channelId: string;
      channelTitle: string;
      connectedAt: string;
      refreshedAt: string;
      scopes: string[];
    };
  };
};

const emptyStore = (): WorkspaceStore => ({
  sources: [],
  videos: [],
  analyses: [],
  drafts: [],
  reachJobs: [],
  audit: [],
  transcripts: [],
});

export async function readWorkspaceStore(): Promise<WorkspaceStore> {
  const convex = getConvexConfiguration();
  if (convex.configured) return readConvexWorkspaceStore();
  try {
    const parsed = JSON.parse(await readFile(storePath, "utf8")) as Partial<WorkspaceStore>;
    return {
      ...emptyStore(),
      ...parsed,
      sources: parsed.sources ?? [],
      videos: parsed.videos ?? [],
      analyses: parsed.analyses ?? [],
      drafts: parsed.drafts ?? [],
      reachJobs: parsed.reachJobs ?? [],
      audit: parsed.audit ?? [],
      transcripts: parsed.transcripts ?? [],
    };
  } catch (error: unknown) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return emptyStore();
    throw error;
  }
}

export async function writeWorkspaceStore(store: WorkspaceStore) {
  if (getConvexConfiguration().configured) {
    await writeConvexWorkspaceStore(store);
    return;
  }
  await mkdir(storeDirectory, { recursive: true, mode: 0o700 });
  const temporaryPath = `${storePath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(store, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
  await rename(temporaryPath, storePath);
}

export async function updateWorkspaceStore(mutator: (store: WorkspaceStore) => WorkspaceStore | Promise<WorkspaceStore>) {
  const operation = writeQueue.then(async () => {
    const next = await mutator(await readWorkspaceStore());
    await writeWorkspaceStore(next);
    return next;
  });
  writeQueue = operation.then(() => undefined, () => undefined);
  return operation;
}

export async function addAuditEvent(event: Omit<AuditEvent, "id" | "occurredAt">) {
  const entry: AuditEvent = { ...event, id: randomUUID(), occurredAt: new Date().toISOString() };
  await updateWorkspaceStore((store) => ({ ...store, audit: [...store.audit, entry].slice(-250) }));
  return entry;
}

export async function deleteWorkspaceData() {
  try {
    await unlink(storePath);
  } catch (error: unknown) {
    if (!(error instanceof Error) || !("code" in error) || error.code !== "ENOENT") throw error;
  }
}
