import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const recordType = v.union(
  v.literal("source"),
  v.literal("video"),
  v.literal("analysis"),
  v.literal("draft"),
  v.literal("reach-job"),
  v.literal("transcript"),
  v.literal("connection-state"),
);

async function requireIdentity(ctx: { auth: { getUserIdentity: () => Promise<{ tokenIdentifier: string } | null> } }) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Not authenticated");
  return {
    ownerUserId: identity.tokenIdentifier,
    isolationKey: `produceros:${identity.tokenIdentifier}`,
  };
}

export const listWorkspaceRecords = query({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const records = await ctx.db
      .query("youtubeWorkspaceRecords")
      .withIndex("by_isolation_key", (q) => q.eq("isolationKey", identity.isolationKey))
      .collect();

    return records.filter((record) => record.ownerUserId === identity.ownerUserId);
  },
});

export const upsertWorkspaceRecord = mutation({
  args: {
    recordType,
    recordId: v.string(),
    channelId: v.optional(v.string()),
    payload: v.any(),
    retentionExpiresAt: v.number(),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    const existing = await ctx.db
      .query("youtubeWorkspaceRecords")
      .withIndex("by_record", (q) => q.eq("isolationKey", identity.isolationKey))
      .collect()
      .then((records) => records.find((record) => record.recordType === args.recordType && record.recordId === args.recordId));

    const value = {
      ...args,
      ownerUserId: identity.ownerUserId,
      isolationKey: identity.isolationKey,
      updatedAt: Date.now(),
    };

    if (existing && existing.ownerUserId === identity.ownerUserId) {
      await ctx.db.patch(existing._id, value);
      return existing._id;
    }

    return ctx.db.insert("youtubeWorkspaceRecords", value);
  },
});

export const appendAuditEvent = mutation({
  args: {
    action: v.string(),
    note: v.string(),
    channelId: v.optional(v.string()),
    recordId: v.optional(v.string()),
    retentionExpiresAt: v.number(),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    ctx.db.insert("youtubeAuditEvents", {
      ...args,
      ownerUserId: identity.ownerUserId,
      isolationKey: identity.isolationKey,
      occurredAt: new Date().toISOString(),
    });
  },
});

export const purgeExpiredWorkspaceData = mutation({
  args: { now: v.number() },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    const records = await ctx.db
      .query("youtubeWorkspaceRecords")
      .withIndex("by_isolation_key", (q) => q.eq("isolationKey", identity.isolationKey))
      .collect();
    const audits = await ctx.db
      .query("youtubeAuditEvents")
      .withIndex("by_isolation_key", (q) => q.eq("isolationKey", identity.isolationKey))
      .collect();

    for (const record of records) {
      if (record.ownerUserId === identity.ownerUserId && record.retentionExpiresAt <= args.now) await ctx.db.delete(record._id);
    }
    for (const audit of audits) {
      if (audit.ownerUserId === identity.ownerUserId && audit.retentionExpiresAt <= args.now) await ctx.db.delete(audit._id);
    }

    return { records: records.length, audits: audits.length };
  },
});

export const replaceWorkspaceRecords = mutation({
  args: {
    records: v.array(v.object({
      recordType,
      recordId: v.string(),
      channelId: v.optional(v.string()),
      payload: v.any(),
      retentionExpiresAt: v.number(),
    })),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    const existing = await ctx.db
      .query("youtubeWorkspaceRecords")
      .withIndex("by_isolation_key", (q) => q.eq("isolationKey", identity.isolationKey))
      .collect();

    for (const record of existing) {
      if (record.ownerUserId === identity.ownerUserId) await ctx.db.delete(record._id);
    }

    for (const record of args.records) {
      await ctx.db.insert("youtubeWorkspaceRecords", {
        ...record,
        ownerUserId: identity.ownerUserId,
        isolationKey: identity.isolationKey,
        updatedAt: Date.now(),
      });
    }

    return { replaced: args.records.length };
  },
});
