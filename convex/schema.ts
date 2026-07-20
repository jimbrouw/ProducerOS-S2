import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const retentionFields = {
  ownerUserId: v.string(),
  isolationKey: v.string(),
  retentionExpiresAt: v.number(),
};

export default defineSchema({
  youtubeConnections: defineTable({
    ...retentionFields,
    channelId: v.string(),
    channelTitle: v.string(),
    connectedAt: v.string(),
    refreshedAt: v.string(),
    scopes: v.array(v.string()),
    encryptedAccessToken: v.string(),
    encryptedRefreshToken: v.optional(v.string()),
    tokenExpiresAt: v.optional(v.string()),
    updatedAt: v.number(),
  }).index("by_isolation_key", ["isolationKey"]),

  youtubeWorkspaceRecords: defineTable({
    ...retentionFields,
    recordType: v.union(
      v.literal("source"),
      v.literal("video"),
      v.literal("analysis"),
      v.literal("draft"),
      v.literal("reach-job"),
      v.literal("transcript"),
      v.literal("connection-state"),
    ),
    recordId: v.string(),
    channelId: v.optional(v.string()),
    payload: v.any(),
    updatedAt: v.number(),
  })
    .index("by_isolation_key", ["isolationKey"])
    .index("by_record", ["isolationKey", "recordType", "recordId"]),

  youtubeAuditEvents: defineTable({
    ...retentionFields,
    action: v.string(),
    note: v.string(),
    channelId: v.optional(v.string()),
    recordId: v.optional(v.string()),
    occurredAt: v.string(),
  }).index("by_isolation_key", ["isolationKey"]),
});
