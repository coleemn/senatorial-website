import { ConvexHttpClient } from 'convex/browser';
import { makeFunctionReference } from 'convex/server';

const rawUrl = (import.meta.env?.VITE_CONVEX_URL || '').trim().replace(/\/+$/, '');

export const CONVEX_URL = rawUrl;
export const isConvexConfigured = Boolean(rawUrl);

let cachedClient = null;

/**
 * Returns a lazy singleton ConvexHttpClient (browser-safe and SSR-safe —
 * never opens WebSockets or runs network calls during Vite SSR prerender).
 */
export function getConvexClient() {
  if (!rawUrl) return null;
  if (!cachedClient) {
    cachedClient = new ConvexHttpClient(rawUrl);
  }
  return cachedClient;
}

/**
 * Typed-by-name references to Convex functions.
 * Using makeFunctionReference keeps builds working smoothly both before and
 * after `npx convex dev` / `npx convex deploy` generates `convex/_generated/`.
 */
export const convexApi = {
  auth: {
    getAuthStatus: makeFunctionReference('auth:getAuthStatus'),
    me: makeFunctionReference('auth:me'),
    logout: makeFunctionReference('auth:logout'),
    listAdmins: makeFunctionReference('auth:listAdmins'),
    setAdminActive: makeFunctionReference('auth:setAdminActive'),
  },
  authActions: {
    login: makeFunctionReference('authActions:login'),
  },
  videos: {
    list: makeFunctionReference('videos:list'),
    generateUploadUrl: makeFunctionReference('videos:generateUploadUrl'),
    create: makeFunctionReference('videos:create'),
    update: makeFunctionReference('videos:update'),
    remove: makeFunctionReference('videos:remove'),
  },
  mpesa: {
    getPublicStatus: makeFunctionReference('mpesa:getPublicStatus'),
    listTransactions: makeFunctionReference('mpesa:listTransactions'),
  },
  mpesaActions: {
    getConfig: makeFunctionReference('mpesaActions:getConfig'),
    initiateStkPush: makeFunctionReference('mpesaActions:initiateStkPush'),
  },
  volunteers: {
    submit: makeFunctionReference('volunteers:submit'),
    list: makeFunctionReference('volunteers:list'),
    updateStatus: makeFunctionReference('volunteers:updateStatus'),
  },
};

export const SESSION_STORAGE_KEY = 'rmn_admin_session_token';

export function readStoredSessionToken() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function writeStoredSessionToken(token) {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function isAuthErrorMessage(msg) {
  const text = String(msg || '').toLowerCase();
  return text.includes('authentication required') || text.includes('sign in at /admin/login');
}
