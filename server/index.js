import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { loadEnv } from './env.js';
import {
  buildClearSessionCookie,
  buildSessionCookie,
  createSession,
  extractSessionToken,
  findAdminByEmail,
  getAuthenticatedAdmin,
  hasAnyAdmin,
  hasRole,
  listAdminsSafe,
  revokeSessionToken,
  ROLES,
  setAdminActive,
  toPublicAdmin,
  touchAdminLastLogin,
  verifyPassword,
} from './auth.js';
import {
  deleteUploadedFileIfOwned,
  readVideos,
  sanitizeVideoPayload,
  sortVideos,
  UPLOADS_DIR,
  writeVideos,
} from './videoStore.js';
import {
  getPublicMpesaStatus,
  getPublicTransactionStatus,
  initiateStkPush,
  listAdminTransactions,
  processDarajaCallback,
} from './mpesa.js';

loadEnv();

const PORT = Number(process.env.PORT) || 3001;
const MAX_UPLOAD_BYTES = (Number(process.env.MAX_VIDEO_UPLOAD_MB) || 50) * 1024 * 1024;
const DIST_DIR = path.resolve(process.cwd(), 'dist');

const ALLOWED_VIDEO_TYPES = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/ogg': '.ogg',
  'video/quicktime': '.mov',
};

const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg',
  '.mov': 'video/quicktime',
  '.ico': 'image/x-icon',
};

// Simple in-memory rate limiter
const rateBuckets = new Map();
function isRateLimited(key, limit, windowMs) {
  const now = Date.now();
  const bucket = rateBuckets.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > bucket.resetAt) {
    bucket.count = 0;
    bucket.resetAt = now + windowMs;
  }
  bucket.count += 1;
  rateBuckets.set(key, bucket);
  return bucket.count > limit;
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
}

function getAllowedOrigins() {
  return (process.env.ALLOWED_ORIGIN || '')
    .split(',')
    .map((value) => value.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

function setCorsHeaders(req, res) {
  const allowedOrigins = getAllowedOrigins();
  const origin = (req.headers.origin || '').trim().replace(/\/+$/, '');
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,X-File-Name');
    res.setHeader('Vary', 'Origin');
  }
}

function isOriginAllowedForMutation(req) {
  const rawOrigin = req.headers.origin;
  if (!rawOrigin) return true; // Non-browser clients / same-origin requests without Origin header
  const origin = String(rawOrigin).trim().replace(/\/+$/, '');
  const allowedOrigins = getAllowedOrigins();
  if (allowedOrigins.includes(origin)) return true;
  try {
    const parsedOrigin = new URL(origin);
    const reqHost = (req.headers.host || '').toLowerCase();
    return parsedOrigin.host.toLowerCase() === reqHost;
  } catch {
    return false;
  }
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];

    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Request body too large.'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload.'), { statusCode: 400 }));
      }
    });

    req.on('error', reject);
  });
}

function saveRawUpload(req, contentType, allowedMap, maxBytes) {
  return new Promise((resolve, reject) => {
    const ext = allowedMap[contentType];
    if (!ext) {
      reject(
        Object.assign(new Error(`Unsupported file type: ${contentType || 'unknown'}`), {
          statusCode: 415,
        })
      );
      return;
    }

    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    const filename = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
    const targetPath = path.join(UPLOADS_DIR, filename);
    const writeStream = fs.createWriteStream(targetPath);

    let size = 0;
    let aborted = false;

    const cleanup = () => {
      aborted = true;
      writeStream.destroy();
      if (fs.existsSync(targetPath)) {
        try {
          fs.unlinkSync(targetPath);
        } catch {
          // ignore
        }
      }
    };

    req.on('data', (chunk) => {
      if (aborted) return;
      size += chunk.length;
      if (size > maxBytes) {
        cleanup();
        reject(
          Object.assign(
            new Error(`File exceeds maximum allowed size (${Math.round(maxBytes / 1024 / 1024)} MB).`),
            { statusCode: 413 }
          )
        );
        req.destroy();
        return;
      }
      writeStream.write(chunk);
    });

    req.on('end', () => {
      if (aborted) return;
      writeStream.end(() => {
        if (size === 0) {
          cleanup();
          reject(Object.assign(new Error('Empty file upload.'), { statusCode: 400 }));
          return;
        }
        resolve({ url: `/uploads/${filename}`, filename, size });
      });
    });

    req.on('error', (err) => {
      cleanup();
      reject(err);
    });
  });
}

function serveStaticFile(req, res, baseDir, relPath) {
  const safePath = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, '');
  const fullPath = path.resolve(baseDir, safePath);

  if (!fullPath.startsWith(baseDir) || !fs.existsSync(fullPath)) {
    return false;
  }

  const stat = fs.statSync(fullPath);
  if (!stat.isFile()) return false;

  const ext = path.extname(fullPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  // Support Range requests for smooth HTML5 video seeking
  const rangeHeader = req.headers.range;
  if (rangeHeader && contentType.startsWith('video/')) {
    const parts = rangeHeader.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start >= stat.size || end >= stat.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
      res.end();
      return true;
    }

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      'Content-Type': contentType,
    });
    fs.createReadStream(fullPath, { start, end }).pipe(res);
    return true;
  }

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': stat.size,
    'Accept-Ranges': contentType.startsWith('video/') ? 'bytes' : 'none',
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
  });
  fs.createReadStream(fullPath).pipe(res);
  return true;
}

/**
 * Enforce server-side session authentication and Role-Based Access Control (RBAC).
 */
function requireRole(req, res, allowedRoles = [ROLES.SUPER_ADMIN, ROLES.EDITOR]) {
  if (req.method !== 'GET' && !isOriginAllowedForMutation(req)) {
    sendJson(res, 403, { error: 'Forbidden: cross-origin request rejected.' });
    return null;
  }

  const user = getAuthenticatedAdmin(req);
  if (!user) {
    sendJson(res, 401, { error: 'Authentication required. Please sign in at /admin/login.' });
    return null;
  }

  if (!hasRole(user, allowedRoles)) {
    sendJson(res, 403, {
      error: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
    });
    return null;
  }

  return user;
}

const server = http.createServer(async (req, res) => {
  setSecurityHeaders(res);
  setCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;
  const ip = getClientIp(req);

  try {
    // -------------------- Public Health --------------------
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        authConfigured: hasAnyAdmin(),
        mpesaConfigured: getPublicMpesaStatus().configured,
        uploadsEnabled: true,
      });
    }

    // -------------------- Admin Auth (No public registration!) --------------------
    if (req.method === 'GET' && pathname === '/api/admin/me') {
      const user = getAuthenticatedAdmin(req);
      if (!user) {
        return sendJson(res, 401, {
          authenticated: false,
          authConfigured: hasAnyAdmin(),
          user: null,
        });
      }
      return sendJson(res, 200, {
        authenticated: true,
        authConfigured: true,
        user,
      });
    }

    if (req.method === 'POST' && pathname === '/api/admin/login') {
      if (!isOriginAllowedForMutation(req)) {
        return sendJson(res, 403, { error: 'Forbidden: cross-origin request rejected.' });
      }
      if (isRateLimited(`login:${ip}`, 10, 15 * 60 * 1000)) {
        return sendJson(res, 429, { error: 'Too many login attempts. Please wait 15 minutes.' });
      }
      if (!hasAnyAdmin()) {
        return sendJson(res, 503, {
          error: 'No administrator accounts exist yet. Create one manually using `npm run create-admin`.',
          authConfigured: false,
        });
      }

      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!email || !password) {
        return sendJson(res, 400, { error: 'Email and password are required.' });
      }

      const admin = findAdminByEmail(email);
      // Always perform password check behavior safely without revealing whether the email exists
      if (!admin || !verifyPassword(password, admin.passwordHash)) {
        return sendJson(res, 401, { error: 'Invalid email or password.' });
      }

      touchAdminLastLogin(admin.id);
      const { rawToken } = createSession(admin);

      return sendJson(
        res,
        200,
        { authenticated: true, user: toPublicAdmin({ ...admin, lastLoginAt: new Date().toISOString() }) },
        { 'Set-Cookie': buildSessionCookie(rawToken, req) }
      );
    }

    if (req.method === 'POST' && pathname === '/api/admin/logout') {
      if (!isOriginAllowedForMutation(req)) {
        return sendJson(res, 403, { error: 'Forbidden: cross-origin request rejected.' });
      }
      const token = extractSessionToken(req);
      revokeSessionToken(token);
      return sendJson(
        res,
        200,
        { loggedOut: true },
        { 'Set-Cookie': buildClearSessionCookie(req) }
      );
    }

    // Explicitly block any public registration attempts
    if (
      pathname === '/api/admin/register' ||
      pathname === '/api/admin/signup' ||
      pathname === '/api/auth/register' ||
      pathname === '/api/register'
    ) {
      return sendJson(res, 403, {
        error: 'Public registration is disabled. Administrator accounts must be created manually on the server.',
      });
    }

    // -------------------- Admin User Directory (super_admin ONLY, read + status) --------------------
    if (req.method === 'GET' && pathname === '/api/admin/users') {
      const user = requireRole(req, res, [ROLES.SUPER_ADMIN]);
      if (!user) return;
      return sendJson(res, 200, { users: listAdminsSafe() });
    }

    const userStatusMatch = pathname.match(/^\/api\/admin\/users\/([a-zA-Z0-9_-]+)\/status$/);
    if (req.method === 'PATCH' && userStatusMatch) {
      const actor = requireRole(req, res, [ROLES.SUPER_ADMIN]);
      if (!actor) return;
      const targetId = userStatusMatch[1];
      const body = await readJsonBody(req);
      if (targetId === actor.id && body.active === false) {
        return sendJson(res, 400, { error: 'You cannot deactivate your own active account.' });
      }
      const updated = setAdminActive(targetId, Boolean(body.active));
      return sendJson(res, 200, { user: updated });
    }

    // -------------------- Public Read-Only Videos --------------------
    if (req.method === 'GET' && pathname === '/api/videos') {
      const section = parsedUrl.searchParams.get('section');
      const all = sortVideos(readVideos());
      const videos = section ? all.filter((v) => v.section === section) : all;
      return sendJson(res, 200, { videos });
    }

    // -------------------- Protected Videos CRUD (super_admin & editor) --------------------
    if (req.method === 'POST' && pathname === '/api/videos') {
      const user = requireRole(req, res, [ROLES.SUPER_ADMIN, ROLES.EDITOR]);
      if (!user) return;
      const body = await readJsonBody(req);
      const video = sanitizeVideoPayload(body);
      const videos = readVideos();
      videos.push(video);
      writeVideos(videos);
      return sendJson(res, 201, { video });
    }

    const videoIdMatch = pathname.match(/^\/api\/videos\/([a-zA-Z0-9_-]+)$/);
    if (videoIdMatch) {
      const id = videoIdMatch[1];

      if (req.method === 'PUT') {
        const user = requireRole(req, res, [ROLES.SUPER_ADMIN, ROLES.EDITOR]);
        if (!user) return;
        const body = await readJsonBody(req);
        const videos = readVideos();
        const idx = videos.findIndex((v) => v.id === id);
        if (idx === -1) {
          return sendJson(res, 404, { error: 'Video not found.' });
        }
        const updated = sanitizeVideoPayload(body, videos[idx]);
        if (videos[idx].videoUrl !== updated.videoUrl) {
          deleteUploadedFileIfOwned(videos[idx].videoUrl);
        }
        if (videos[idx].thumbnailUrl !== updated.thumbnailUrl) {
          deleteUploadedFileIfOwned(videos[idx].thumbnailUrl);
        }
        videos[idx] = updated;
        writeVideos(videos);
        return sendJson(res, 200, { video: updated });
      }

      if (req.method === 'DELETE') {
        const user = requireRole(req, res, [ROLES.SUPER_ADMIN, ROLES.EDITOR]);
        if (!user) return;
        const videos = readVideos();
        const target = videos.find((v) => v.id === id);
        if (!target) {
          return sendJson(res, 404, { error: 'Video not found.' });
        }
        const remaining = videos.filter((v) => v.id !== id);
        writeVideos(remaining);
        deleteUploadedFileIfOwned(target.videoUrl);
        deleteUploadedFileIfOwned(target.thumbnailUrl);
        return sendJson(res, 200, { deleted: true, id });
      }
    }

    // -------------------- Protected Media Uploads (super_admin & editor) --------------------
    if (req.method === 'POST' && pathname === '/api/videos/upload') {
      const user = requireRole(req, res, [ROLES.SUPER_ADMIN, ROLES.EDITOR]);
      if (!user) return;
      const contentType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      const uploaded = await saveRawUpload(req, contentType, ALLOWED_VIDEO_TYPES, MAX_UPLOAD_BYTES);
      return sendJson(res, 201, uploaded);
    }

    if (req.method === 'POST' && pathname === '/api/videos/upload-thumbnail') {
      const user = requireRole(req, res, [ROLES.SUPER_ADMIN, ROLES.EDITOR]);
      if (!user) return;
      const contentType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      const uploaded = await saveRawUpload(req, contentType, ALLOWED_IMAGE_TYPES, 5 * 1024 * 1024);
      return sendJson(res, 201, uploaded);
    }

    // -------------------- M-Pesa Daraja Endpoints --------------------
    if (req.method === 'GET' && pathname === '/api/mpesa/config') {
      return sendJson(res, 200, getPublicMpesaStatus());
    }

    if (req.method === 'POST' && pathname === '/api/mpesa/stkpush') {
      if (isRateLimited(`stk:${ip}`, 8, 60 * 1000)) {
        return sendJson(res, 429, { error: 'Too many payment requests. Please wait a minute and try again.' });
      }
      const body = await readJsonBody(req);
      const result = await initiateStkPush({
        phone: body.phone,
        amount: body.amount,
        supporterName: body.supporterName,
        note: body.note,
      });
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && pathname === '/api/mpesa/callback') {
      const providedToken = parsedUrl.searchParams.get('token') || '';
      const body = await readJsonBody(req);
      const outcome = processDarajaCallback(body, providedToken);
      if (!outcome.accepted) {
        console.warn('[M-Pesa callback rejected]', outcome.reason);
      }
      return sendJson(res, 200, { ResultCode: 0, ResultDesc: 'Accepted' });
    }

    const statusMatch = pathname.match(/^\/api\/mpesa\/status\/([a-zA-Z0-9._-]+)$/);
    if (req.method === 'GET' && statusMatch) {
      const tx = getPublicTransactionStatus(statusMatch[1]);
      if (!tx) {
        return sendJson(res, 404, { error: 'Transaction not found.' });
      }
      return sendJson(res, 200, tx);
    }

    // Contributions ledger restricted strictly to super_admin
    if (req.method === 'GET' && pathname === '/api/admin/contributions') {
      const user = requireRole(req, res, [ROLES.SUPER_ADMIN]);
      if (!user) return;
      return sendJson(res, 200, {
        mpesa: getPublicMpesaStatus(),
        transactions: listAdminTransactions(),
      });
    }

    // Reject unknown /api routes cleanly
    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'API endpoint not found.' });
    }

    // -------------------- Uploaded Media (Public Read-Only) --------------------
    if (pathname.startsWith('/uploads/')) {
      const rel = pathname.slice('/uploads/'.length);
      if (serveStaticFile(req, res, UPLOADS_DIR, rel)) return;
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    // -------------------- Production SPA Static Files --------------------
    if (fs.existsSync(DIST_DIR)) {
      const cleanPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      if (serveStaticFile(req, res, DIST_DIR, cleanPath)) return;
      // SPA fallback so /admin and /admin/login work on direct browser refresh
      if (serveStaticFile(req, res, DIST_DIR, 'index.html')) return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('API server is running. Start Vite dev server with `npm run dev` or build first with `npm run build`.');
  } catch (err) {
    const status = Number(err.statusCode) || 500;
    const payload = {
      error: status < 500 ? err.message : 'An internal server error occurred.',
    };
    if (err.missingKeys) payload.missingKeys = err.missingKeys;
    if (status >= 500) {
      console.error('[Server error]', err.message);
    }
    sendJson(res, status, payload);
  }
});

const HOST = '0.0.0.0';

server.listen(PORT, HOST, () => {
  const mpesa = getPublicMpesaStatus();
  console.log(`Senatorial Campaign API Server listening on http://${HOST}:${PORT}`);
  console.log(
    `  - Admin accounts configured: ${
      hasAnyAdmin() ? 'YES' : 'NO (run `npm run create-admin` to create one manually)'
    }`
  );
  console.log(
    `  - M-Pesa Daraja (${mpesa.environment}): ${
      mpesa.configured ? 'CONFIGURED' : `NOT CONFIGURED (missing: ${mpesa.missingKeys.join(', ')})`
    }`
  );
});
