import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { loadEnv } from './env.js';

loadEnv();

export const DATA_DIR = path.resolve(
  (process.env.DATA_DIR || '').trim() || path.join(process.cwd(), 'server', 'data')
);
export const UPLOADS_DIR = path.resolve(
  (process.env.UPLOADS_DIR || '').trim() || path.join(process.cwd(), 'server', 'uploads')
);
const VIDEOS_FILE = path.join(DATA_DIR, 'videos.json');

export const VALID_SECTIONS = new Set([
  'hero',
  'about',
  'videos',
  'pillar:agriculture',
  'pillar:fiscal-transparency',
  'pillar:healthcare',
  'pillar:roads',
  'pillar:youth',
  'pillar:security',
  'priorities',
  'updates',
]);

function ensureDirectories() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  if (!fs.existsSync(VIDEOS_FILE)) {
    fs.writeFileSync(VIDEOS_FILE, JSON.stringify([], null, 2), 'utf8');
  }
}

export function extractYouTubeId(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();

  // Direct 11-char ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;

      const match = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([a-zA-Z0-9_-]{11})/);
      if (match) return match[1];
    }
  } catch {
    return null;
  }

  return null;
}

export function isValidHttpOrRelativeUrl(url) {
  if (!url) return true;
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/uploads/') && !trimmed.includes('..')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function readVideos() {
  ensureDirectories();
  try {
    const raw = fs.readFileSync(VIDEOS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeVideos(videos) {
  ensureDirectories();
  const tmpFile = `${VIDEOS_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(videos, null, 2), 'utf8');
  fs.renameSync(tmpFile, VIDEOS_FILE);
}

export function sanitizeVideoPayload(payload, existing = null) {
  const title = String(payload.title || '').trim();
  if (!title || title.length > 160) {
    throw new Error('Video title is required (max 160 characters).');
  }

  const description = String(payload.description || '').trim();
  if (description.length > 1000) {
    throw new Error('Description must be 1,000 characters or fewer.');
  }

  const section = String(payload.section || 'videos').trim();
  if (!VALID_SECTIONS.has(section)) {
    throw new Error('Invalid target website section.');
  }

  const sourceType = payload.sourceType === 'upload' ? 'upload' : 'youtube';
  const featured = Boolean(payload.featured);
  const sortOrder = Number.isFinite(Number(payload.sortOrder))
    ? Math.max(0, Math.min(9999, Math.floor(Number(payload.sortOrder))))
    : 0;

  let youtubeId = null;
  let videoUrl = '';
  let thumbnailUrl = String(payload.thumbnailUrl || '').trim();

  if (thumbnailUrl && !isValidHttpOrRelativeUrl(thumbnailUrl)) {
    throw new Error('Thumbnail URL must be a valid http(s) URL or uploaded image path.');
  }

  if (sourceType === 'youtube') {
    const rawYoutube = String(payload.videoUrl || payload.youtubeId || '').trim();
    youtubeId = extractYouTubeId(rawYoutube);
    if (!youtubeId) {
      throw new Error('Please provide a valid YouTube video URL or 11-character video ID.');
    }
    videoUrl = `https://www.youtube.com/watch?v=${youtubeId}`;
    if (!thumbnailUrl) {
      thumbnailUrl = `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
    }
  } else {
    videoUrl = String(payload.videoUrl || '').trim();
    if (!isValidHttpOrRelativeUrl(videoUrl) || !videoUrl) {
      throw new Error('Uploaded video file path is required.');
    }
  }

  const now = new Date().toISOString();

  return {
    id: existing?.id || `vid_${crypto.randomBytes(6).toString('hex')}`,
    title,
    description,
    section,
    sourceType,
    youtubeId,
    videoUrl,
    thumbnailUrl,
    featured,
    sortOrder,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
}

export function deleteUploadedFileIfOwned(urlPath) {
  if (typeof urlPath !== 'string' || !urlPath.startsWith('/uploads/')) return;
  const filename = path.basename(urlPath);
  if (!filename || filename.includes('..')) return;
  const target = path.join(UPLOADS_DIR, filename);
  if (fs.existsSync(target)) {
    try {
      fs.unlinkSync(target);
    } catch {
      // Ignore cleanup error
    }
  }
}

export function sortVideos(videos) {
  return [...videos].sort((a, b) => {
    if (Boolean(b.featured) !== Boolean(a.featured)) {
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    }
    if ((a.sortOrder || 0) !== (b.sortOrder || 0)) {
      return (a.sortOrder || 0) - (b.sortOrder || 0);
    }
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });
}
