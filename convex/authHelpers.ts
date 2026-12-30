import type { MutationCtx, QueryCtx } from './_generated/server';
import type { Doc } from './_generated/dataModel';

export const ROLES = {
  SUPER_ADMIN: 'super_admin' as const,
  EDITOR: 'editor' as const,
};

export type AdminRole = 'super_admin' | 'editor';

export function normalizeEmail(email: string): string {
  return String(email || '').trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(email));
}

export function toPublicAdmin(admin: Doc<'admins'>) {
  return {
    id: admin._id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    active: admin.active,
    createdAt: admin.createdAt,
    lastLoginAt: admin.lastLoginAt ?? null,
  };
}

/**
 * SHA-256 hex digest using Web Crypto API (works in Convex V8 runtime).
 */
export async function hashSessionToken(token: string): Promise<string> {
  const bytes = new TextEncoder().encode(String(token));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Constant-time string comparison for fixed-length hex hashes.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function getSessionAdmin(
  ctx: QueryCtx | MutationCtx,
  sessionToken?: string | null
): Promise<Doc<'admins'> | null> {
  if (!sessionToken || typeof sessionToken !== 'string') return null;

  const tokenHash = await hashSessionToken(sessionToken);
  const session = await ctx.db
    .query('sessions')
    .withIndex('by_tokenHash', (q) => q.eq('tokenHash', tokenHash))
    .first();

  if (!session || session.expiresAt <= Date.now()) {
    return null;
  }

  const admin = await ctx.db.get(session.userId);
  if (!admin || !admin.active) {
    return null;
  }

  return admin;
}

export async function requireRole(
  ctx: QueryCtx | MutationCtx,
  sessionToken: string | undefined | null,
  allowedRoles: AdminRole[] = [ROLES.SUPER_ADMIN, ROLES.EDITOR]
): Promise<Doc<'admins'>> {
  const admin = await getSessionAdmin(ctx, sessionToken);
  if (!admin) {
    throw new Error('Authentication required. Please sign in at /admin/login.');
  }
  if (!allowedRoles.includes(admin.role)) {
    throw new Error(`Access denied. Required role: ${allowedRoles.join(' or ')}.`);
  }
  return admin;
}
