import { internalMutation, type MutationCtx } from './_generated/server';
import { v } from 'convex/values';

/**
 * Shared atomic rate-limit helper for direct use inside mutations.
 */
export async function applyRateLimit(
  ctx: MutationCtx,
  { key, limit, windowMs }: { key: string; limit: number; windowMs: number }
) {
  const now = Date.now();
  const existing = await ctx.db
    .query('rateLimits')
    .withIndex('by_key', (q) => q.eq('key', key))
    .first();

  if (!existing || now > existing.resetAt) {
    if (existing) {
      await ctx.db.patch(existing._id, { count: 1, resetAt: now + windowMs });
    } else {
      await ctx.db.insert('rateLimits', { key, count: 1, resetAt: now + windowMs });
    }
    return { allowed: true, count: 1 };
  }

  const nextCount = existing.count + 1;
  await ctx.db.patch(existing._id, { count: nextCount });
  return { allowed: nextCount <= limit, count: nextCount };
}

/**
 * Persistent, atomic rate limiter replacing the old in-memory Map.
 */
export const checkRateLimit = internalMutation({
  args: {
    key: v.string(),
    limit: v.number(),
    windowMs: v.number(),
  },
  handler: async (ctx, args) => applyRateLimit(ctx, args),
});
