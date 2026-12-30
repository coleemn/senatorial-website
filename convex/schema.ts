import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  admins: defineTable({
    name: v.string(),
    email: v.string(),
    role: v.union(v.literal('super_admin'), v.literal('editor')),
    passwordHash: v.string(),
    active: v.boolean(),
    createdAt: v.string(),
    lastLoginAt: v.optional(v.string()),
  }).index('by_email', ['email']),

  sessions: defineTable({
    tokenHash: v.string(),
    userId: v.id('admins'),
    createdAt: v.number(),
    expiresAt: v.number(),
  })
    .index('by_tokenHash', ['tokenHash'])
    .index('by_userId', ['userId']),

  videos: defineTable({
    title: v.string(),
    description: v.string(),
    section: v.string(),
    sourceType: v.union(v.literal('youtube'), v.literal('upload')),
    youtubeId: v.optional(v.string()),
    videoUrl: v.string(),
    thumbnailUrl: v.string(),
    videoStorageId: v.optional(v.id('_storage')),
    thumbnailStorageId: v.optional(v.id('_storage')),
    featured: v.boolean(),
    sortOrder: v.number(),
    createdAt: v.string(),
    updatedAt: v.string(),
  }).index('by_section', ['section']),

  mpesaTransactions: defineTable({
    checkoutRequestId: v.string(),
    merchantRequestId: v.string(),
    amount: v.number(),
    maskedPhone: v.string(),
    supporterName: v.string(),
    note: v.string(),
    environment: v.union(v.literal('sandbox'), v.literal('production')),
    status: v.union(
      v.literal('PENDING'),
      v.literal('COMPLETED'),
      v.literal('CANCELLED'),
      v.literal('FAILED')
    ),
    resultCode: v.optional(v.number()),
    resultDesc: v.string(),
    mpesaReceiptNumber: v.optional(v.string()),
    transactionDate: v.optional(v.string()),
    verifiedByCallback: v.boolean(),
    createdAt: v.string(),
    updatedAt: v.string(),
  }).index('by_checkoutRequestId', ['checkoutRequestId']),

  rateLimits: defineTable({
    key: v.string(),
    count: v.number(),
    resetAt: v.number(),
  }).index('by_key', ['key']),

  mpesaTokenCache: defineTable({
    env: v.string(),
    accessToken: v.string(),
    expiresAt: v.number(),
  }).index('by_env', ['env']),

  volunteers: defineTable({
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
    status: v.union(
      v.literal('new'),
      v.literal('contacted'),
      v.literal('approved'),
      v.literal('declined')
    ),
    submittedAt: v.string(),
    updatedAt: v.string(),
  })
    .index('by_whatsappNumber', ['whatsappNumber'])
    .index('by_status', ['status'])
    .index('by_county', ['county']),
});
