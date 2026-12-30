import { internalMutation, internalQuery, query } from './_generated/server';
import { v } from 'convex/values';
import { requireRole, ROLES } from './authHelpers';

/**
 * Public transaction status lookup — returns ONLY non-sensitive fields.
 */
export const getPublicStatus = query({
  args: {
    checkoutRequestId: v.string(),
  },
  handler: async (ctx, { checkoutRequestId }) => {
    const tx = await ctx.db
      .query('mpesaTransactions')
      .withIndex('by_checkoutRequestId', (q) => q.eq('checkoutRequestId', checkoutRequestId))
      .first();
    if (!tx) return null;

    return {
      checkoutRequestId: tx.checkoutRequestId,
      status: tx.status,
      amount: tx.amount,
      maskedPhone: tx.maskedPhone,
      mpesaReceiptNumber: tx.status === 'COMPLETED' ? (tx.mpesaReceiptNumber ?? null) : null,
      resultDesc: tx.resultDesc,
      verifiedByCallback: tx.verifiedByCallback,
      environment: tx.environment,
      createdAt: tx.createdAt,
      updatedAt: tx.updatedAt,
    };
  },
});

/**
 * Full contributions ledger — strictly restricted to super_admin.
 */
export const listTransactions = query({
  args: {
    sessionToken: v.optional(v.string()),
  },
  handler: async (ctx, { sessionToken }) => {
    await requireRole(ctx, sessionToken, [ROLES.SUPER_ADMIN]);
    const rows = await ctx.db.query('mpesaTransactions').order('desc').take(500);
    return {
      transactions: rows.map((tx) => ({
        id: tx._id,
        checkoutRequestId: tx.checkoutRequestId,
        amount: tx.amount,
        maskedPhone: tx.maskedPhone,
        supporterName: tx.supporterName,
        status: tx.status,
        mpesaReceiptNumber: tx.mpesaReceiptNumber ?? null,
        verifiedByCallback: tx.verifiedByCallback,
        environment: tx.environment,
        resultDesc: tx.resultDesc,
        createdAt: tx.createdAt,
        updatedAt: tx.updatedAt,
      })),
    };
  },
});

// -------------------- Internal Helpers --------------------

export const getCachedToken = internalQuery({
  args: { env: v.string() },
  handler: async (ctx, { env }) => {
    const row = await ctx.db
      .query('mpesaTokenCache')
      .withIndex('by_env', (q) => q.eq('env', env))
      .first();
    if (!row || row.expiresAt <= Date.now() + 30_000) return null;
    return row.accessToken;
  },
});

export const saveCachedToken = internalMutation({
  args: {
    env: v.string(),
    accessToken: v.string(),
    expiresAt: v.number(),
  },
  handler: async (ctx, { env, accessToken, expiresAt }) => {
    const existing = await ctx.db
      .query('mpesaTokenCache')
      .withIndex('by_env', (q) => q.eq('env', env))
      .first();
    if (existing) {
      await ctx.db.patch(existing._id, { accessToken, expiresAt });
    } else {
      await ctx.db.insert('mpesaTokenCache', { env, accessToken, expiresAt });
    }
  },
});

export const recordInitiatedTx = internalMutation({
  args: {
    checkoutRequestId: v.string(),
    merchantRequestId: v.string(),
    amount: v.number(),
    maskedPhone: v.string(),
    supporterName: v.string(),
    note: v.string(),
    environment: v.union(v.literal('sandbox'), v.literal('production')),
  },
  handler: async (ctx, args) => {
    const now = new Date().toISOString();
    await ctx.db.insert('mpesaTransactions', {
      ...args,
      status: 'PENDING',
      resultDesc: 'STK Push prompt sent to phone. Awaiting Safaricom confirmation.',
      verifiedByCallback: false,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const applyCallbackResult = internalMutation({
  args: {
    checkoutRequestId: v.string(),
    merchantRequestId: v.optional(v.string()),
    resultCode: v.number(),
    resultDesc: v.string(),
    paidAmount: v.optional(v.number()),
    receipt: v.optional(v.string()),
    txDate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const tx = await ctx.db
      .query('mpesaTransactions')
      .withIndex('by_checkoutRequestId', (q) =>
        q.eq('checkoutRequestId', args.checkoutRequestId)
      )
      .first();

    if (!tx) {
      return { accepted: false, reason: 'UNKNOWN_TRANSACTION' };
    }

    if (tx.merchantRequestId && args.merchantRequestId && tx.merchantRequestId !== args.merchantRequestId) {
      return { accepted: false, reason: 'MERCHANT_REQUEST_MISMATCH' };
    }

    // Idempotency: never overwrite an already verified COMPLETED payment
    if (tx.status === 'COMPLETED' && tx.verifiedByCallback) {
      return { accepted: true, duplicate: true };
    }

    const now = new Date().toISOString();
    let status: 'COMPLETED' | 'CANCELLED' | 'FAILED';
    let resultDesc = args.resultDesc;
    let mpesaReceiptNumber: string | undefined;
    let transactionDate: string | undefined;

    if (args.resultCode === 0) {
      if (
        !args.receipt ||
        typeof args.paidAmount !== 'number' ||
        !Number.isFinite(args.paidAmount) ||
        Math.round(args.paidAmount) !== tx.amount
      ) {
        status = 'FAILED';
        resultDesc = 'Payment verification failed: confirmed amount or receipt mismatch.';
      } else {
        status = 'COMPLETED';
        mpesaReceiptNumber = args.receipt;
        transactionDate = args.txDate;
        resultDesc = 'Contribution confirmed by Safaricom M-Pesa.';
      }
    } else if (args.resultCode === 1032) {
      status = 'CANCELLED';
      resultDesc = args.resultDesc || 'Transaction cancelled by user.';
    } else {
      status = 'FAILED';
      resultDesc = args.resultDesc || 'Payment was not completed.';
    }

    await ctx.db.patch(tx._id, {
      status,
      resultCode: args.resultCode,
      resultDesc,
      mpesaReceiptNumber,
      transactionDate,
      verifiedByCallback: true,
      updatedAt: now,
    });

    return { accepted: true, status };
  },
});
