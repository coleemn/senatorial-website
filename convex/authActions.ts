'use node';

import crypto from 'node:crypto';
import { action, internalAction } from './_generated/server';
import { internal } from './_generated/api';
import { v } from 'convex/values';
import type { Doc } from './_generated/dataModel';
import { isValidEmail, normalizeEmail, toPublicAdmin } from './authHelpers';

const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  if (typeof password !== 'string' || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexDigest] = parts;
  if (!salt || !hexDigest) return false;

  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hexDigest, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

/**
 * Administrator Sign-In action.
 * Preserves scrypt-salted hashing, timing-safe comparison, rate limiting,
 * and SHA-256-hashed 8-hour server-side sessions.
 */
export const login = action({
  args: {
    email: v.string(),
    password: v.string(),
  },
  handler: async (
    ctx,
    { email, password }
  ): Promise<{
    authenticated: true;
    sessionToken: string;
    user: ReturnType<typeof toPublicAdmin>;
  }> => {
    const cleanEmail = normalizeEmail(email);

    // Rate limit per email bucket (10 attempts / 15 min) + global login bucket (30 / 15 min)
    const emailLimit = await ctx.runMutation(internal.rateLimit.checkRateLimit, {
      key: `login:email:${cleanEmail || 'empty'}`,
      limit: 10,
      windowMs: 15 * 60 * 1000,
    });
    const globalLimit = await ctx.runMutation(internal.rateLimit.checkRateLimit, {
      key: 'login:global',
      limit: 40,
      windowMs: 15 * 60 * 1000,
    });

    if (!emailLimit.allowed || !globalLimit.allowed) {
      throw new Error('Too many login attempts. Please wait 15 minutes.');
    }

    const hasAdmin = await ctx.runQuery(internal.auth.hasAnyAdminInternal, {});
    if (!hasAdmin) {
      throw new Error(
        'No administrator accounts exist yet. Create one manually using `npx convex run authActions:createAdmin`.'
      );
    }

    if (!cleanEmail || !password) {
      throw new Error('Email and password are required.');
    }

    const admin: Doc<'admins'> | null = await ctx.runQuery(
      internal.auth.findActiveAdminByEmail,
      {
        email: cleanEmail,
      }
    );

    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      throw new Error('Invalid email or password.');
    }

    await ctx.runMutation(internal.auth.touchLastLogin, { userId: admin._id });

    const rawToken = crypto.randomBytes(32).toString('base64url');
    const tokenHash = sha256Hex(rawToken);
    const expiresAt = Date.now() + SESSION_TTL_MS;

    await ctx.runMutation(internal.auth.createSessionRecord, {
      userId: admin._id,
      tokenHash,
      expiresAt,
    });

    return {
      authenticated: true,
      sessionToken: rawToken,
      user: toPublicAdmin({ ...admin, lastLoginAt: new Date().toISOString() }),
    };
  },
});

/**
 * Manual Administrator Account Creation (INTERNAL ONLY — never callable from browser).
 * Run strictly from your terminal via:
 *   npx convex run authActions:createAdmin '{"email":"...","name":"...","role":"super_admin","password":"..."}'
 */
export const createAdmin = internalAction({
  args: {
    email: v.string(),
    name: v.optional(v.string()),
    role: v.union(v.literal('super_admin'), v.literal('editor')),
    password: v.string(),
  },
  handler: async (
    ctx,
    { email, name, role, password }
  ): Promise<ReturnType<typeof toPublicAdmin>> => {
    const cleanEmail = normalizeEmail(email);
    if (!isValidEmail(cleanEmail)) {
      throw new Error('Please provide a valid email address.');
    }
    if (typeof password !== 'string' || password.length < 10) {
      throw new Error('Password must be at least 10 characters long.');
    }

    const passwordHash = hashPassword(password);
    return ctx.runMutation(internal.auth.insertAdmin, {
      email: cleanEmail,
      name: name || 'Administrator',
      role,
      passwordHash,
    });
  },
});
