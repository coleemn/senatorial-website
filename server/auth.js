import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { loadEnv } from './env.js';

loadEnv();

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  EDITOR: 'editor',
};

export const VALID_ROLES = new Set(Object.values(ROLES));
export const SESSION_COOKIE_NAME = 'rmn_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

const DATA_DIR = path.resolve(
  (process.env.DATA_DIR || '').trim() || path.join(process.cwd(), 'server', 'data')
);
const ADMINS_FILE = path.join(DATA_DIR, 'admins.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');

function ensureStoreFile(filePath) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify([], null, 2), { encoding: 'utf8', mode: 0o600 });
  }
}

function readJsonArray(filePath) {
  ensureStoreFile(filePath);
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeJsonArray(filePath, items) {
  ensureStoreFile(filePath);
  const tmpFile = `${filePath}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(items, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, filePath);
}

/**
 * Timing-safe string comparison using SHA-256 digests so lengths never leak.
 */
export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(email));
}

/**
 * Hash password with Node built-in scrypt + per-user random 16-byte salt.
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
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

// -------------------- Admin Accounts Store --------------------

export function readAdmins() {
  return readJsonArray(ADMINS_FILE);
}

export function hasAnyAdmin() {
  return readAdmins().some((u) => u.active !== false);
}

export function findAdminByEmail(email) {
  const target = normalizeEmail(email);
  return readAdmins().find((u) => normalizeEmail(u.email) === target && u.active !== false) || null;
}

export function findAdminById(id) {
  return readAdmins().find((u) => u.id === id && u.active !== false) || null;
}

export function toPublicAdmin(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active !== false,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt || null,
  };
}

export function listAdminsSafe() {
  return readAdmins().map(toPublicAdmin);
}

/**
 * Create an administrator account manually (used strictly by CLI script — never exposed publicly).
 */
export function createAdminAccount({ email, password, name = 'Administrator', role = ROLES.EDITOR }) {
  const cleanEmail = normalizeEmail(email);
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Please provide a valid email address.');
  }
  if (typeof password !== 'string' || password.length < 10) {
    throw new Error('Password must be at least 10 characters long.');
  }
  if (!VALID_ROLES.has(role)) {
    throw new Error(`Invalid role "${role}". Allowed roles: ${Array.from(VALID_ROLES).join(', ')}.`);
  }

  const admins = readAdmins();
  if (admins.some((u) => normalizeEmail(u.email) === cleanEmail)) {
    throw new Error(`An admin account with email "${cleanEmail}" already exists.`);
  }

  const record = {
    id: `adm_${crypto.randomBytes(8).toString('hex')}`,
    name: String(name || 'Administrator').trim().slice(0, 80),
    email: cleanEmail,
    role,
    passwordHash: hashPassword(password),
    active: true,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  };

  admins.push(record);
  writeJsonArray(ADMINS_FILE, admins);
  return toPublicAdmin(record);
}

export function touchAdminLastLogin(id) {
  const admins = readAdmins();
  const idx = admins.findIndex((u) => u.id === id);
  if (idx === -1) return;
  admins[idx].lastLoginAt = new Date().toISOString();
  writeJsonArray(ADMINS_FILE, admins);
}

export function setAdminActive(id, active) {
  const admins = readAdmins();
  const idx = admins.findIndex((u) => u.id === id);
  if (idx === -1) throw new Error('Admin account not found.');

  if (!active && admins[idx].role === ROLES.SUPER_ADMIN) {
    const otherActiveSuperAdmins = admins.filter(
      (u) => u.id !== id && u.role === ROLES.SUPER_ADMIN && u.active !== false
    );
    if (otherActiveSuperAdmins.length === 0) {
      throw new Error('Cannot disable the last active super_admin account.');
    }
  }

  admins[idx].active = Boolean(active);
  writeJsonArray(ADMINS_FILE, admins);
  if (!active) {
    revokeAllSessionsForUser(id);
  }
  return toPublicAdmin(admins[idx]);
}

// -------------------- Server-Side Sessions Store --------------------

function hashSessionToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function readActiveSessions() {
  const now = Date.now();
  const all = readJsonArray(SESSIONS_FILE);
  const active = all.filter((s) => typeof s.expiresAt === 'number' && s.expiresAt > now);
  if (active.length !== all.length) {
    writeJsonArray(SESSIONS_FILE, active);
  }
  return active;
}

export function createSession(user) {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(rawToken);
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;

  const sessions = readActiveSessions();
  sessions.push({
    tokenHash,
    userId: user.id,
    createdAt: now,
    lastSeenAt: now,
    expiresAt,
  });
  writeJsonArray(SESSIONS_FILE, sessions);

  return { rawToken, expiresAt };
}

export function revokeSessionToken(rawToken) {
  if (!rawToken) return;
  const targetHash = hashSessionToken(rawToken);
  const sessions = readActiveSessions();
  const remaining = sessions.filter((s) => !safeEqual(s.tokenHash, targetHash));
  if (remaining.length !== sessions.length) {
    writeJsonArray(SESSIONS_FILE, remaining);
  }
}

export function revokeAllSessionsForUser(userId) {
  const sessions = readActiveSessions();
  const remaining = sessions.filter((s) => s.userId !== userId);
  if (remaining.length !== sessions.length) {
    writeJsonArray(SESSIONS_FILE, remaining);
  }
}

export function parseCookies(cookieHeader = '') {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

export function extractSessionToken(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  return cookies[SESSION_COOKIE_NAME] || null;
}

export function isSecureRequest(req) {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string') return proto.split(',')[0].trim() === 'https';
  return process.env.NODE_ENV === 'production' || Boolean(req.socket?.encrypted);
}

export function buildSessionCookie(rawToken, req) {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${maxAge}`,
  ];
  if (isSecureRequest(req)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function buildClearSessionCookie(req) {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    'Max-Age=0',
  ];
  if (isSecureRequest(req)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function getAuthenticatedAdmin(req) {
  const rawToken = extractSessionToken(req);
  if (!rawToken) return null;

  const targetHash = hashSessionToken(rawToken);
  const sessions = readActiveSessions();
  const session = sessions.find((s) => safeEqual(s.tokenHash, targetHash));
  if (!session) return null;

  const user = findAdminById(session.userId);
  if (!user) {
    revokeSessionToken(rawToken);
    return null;
  }

  return toPublicAdmin(user);
}

export function hasRole(user, allowedRoles = []) {
  if (!user || !user.role) return false;
  if (!allowedRoles.length) return true;
  return allowedRoles.includes(user.role);
}
