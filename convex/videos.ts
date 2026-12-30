import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import { requireRole, ROLES } from './authHelpers';

const VALID_SECTIONS = new Set([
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

function extractYouTubeId(input: string): string | null {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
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

function isValidHttpUrl(url: string): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function toClientVideo(doc: Doc<'videos'>, videoUrl: string, thumbnailUrl: string) {
  return {
    id: doc._id,
    title: doc.title,
    description: doc.description,
    section: doc.section,
    sourceType: doc.sourceType,
    youtubeId: doc.youtubeId ?? null,
    videoUrl,
    thumbnailUrl,
    videoStorageId: doc.videoStorageId ?? null,
    thumbnailStorageId: doc.thumbnailStorageId ?? null,
    featured: doc.featured,
    sortOrder: doc.sortOrder,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/**
 * Public read-only video list (resolves Convex Storage URLs fresh).
 */
export const list = query({
  args: {
    section: v.optional(v.string()),
  },
  handler: async (ctx, { section }) => {
    const rows = section
      ? await ctx.db
          .query('videos')
          .withIndex('by_section', (q) => q.eq('section', section))
          .collect()
      : await ctx.db.query('videos').collect();

    const sorted = [...rows].sort((a, b) => {
      if (Boolean(b.featured) !== Boolean(a.featured)) {
        return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
      }
      if ((a.sortOrder || 0) !== (b.sortOrder || 0)) {
        return (a.sortOrder || 0) - (b.sortOrder || 0);
      }
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

    const videos = await Promise.all(
      sorted.map(async (doc) => {
        const resolvedVideoUrl = doc.videoStorageId
          ? (await ctx.storage.getUrl(doc.videoStorageId)) || doc.videoUrl
          : doc.videoUrl;
        const resolvedThumbUrl = doc.thumbnailStorageId
          ? (await ctx.storage.getUrl(doc.thumbnailStorageId)) || doc.thumbnailUrl
          : doc.thumbnailUrl;
        return toClientVideo(doc, resolvedVideoUrl, resolvedThumbUrl);
      })
    );

    return { videos };
  },
});

/**
 * Generate a short-lived Convex File Storage upload URL (super_admin & editor).
 */
export const generateUploadUrl = mutation({
  args: {
    sessionToken: v.optional(v.string()),
  },
  handler: async (ctx, { sessionToken }) => {
    await requireRole(ctx, sessionToken, [ROLES.SUPER_ADMIN, ROLES.EDITOR]);
    return { uploadUrl: await ctx.storage.generateUploadUrl() };
  },
});

const videoFields = {
  title: v.string(),
  description: v.optional(v.string()),
  section: v.string(),
  sourceType: v.union(v.literal('youtube'), v.literal('upload')),
  youtubeId: v.optional(v.string()),
  videoUrl: v.optional(v.string()),
  thumbnailUrl: v.optional(v.string()),
  videoStorageId: v.optional(v.id('_storage')),
  thumbnailStorageId: v.optional(v.id('_storage')),
  featured: v.optional(v.boolean()),
  sortOrder: v.optional(v.number()),
};

async function validateVideoInput(
  ctx: { storage: { getUrl: (id: Id<'_storage'>) => Promise<string | null> } },
  input: {
    title: string;
    description?: string;
    section: string;
    sourceType: 'youtube' | 'upload';
    youtubeId?: string;
    videoUrl?: string;
    thumbnailUrl?: string;
    videoStorageId?: Id<'_storage'>;
    thumbnailStorageId?: Id<'_storage'>;
    featured?: boolean;
    sortOrder?: number;
  }
) {
  const title = input.title.trim();
  if (!title || title.length > 160) {
    throw new Error('Video title is required (max 160 characters).');
  }

  const description = String(input.description || '').trim();
  if (description.length > 1000) {
    throw new Error('Description must be 1,000 characters or fewer.');
  }

  const section = input.section.trim();
  if (!VALID_SECTIONS.has(section)) {
    throw new Error('Invalid target website section.');
  }

  const featured = Boolean(input.featured);
  const sortOrder = Number.isFinite(Number(input.sortOrder))
    ? Math.max(0, Math.min(9999, Math.floor(Number(input.sortOrder))))
    : 0;

  let youtubeId: string | undefined;
  let videoUrl = '';
  let videoStorageId: Id<'_storage'> | undefined;
  let thumbnailStorageId = input.thumbnailStorageId;
  let thumbnailUrl = String(input.thumbnailUrl || '').trim();

  if (thumbnailStorageId) {
    const resolved = await ctx.storage.getUrl(thumbnailStorageId);
    if (!resolved) throw new Error('Uploaded thumbnail file could not be found.');
    thumbnailUrl = resolved;
  } else if (thumbnailUrl && !isValidHttpUrl(thumbnailUrl)) {
    throw new Error('Thumbnail URL must be a valid http(s) URL.');
  }

  if (input.sourceType === 'youtube') {
    const rawYoutube = String(input.videoUrl || input.youtubeId || '').trim();
    const extracted = extractYouTubeId(rawYoutube);
    if (!extracted) {
      throw new Error('Please provide a valid YouTube video URL or 11-character video ID.');
    }
    youtubeId = extracted;
    videoUrl = `https://www.youtube.com/watch?v=${extracted}`;
    if (!thumbnailUrl && !thumbnailStorageId) {
      thumbnailUrl = `https://i.ytimg.com/vi/${extracted}/hqdefault.jpg`;
    }
  } else if (input.videoStorageId) {
    const resolved = await ctx.storage.getUrl(input.videoStorageId);
    if (!resolved) throw new Error('Uploaded video file could not be found.');
    videoStorageId = input.videoStorageId;
    videoUrl = resolved;
  } else {
    const rawUrl = String(input.videoUrl || '').trim();
    if (!rawUrl || !isValidHttpUrl(rawUrl)) {
      throw new Error('Uploaded video file is required.');
    }
    videoUrl = rawUrl;
  }

  return {
    title,
    description,
    section,
    sourceType: input.sourceType,
    youtubeId,
    videoUrl,
    thumbnailUrl,
    videoStorageId,
    thumbnailStorageId,
    featured,
    sortOrder,
  };
}

export const create = mutation({
  args: {
    sessionToken: v.optional(v.string()),
    ...videoFields,
  },
  handler: async (ctx, { sessionToken, ...rest }) => {
    await requireRole(ctx, sessionToken, [ROLES.SUPER_ADMIN, ROLES.EDITOR]);
    const clean = await validateVideoInput(ctx, rest);
    const now = new Date().toISOString();
    const id = await ctx.db.insert('videos', {
      ...clean,
      createdAt: now,
      updatedAt: now,
    });
    const doc = await ctx.db.get(id);
    if (!doc) throw new Error('Failed to create video.');
    return { video: toClientVideo(doc, doc.videoUrl, doc.thumbnailUrl) };
  },
});

export const update = mutation({
  args: {
    sessionToken: v.optional(v.string()),
    id: v.id('videos'),
    ...videoFields,
  },
  handler: async (ctx, { sessionToken, id, ...rest }) => {
    await requireRole(ctx, sessionToken, [ROLES.SUPER_ADMIN, ROLES.EDITOR]);
    const existing = await ctx.db.get(id);
    if (!existing) {
      throw new Error('Video not found.');
    }

    const clean = await validateVideoInput(ctx, rest);

    // Clean up replaced storage files
    if (existing.videoStorageId && existing.videoStorageId !== clean.videoStorageId) {
      await ctx.storage.delete(existing.videoStorageId).catch(() => {});
    }
    if (
      existing.thumbnailStorageId &&
      existing.thumbnailStorageId !== clean.thumbnailStorageId
    ) {
      await ctx.storage.delete(existing.thumbnailStorageId).catch(() => {});
    }

    await ctx.db.patch(id, {
      ...clean,
      updatedAt: new Date().toISOString(),
    });
    const updated = await ctx.db.get(id);
    if (!updated) throw new Error('Failed to update video.');
    return { video: toClientVideo(updated, updated.videoUrl, updated.thumbnailUrl) };
  },
});

export const remove = mutation({
  args: {
    sessionToken: v.optional(v.string()),
    id: v.id('videos'),
  },
  handler: async (ctx, { sessionToken, id }) => {
    await requireRole(ctx, sessionToken, [ROLES.SUPER_ADMIN, ROLES.EDITOR]);
    const existing = await ctx.db.get(id);
    if (!existing) {
      throw new Error('Video not found.');
    }

    await ctx.db.delete(id);

    if (existing.videoStorageId) {
      await ctx.storage.delete(existing.videoStorageId).catch(() => {});
    }
    if (existing.thumbnailStorageId) {
      await ctx.storage.delete(existing.thumbnailStorageId).catch(() => {});
    }

    return { deleted: true, id };
  },
});
