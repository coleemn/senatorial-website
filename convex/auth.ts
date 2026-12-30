import { internalMutation, internalQuery, mutation, query } from './_generated/server';
import { v } from 'convex/values';
import {
  getSessionAdmin,
  hashSessionToken,
  normalizeEmail,
  requireRole,
  ROLES,
  toPublicAdmin,
} from './authHelpers';

/**
 * Public-safe status check (never exposes emails, IDs, or hashes).
 */
export const getAuthStatus = query({
  args: {},
  handler: async (ctx) => {
    const admins = await ctx.db.query('admins').collect();
    return {
      authConfigured: admins.some((a) => a.active),
    };
  },
});

/**
 * Verify the caller's session token and return safe public profile.
 */
export const me = query({
  args: {
    sessionToken: v.optional(v.string()),
  },
  handler: async (ctx, { sessionToken }) => {
    const admins = await ctx.db.query('admins').collect();
    const authConfigured = admins.some((a) => a.active);
    const admin = await getSessionAdmin(ctx, sessionToken);
    if (!admin) {
      return {
        authenticated: false,
        authConfigured,
        user: null,
      };
    }
    return {
      authenticated: true,
      authConfigured: true,
      user: toPublicAdmin(admin),
    };
  },
});

/**
 * Revoke a session token (logout).
 */
export const logout = mutation({
  args: {
    sessionToken: v.optional(v.string()),
  },
  handler: async (ctx, { sessionToken }) => {
    if (!sessionToken) return { loggedOut: true };
    const tokenHash = await hashSessionToken(sessionToken);
    const session = await ctx.db
      .query('sessions')
      .withIndex('by_tokenHash', (q) => q.eq('tokenHash', tokenHash))
      .first();
    if (session) {
      await ctx.db.delete(session._id);
    }
    return { loggedOut: true };
  },
});

/**
 * List administrators (super_admin ONLY, safe fields only).
 */
export const listAdmins = query({
  args: {
    sessionToken: v.optional(v.string()),
  },
  handler: async (ctx, { sessionToken }) => {
    await requireRole(ctx, sessionToken, [ROLES.SUPER_ADMIN]);
    const admins = await ctx.db.query('admins').collect();
    return { users: admins.map(toPublicAdmin) };
  },
});

/**
 * Activate/deactivate an admin account (super_admin ONLY).
 * Blocks disabling self or the last active super_admin and revokes active sessions.
 */
export const setAdminActive = mutation({
  args: {
    sessionToken: v.optional(v.string()),
    targetId: v.id('admins'),
    active: v.boolean(),
  },
  handler: async (ctx, { sessionToken, targetId, active }) => {
    const actor = await requireRole(ctx, sessionToken, [ROLES.SUPER_ADMIN]);
    if (targetId === actor._id && !active) {
      throw new Error('You cannot deactivate your own active account.');
    }

    const target = await ctx.db.get(targetId);
    if (!target) {
      throw new Error('Admin account not found.');
    }

    if (!active && target.role === ROLES.SUPER_ADMIN) {
      const allAdmins = await ctx.db.query('admins').collect();
      const otherActiveSupers = allAdmins.filter(
        (u) => u._id !== targetId && u.role === ROLES.SUPER_ADMIN && u.active
      );
      if (otherActiveSupers.length === 0) {
        throw new Error('Cannot disable the last active super_admin account.');
      }
    }

    await ctx.db.patch(targetId, { active });

    if (!active) {
      const userSessions = await ctx.db
        .query('sessions')
        .withIndex('by_userId', (q) => q.eq('userId', targetId))
        .collect();
      for (const s of userSessions) {
        await ctx.db.delete(s._id);
      }
    }

    const updated = await ctx.db.get(targetId);
    return { user: updated ? toPublicAdmin(updated) : null };
  },
});

// -------------------- Internal Helpers (never callable from browser) --------------------

export const hasAnyAdminInternal = internalQuery({
  args: {},
  handler: async (ctx) => {
    const admins = await ctx.db.query('admins').collect();
    return admins.some((a) => a.active);
  },
});

export const findActiveAdminByEmail = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const normalized = normalizeEmail(email);
    const admin = await ctx.db
      .query('admins')
      .withIndex('by_email', (q) => q.eq('email', normalized))
      .first();
    if (!admin || !admin.active) return null;
    return admin;
  },
});

export const insertAdmin = internalMutation({
  args: {
    name: v.string(),
    email: v.string(),
    role: v.union(v.literal('super_admin'), v.literal('editor')),
    passwordHash: v.string(),
  },
  handler: async (ctx, args) => {
    const normalized = normalizeEmail(args.email);
    const existing = await ctx.db
      .query('admins')
      .withIndex('by_email', (q) => q.eq('email', normalized))
      .first();
    if (existing) {
      throw new Error(`An admin account with email "${normalized}" already exists.`);
    }

    const id = await ctx.db.insert('admins', {
      name: args.name.trim().slice(0, 80) || 'Administrator',
      email: normalized,
      role: args.role,
      passwordHash: args.passwordHash,
      active: true,
      createdAt: new Date().toISOString(),
    });
    const created = await ctx.db.get(id);
    if (!created) throw new Error('Failed to create administrator record.');
    return toPublicAdmin(created);
  },
});

export const createSessionRecord = internalMutation({
  args: {
    userId: v.id('admins'),
    tokenHash: v.string(),
    expiresAt: v.number(),
  },
  handler: async (ctx, { userId, tokenHash, expiresAt }) => {
    const now = Date.now();
    // Prune expired sessions opportunistically
    const existing = await ctx.db
      .query('sessions')
      .withIndex('by_userId', (q) => q.eq('userId', userId))
      .collect();
    for (const s of existing) {
      if (s.expiresAt <= now) {
        await ctx.db.delete(s._id);
      }
    }

    await ctx.db.insert('sessions', {
      userId,
      tokenHash,
      createdAt: now,
      expiresAt,
    });
  },
});

export const touchLastLogin = internalMutation({
  args: { userId: v.id('admins') },
  handler: async (ctx, { userId }) => {
    await ctx.db.patch(userId, { lastLoginAt: new Date().toISOString() });
  },
});
