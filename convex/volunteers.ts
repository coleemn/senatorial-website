import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { isValidEmail, requireRole, ROLES } from './authHelpers';
import { applyRateLimit } from './rateLimit';

export const ALLOWED_COUNTIES = new Set([
  'Baringo',
  'Bomet',
  'Bungoma',
  'Busia',
  'Elgeyo-Marakwet',
  'Embu',
  'Garissa',
  'Homa Bay',
  'Isiolo',
  'Kajiado',
  'Kakamega',
  'Kericho',
  'Kiambu',
  'Kilifi',
  'Kirinyaga',
  'Kisii',
  'Kisumu',
  'Kitui',
  'Kwale',
  'Laikipia',
  'Lamu',
  'Machakos',
  'Makueni',
  'Mandera',
  'Marsabit',
  'Meru',
  'Migori',
  'Mombasa',
  "Murang'a",
  'Nairobi',
  'Nakuru',
  'Nandi',
  'Narok',
  'Nyamira',
  'Nyandarua',
  'Nyeri',
  'Samburu',
  'Siaya',
  'Taita-Taveta',
  'Tana River',
  'Tharaka-Nithi',
  'Trans Nzoia',
  'Turkana',
  'Uasin Gishu',
  'Vihiga',
  'Wajir',
  'West Pokot',
]);

export const ALLOWED_INTERESTS = new Set([
  'Community Outreach',
  'Event Organisation',
  'Digital Marketing and Social Media',
  'Community Mobilisation',
  'Campaign Coordination',
  'Administrative Support',
  'Other',
]);

export const ALLOWED_AVAILABILITY = new Set(['Weekdays', 'Weekends', 'Flexible']);

const MAX_LENGTHS = {
  fullName: 120,
  whatsappNumber: 32,
  email: 160,
  county: 80,
  constituency: 100,
  subCounty: 100,
  ward: 100,
  interestItem: 80,
  otherInterest: 240,
  availabilityItem: 40,
  skills: 1500,
  comments: 1500,
};

export const VOLUNTEER_STATUS = v.union(
  v.literal('new'),
  v.literal('contacted'),
  v.literal('approved'),
  v.literal('declined')
);

/**
 * Normalize Kenyan WhatsApp numbers to E.164 format (+2547XXXXXXXX or +2541XXXXXXXX).
 */
export function normalizeKenyanWhatsApp(raw: string): string | null {
  const cleaned = String(raw || '').replace(/[\s\-()]/g, '');
  let digits = cleaned.replace(/^\+/, '');

  if (/^0[17]\d{8}$/.test(digits)) {
    digits = `254${digits.slice(1)}`;
  } else if (/^[17]\d{8}$/.test(digits)) {
    digits = `254${digits}`;
  }

  if (!/^254[17]\d{8}$/.test(digits)) {
    return null;
  }
  return `+${digits}`;
}

function validateTextField(value: unknown, maxLen: number, label: string): string {
  const trimmed = String(value ?? '').trim();
  if (trimmed.length > maxLen) {
    throw new Error(`${label} must be ${maxLen} characters or fewer.`);
  }
  return trimmed;
}

function validateAllowedList(
  rawItems: string[],
  allowlist: Set<string>,
  maxItemLen: number,
  fieldLabel: string
): string[] {
  if (rawItems.length === 0) {
    throw new Error(`Please select at least one ${fieldLabel.toLowerCase()}.`);
  }
  if (rawItems.length > allowlist.size) {
    throw new Error(`Too many ${fieldLabel.toLowerCase()} selections submitted.`);
  }

  const seen = new Set<string>();
  const validated: string[] = [];

  for (const raw of rawItems) {
    const item = validateTextField(raw, maxItemLen, fieldLabel);
    if (!item) {
      throw new Error(`Invalid empty value in ${fieldLabel.toLowerCase()}.`);
    }
    if (!allowlist.has(item)) {
      throw new Error(`Invalid ${fieldLabel.toLowerCase()} selected: ${item}.`);
    }
    if (seen.has(item)) {
      throw new Error(`Duplicate ${fieldLabel.toLowerCase()} selected: ${item}.`);
    }
    seen.add(item);
    validated.push(item);
  }

  return validated;
}

/**
 * Public volunteer application submission.
 * - Enforces all validation server-side.
 * - Always assigns status = "new" and server-generated timestamps.
 * - Applies atomic rate limiting and duplicate-window protection.
 * - Never returns other applicants' data.
 */
export const submit = mutation({
  args: {
    fullName: v.string(),
    whatsappNumber: v.string(),
    email: v.optional(v.string()),
    county: v.string(),
    constituency: v.string(),
    subCounty: v.string(),
    ward: v.string(),
    areasOfInterest: v.array(v.string()),
    otherInterest: v.optional(v.string()),
    availability: v.array(v.string()),
    skills: v.optional(v.string()),
    comments: v.optional(v.string()),
    consent: v.boolean(),
  },
  handler: async (ctx, args) => {
    const fullName = validateTextField(args.fullName, MAX_LENGTHS.fullName, 'Full name');
    if (fullName.length < 2) {
      throw new Error('Please enter your full name.');
    }

    const rawWhatsApp = validateTextField(
      args.whatsappNumber,
      MAX_LENGTHS.whatsappNumber,
      'WhatsApp number'
    );
    const whatsappNumber = normalizeKenyanWhatsApp(rawWhatsApp);
    if (!whatsappNumber) {
      throw new Error(
        'Please enter a valid Kenyan WhatsApp number (e.g., 0712345678, 712345678, or +254712345678).'
      );
    }

    const emailRaw = validateTextField(args.email, MAX_LENGTHS.email, 'Email address').toLowerCase();
    if (emailRaw && !isValidEmail(emailRaw)) {
      throw new Error('Please enter a valid email address or leave it blank.');
    }

    const county = validateTextField(args.county, MAX_LENGTHS.county, 'County');
    const constituency = validateTextField(
      args.constituency,
      MAX_LENGTHS.constituency,
      'Constituency'
    );
    const subCounty = validateTextField(args.subCounty, MAX_LENGTHS.subCounty, 'Sub-county');
    const ward = validateTextField(args.ward, MAX_LENGTHS.ward, 'Ward');

    if (!county) throw new Error('Please select your county.');
    if (!ALLOWED_COUNTIES.has(county)) {
      throw new Error(`Invalid county selected: ${county}.`);
    }
    if (!constituency) throw new Error('Please enter your constituency.');
    if (!subCounty) throw new Error('Please enter your sub-county.');
    if (!ward) throw new Error('Please enter your ward.');

    const areasOfInterest = validateAllowedList(
      args.areasOfInterest,
      ALLOWED_INTERESTS,
      MAX_LENGTHS.interestItem,
      'Area of interest'
    );

    const rawOtherInterest = validateTextField(
      args.otherInterest,
      MAX_LENGTHS.otherInterest,
      'Other area of interest'
    );
    const otherInterest = areasOfInterest.includes('Other') ? rawOtherInterest : '';

    const availability = validateAllowedList(
      args.availability,
      ALLOWED_AVAILABILITY,
      MAX_LENGTHS.availabilityItem,
      'Availability option'
    );

    const skills = validateTextField(
      args.skills,
      MAX_LENGTHS.skills,
      'Skills or previous volunteering experience'
    );
    const comments = validateTextField(args.comments, MAX_LENGTHS.comments, 'Additional comments');

    if (args.consent !== true) {
      throw new Error('You must agree to be contacted regarding your volunteer application.');
    }

    // Persistent rate limiting (per WhatsApp number + global window)
    const perNumberLimit = await applyRateLimit(ctx, {
      key: `volunteer:wa:${whatsappNumber}`,
      limit: 3,
      windowMs: 60 * 60 * 1000, // max 3 submissions/hour per number
    });
    const globalLimit = await applyRateLimit(ctx, {
      key: 'volunteer:global',
      limit: 60,
      windowMs: 60 * 1000, // max 60 submissions/minute globally
    });
    if (!perNumberLimit.allowed || !globalLimit.allowed) {
      throw new Error('Too many submissions received. Please try again later.');
    }

    // Prevent accidental rapid duplicate submissions (5-minute window per WhatsApp number)
    const recent = await ctx.db
      .query('volunteers')
      .withIndex('by_whatsappNumber', (q) => q.eq('whatsappNumber', whatsappNumber))
      .order('desc')
      .first();
    if (recent) {
      const elapsedMs = Date.now() - new Date(recent.submittedAt).getTime();
      if (Number.isFinite(elapsedMs) && elapsedMs < 5 * 60 * 1000) {
        throw new Error(
          'A volunteer application with this WhatsApp number was already received moments ago. Our team will contact you soon.'
        );
      }
    }

    const now = new Date().toISOString();
    const id = await ctx.db.insert('volunteers', {
      fullName,
      whatsappNumber,
      email: emailRaw || undefined,
      county,
      constituency,
      subCounty,
      ward,
      areasOfInterest,
      otherInterest: otherInterest || undefined,
      availability,
      skills: skills || undefined,
      comments: comments || undefined,
      consent: true,
      status: 'new',
      submittedAt: now,
      updatedAt: now,
    });

    return { ok: true, id };
  },
});

/**
 * List volunteer applications — strictly restricted to authorized super_admin users.
 * Public visitors and unauthenticated callers are always rejected server-side.
 */
export const list = query({
  args: {
    sessionToken: v.optional(v.string()),
    statusFilter: v.optional(VOLUNTEER_STATUS),
  },
  handler: async (ctx, { sessionToken, statusFilter }) => {
    await requireRole(ctx, sessionToken, [ROLES.SUPER_ADMIN]);

    const rows = statusFilter
      ? await ctx.db
          .query('volunteers')
          .withIndex('by_status', (q) => q.eq('status', statusFilter))
          .order('desc')
          .take(500)
      : await ctx.db.query('volunteers').order('desc').take(500);

    return {
      volunteers: rows.map((row) => ({
        id: row._id,
        fullName: row.fullName,
        whatsappNumber: row.whatsappNumber,
        email: row.email ?? '',
        county: row.county,
        constituency: row.constituency,
        subCounty: row.subCounty,
        ward: row.ward,
        areasOfInterest: row.areasOfInterest,
        otherInterest: row.otherInterest ?? '',
        availability: row.availability,
        skills: row.skills ?? '',
        comments: row.comments ?? '',
        consent: row.consent,
        status: row.status,
        submittedAt: row.submittedAt,
        updatedAt: row.updatedAt,
      })),
    };
  },
});

/**
 * Update volunteer application status — strictly restricted to authorized super_admin users.
 */
export const updateStatus = mutation({
  args: {
    sessionToken: v.optional(v.string()),
    id: v.id('volunteers'),
    status: VOLUNTEER_STATUS,
  },
  handler: async (ctx, { sessionToken, id, status }) => {
    await requireRole(ctx, sessionToken, [ROLES.SUPER_ADMIN]);
    const existing = await ctx.db.get(id);
    if (!existing) {
      throw new Error('Volunteer application not found.');
    }

    const updatedAt = new Date().toISOString();
    await ctx.db.patch(id, { status, updatedAt });
    return { ok: true, id, status, updatedAt };
  },
});
