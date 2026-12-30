'use node';

import crypto from 'node:crypto';
import { action, internalAction } from './_generated/server';
import { internal } from './_generated/api';
import { v } from 'convex/values';

function safeEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function getMpesaEnvConfig() {
  const env: 'sandbox' | 'production' =
    (process.env.MPESA_ENV || 'sandbox').trim().toLowerCase() === 'production'
      ? 'production'
      : 'sandbox';
  const consumerKey = (process.env.MPESA_CONSUMER_KEY || '').trim();
  const consumerSecret = (process.env.MPESA_CONSUMER_SECRET || '').trim();
  const shortcode = (process.env.MPESA_SHORTCODE || '').trim();
  const passkey = (process.env.MPESA_PASSKEY || '').trim();
  const callbackUrl = (process.env.MPESA_CALLBACK_URL || '').trim();
  const callbackToken = (process.env.MPESA_CALLBACK_TOKEN || '').trim();
  const transactionType =
    (process.env.MPESA_TRANSACTION_TYPE || '').trim() === 'CustomerBuyGoodsOnline'
      ? 'CustomerBuyGoodsOnline'
      : 'CustomerPayBillOnline';
  const partyB = (process.env.MPESA_PARTY_B || '').trim() || shortcode;
  const accountReference =
    (process.env.MPESA_ACCOUNT_REFERENCE || 'MURANGA2027')
      .trim()
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 12) || 'MURANGA2027';

  const missingKeys: string[] = [];
  if (!consumerKey) missingKeys.push('MPESA_CONSUMER_KEY');
  if (!consumerSecret) missingKeys.push('MPESA_CONSUMER_SECRET');
  if (!shortcode) missingKeys.push('MPESA_SHORTCODE');
  if (!passkey) missingKeys.push('MPESA_PASSKEY');
  if (!callbackUrl || !callbackUrl.startsWith('https://')) {
    missingKeys.push('MPESA_CALLBACK_URL (must be HTTPS)');
  }

  return {
    env,
    baseUrl:
      env === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke',
    consumerKey,
    consumerSecret,
    shortcode,
    passkey,
    callbackUrl,
    callbackToken,
    transactionType,
    partyB,
    accountReference,
    configured: missingKeys.length === 0,
    missingKeys,
  };
}

function normalizeKenyanPhone(raw: string): string | null {
  const digits = String(raw || '').replace(/[\s\-()]/g, '');
  let normalized = digits.replace(/^\+/, '');
  if (/^0[17]\d{8}$/.test(normalized)) {
    normalized = `254${normalized.slice(1)}`;
  } else if (/^[17]\d{8}$/.test(normalized)) {
    normalized = `254${normalized}`;
  }
  return /^254[17]\d{8}$/.test(normalized) ? normalized : null;
}

function maskPhone(phone: string): string {
  if (!phone || phone.length < 9) return '****';
  return `${phone.slice(0, 6)}***${phone.slice(-3)}`;
}

function getNairobiTimestamp(): string {
  const now = new Date(Date.now() + 3 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return [
    now.getUTCFullYear(),
    pad(now.getUTCMonth() + 1),
    pad(now.getUTCDate()),
    pad(now.getUTCHours()),
    pad(now.getUTCMinutes()),
    pad(now.getUTCSeconds()),
  ].join('');
}

function buildCallbackUrlWithToken(callbackUrl: string, callbackToken: string): string {
  if (!callbackToken) return callbackUrl;
  const sep = callbackUrl.includes('?') ? '&' : '?';
  return `${callbackUrl}${sep}token=${encodeURIComponent(callbackToken)}`;
}

/**
 * Public-safe configuration status (NEVER exposes keys, secrets, passkeys, or tokens).
 */
export const getConfig = action({
  args: {},
  handler: async () => {
    const cfg = getMpesaEnvConfig();
    return {
      serverAvailable: true,
      configured: cfg.configured,
      environment: cfg.env,
      transactionType: cfg.transactionType,
      missingKeys: cfg.missingKeys,
    };
  },
});

export const initiateStkPush = action({
  args: {
    phone: v.string(),
    amount: v.number(),
    supporterName: v.optional(v.string()),
    note: v.optional(v.string()),
  },
  handler: async (ctx, { phone, amount, supporterName = '', note = '' }) => {
    const cfg = getMpesaEnvConfig();
    if (!cfg.configured) {
      throw new Error('Safaricom Daraja API credentials are not yet configured on Convex.');
    }

    const normalizedPhone = normalizeKenyanPhone(phone);
    if (!normalizedPhone) {
      throw new Error(
        'Enter a valid Kenyan M-Pesa phone number (e.g., 0712345678 or 254712345678).'
      );
    }

    const limitCheck = await ctx.runMutation(internal.rateLimit.checkRateLimit, {
      key: `stk:${normalizedPhone}`,
      limit: 5,
      windowMs: 60 * 1000,
    });
    const globalCheck = await ctx.runMutation(internal.rateLimit.checkRateLimit, {
      key: 'stk:global',
      limit: 25,
      windowMs: 60 * 1000,
    });
    if (!limitCheck.allowed || !globalCheck.allowed) {
      throw new Error('Too many payment requests. Please wait a minute and try again.');
    }

    const parsedAmount = Number(amount);
    if (!Number.isInteger(parsedAmount) || parsedAmount < 1 || parsedAmount > 150000) {
      throw new Error(
        'Contribution amount must be a whole number between KES 1 and KES 150,000.'
      );
    }

    let token = await ctx.runQuery(internal.mpesa.getCachedToken, { env: cfg.env });
    if (!token) {
      const credentials = Buffer.from(`${cfg.consumerKey}:${cfg.consumerSecret}`).toString(
        'base64'
      );
      const tokenRes = await fetch(
        `${cfg.baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
        {
          method: 'GET',
          headers: { Authorization: `Basic ${credentials}` },
        }
      );
      if (!tokenRes.ok) {
        throw new Error('Failed to authenticate with Safaricom Daraja API.');
      }
      const tokenData = (await tokenRes.json()) as {
        access_token?: string;
        expires_in?: number | string;
      };
      if (!tokenData?.access_token) {
        throw new Error('Safaricom Daraja API did not return an access token.');
      }
      token = tokenData.access_token;
      const expiresInSec = Number(tokenData.expires_in) || 3599;
      await ctx.runMutation(internal.mpesa.saveCachedToken, {
        env: cfg.env,
        accessToken: token,
        expiresAt: Date.now() + expiresInSec * 1000,
      });
    }

    const timestamp = getNairobiTimestamp();
    const password = Buffer.from(`${cfg.shortcode}${cfg.passkey}${timestamp}`).toString('base64');

    const stkBody = {
      BusinessShortCode: cfg.shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: cfg.transactionType,
      Amount: parsedAmount,
      PartyA: normalizedPhone,
      PartyB: cfg.partyB,
      PhoneNumber: normalizedPhone,
      CallBackURL: buildCallbackUrlWithToken(cfg.callbackUrl, cfg.callbackToken),
      AccountReference: cfg.accountReference,
      TransactionDesc: 'Campaign Contribution',
    };

    const stkRes = await fetch(`${cfg.baseUrl}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(stkBody),
    });

    const data = (await stkRes.json().catch(() => ({}))) as {
      ResponseCode?: string;
      CheckoutRequestID?: string;
      MerchantRequestID?: string;
      CustomerMessage?: string;
      errorMessage?: string;
      ResponseDescription?: string;
    };

    if (!stkRes.ok || data?.ResponseCode !== '0' || !data?.CheckoutRequestID) {
      throw new Error(
        data?.errorMessage ||
          data?.ResponseDescription ||
          'Safaricom could not initiate the M-Pesa prompt. Please try again.'
      );
    }

    const maskedPhone = maskPhone(normalizedPhone);
    await ctx.runMutation(internal.mpesa.recordInitiatedTx, {
      checkoutRequestId: data.CheckoutRequestID,
      merchantRequestId: data.MerchantRequestID || '',
      amount: parsedAmount,
      maskedPhone,
      supporterName: String(supporterName || '').trim().slice(0, 80),
      note: String(note || '').trim().slice(0, 200),
      environment: cfg.env,
    });

    return {
      checkoutRequestId: data.CheckoutRequestID,
      status: 'PENDING',
      message:
        data.CustomerMessage ||
        'Check your phone and enter your M-Pesa PIN to complete your contribution.',
      maskedPhone,
      amount: parsedAmount,
    };
  },
});

export const processCallback = internalAction({
  args: {
    rawJson: v.string(),
    providedToken: v.string(),
  },
  handler: async (
    ctx,
    { rawJson, providedToken }
  ): Promise<{
    accepted: boolean;
    reason?: string;
    status?: string;
    duplicate?: boolean;
  }> => {
    const cfg = getMpesaEnvConfig();

    if (cfg.callbackToken && !safeEqual(providedToken || '', cfg.callbackToken)) {
      return { accepted: false, reason: 'INVALID_CALLBACK_TOKEN' };
    }

    let parsed: any;
    try {
      parsed = JSON.parse(rawJson || '{}');
    } catch {
      return { accepted: false, reason: 'INVALID_JSON' };
    }

    const stkCallback = parsed?.Body?.stkCallback;
    if (!stkCallback || !stkCallback.CheckoutRequestID) {
      return { accepted: false, reason: 'MALFORMED_CALLBACK' };
    }

    const resultCode = Number(stkCallback.ResultCode);
    const resultDesc = String(stkCallback.ResultDesc || '');
    const items = Array.isArray(stkCallback.CallbackMetadata?.Item)
      ? stkCallback.CallbackMetadata.Item
      : [];
    const getItem = (name: string) =>
      items.find((item: { Name?: string; Value?: unknown }) => item.Name === name)?.Value;

    const rawAmount = getItem('Amount');
    const paidAmount =
      rawAmount !== undefined && rawAmount !== null ? Number(rawAmount) : undefined;
    const receipt = getItem('MpesaReceiptNumber')
      ? String(getItem('MpesaReceiptNumber'))
      : undefined;
    const txDate = getItem('TransactionDate') ? String(getItem('TransactionDate')) : undefined;

    return ctx.runMutation(internal.mpesa.applyCallbackResult, {
      checkoutRequestId: String(stkCallback.CheckoutRequestID),
      merchantRequestId: stkCallback.MerchantRequestID
        ? String(stkCallback.MerchantRequestID)
        : undefined,
      resultCode: Number.isFinite(resultCode) ? resultCode : -1,
      resultDesc,
      paidAmount: typeof paidAmount === 'number' && Number.isFinite(paidAmount) ? paidAmount : undefined,
      receipt,
      txDate,
    });
  },
});
