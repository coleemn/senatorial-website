import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from './videoStore.js';
import { safeEqual } from './auth.js';

const TX_FILE = path.join(DATA_DIR, 'mpesa-transactions.json');

// Cached Daraja OAuth token in memory
let cachedToken = {
  value: null,
  expiresAt: 0,
};

function ensureTxStore() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(TX_FILE)) {
    fs.writeFileSync(TX_FILE, JSON.stringify([], null, 2), 'utf8');
  }
}

function readTransactions() {
  ensureTxStore();
  try {
    const raw = fs.readFileSync(TX_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeTransactions(transactions) {
  ensureTxStore();
  const tmpFile = `${TX_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(transactions, null, 2), 'utf8');
  fs.renameSync(tmpFile, TX_FILE);
}

export function getMpesaEnvConfig() {
  const env = (process.env.MPESA_ENV || 'sandbox').trim().toLowerCase() === 'production'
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
  const accountReference = (process.env.MPESA_ACCOUNT_REFERENCE || 'MURANGA2027')
    .trim()
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 12) || 'MURANGA2027';

  const missingKeys = [];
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
      env === 'production'
        ? 'https://api.safaricom.co.ke'
        : 'https://sandbox.safaricom.co.ke',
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

/**
 * Public-safe config status (NEVER exposes keys, secrets, passkeys, or callback tokens).
 */
export function getPublicMpesaStatus() {
  const cfg = getMpesaEnvConfig();
  return {
    serverAvailable: true,
    configured: cfg.configured,
    environment: cfg.env,
    transactionType: cfg.transactionType,
    missingKeys: cfg.missingKeys,
  };
}

export function normalizeKenyanPhone(raw) {
  const digits = String(raw || '').replace(/[\s\-()]/g, '');
  let normalized = digits.replace(/^\+/, '');

  if (/^0[17]\d{8}$/.test(normalized)) {
    normalized = `254${normalized.slice(1)}`;
  } else if (/^[17]\d{8}$/.test(normalized)) {
    normalized = `254${normalized}`;
  }

  if (!/^254[17]\d{8}$/.test(normalized)) {
    return null;
  }
  return normalized;
}

export function maskPhone(phone) {
  if (!phone || phone.length < 9) return '****';
  return `${phone.slice(0, 6)}***${phone.slice(-3)}`;
}

function getNairobiTimestamp() {
  // Africa/Nairobi is UTC+3 (no DST)
  const now = new Date(Date.now() + 3 * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return [
    now.getUTCFullYear(),
    pad(now.getUTCMonth() + 1),
    pad(now.getUTCDate()),
    pad(now.getUTCHours()),
    pad(now.getUTCMinutes()),
    pad(now.getUTCSeconds()),
  ].join('');
}

async function getAccessToken(cfg) {
  if (cachedToken.value && Date.now() < cachedToken.expiresAt - 30_000) {
    return cachedToken.value;
  }

  const credentials = Buffer.from(`${cfg.consumerKey}:${cfg.consumerSecret}`).toString('base64');
  const response = await fetch(
    `${cfg.baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
    {
      method: 'GET',
      headers: { Authorization: `Basic ${credentials}` },
    }
  );

  if (!response.ok) {
    throw new Error('Failed to authenticate with Safaricom Daraja API.');
  }

  const data = await response.json();
  if (!data?.access_token) {
    throw new Error('Safaricom Daraja API did not return an access token.');
  }

  const expiresInSec = Number(data.expires_in) || 3599;
  cachedToken = {
    value: data.access_token,
    expiresAt: Date.now() + expiresInSec * 1000,
  };

  return cachedToken.value;
}

function buildCallbackUrlWithToken(cfg) {
  if (!cfg.callbackToken) return cfg.callbackUrl;
  const sep = cfg.callbackUrl.includes('?') ? '&' : '?';
  return `${cfg.callbackUrl}${sep}token=${encodeURIComponent(cfg.callbackToken)}`;
}

export async function initiateStkPush({ phone, amount, supporterName = '', note = '' }) {
  const cfg = getMpesaEnvConfig();
  if (!cfg.configured) {
    const err = new Error(
      'Safaricom Daraja API credentials are not yet configured on the server.'
    );
    err.statusCode = 503;
    err.missingKeys = cfg.missingKeys;
    throw err;
  }

  const normalizedPhone = normalizeKenyanPhone(phone);
  if (!normalizedPhone) {
    const err = new Error(
      'Enter a valid Kenyan M-Pesa phone number (e.g., 0712345678 or 254712345678).'
    );
    err.statusCode = 400;
    throw err;
  }

  const parsedAmount = Number(amount);
  if (!Number.isInteger(parsedAmount) || parsedAmount < 1 || parsedAmount > 150000) {
    const err = new Error('Contribution amount must be a whole number between KES 1 and KES 150,000.');
    err.statusCode = 400;
    throw err;
  }

  const token = await getAccessToken(cfg);
  const timestamp = getNairobiTimestamp();
  const password = Buffer.from(`${cfg.shortcode}${cfg.passkey}${timestamp}`).toString('base64');

  const body = {
    BusinessShortCode: cfg.shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: cfg.transactionType,
    Amount: parsedAmount,
    PartyA: normalizedPhone,
    PartyB: cfg.partyB,
    PhoneNumber: normalizedPhone,
    CallBackURL: buildCallbackUrlWithToken(cfg),
    AccountReference: cfg.accountReference,
    TransactionDesc: 'Campaign Contribution',
  };

  const response = await fetch(`${cfg.baseUrl}/mpesa/stkpush/v1/processrequest`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data?.ResponseCode !== '0' || !data?.CheckoutRequestID) {
    const err = new Error(
      data?.errorMessage ||
        data?.ResponseDescription ||
        'Safaricom could not initiate the M-Pesa prompt. Please try again.'
    );
    err.statusCode = 502;
    throw err;
  }

  const now = new Date().toISOString();
  const record = {
    id: `tx_${crypto.randomBytes(6).toString('hex')}`,
    checkoutRequestId: data.CheckoutRequestID,
    merchantRequestId: data.MerchantRequestID || '',
    amount: parsedAmount,
    maskedPhone: maskPhone(normalizedPhone),
    supporterName: String(supporterName || '').trim().slice(0, 80),
    note: String(note || '').trim().slice(0, 200),
    environment: cfg.env,
    status: 'PENDING',
    resultCode: null,
    resultDesc: 'STK Push prompt sent to phone. Awaiting Safaricom confirmation.',
    mpesaReceiptNumber: null,
    transactionDate: null,
    verifiedByCallback: false,
    createdAt: now,
    updatedAt: now,
  };

  const transactions = readTransactions();
  transactions.unshift(record);
  writeTransactions(transactions.slice(0, 500));

  return {
    checkoutRequestId: record.checkoutRequestId,
    status: record.status,
    message: data.CustomerMessage || 'Check your phone and enter your M-Pesa PIN to complete your contribution.',
    maskedPhone: record.maskedPhone,
    amount: record.amount,
  };
}

export function processDarajaCallback(rawBody, providedToken = '') {
  const cfg = getMpesaEnvConfig();

  // Optional shared callback secret verification (defense-in-depth)
  if (cfg.callbackToken) {
    if (!safeEqual(String(providedToken || ''), cfg.callbackToken)) {
      const err = new Error('Invalid callback verification token.');
      err.statusCode = 403;
      throw err;
    }
  }

  const stkCallback = rawBody?.Body?.stkCallback;
  if (!stkCallback || !stkCallback.CheckoutRequestID) {
    const err = new Error('Malformed Daraja callback payload.');
    err.statusCode = 400;
    throw err;
  }

  const transactions = readTransactions();
  const idx = transactions.findIndex(
    (tx) => tx.checkoutRequestId === stkCallback.CheckoutRequestID
  );

  // Reject unsolicited callbacks that do not match an initiated transaction
  if (idx === -1) {
    return { accepted: false, reason: 'UNKNOWN_TRANSACTION' };
  }

  const tx = transactions[idx];

  // Verify MerchantRequestID matches when present
  if (
    tx.merchantRequestId &&
    stkCallback.MerchantRequestID &&
    tx.merchantRequestId !== stkCallback.MerchantRequestID
  ) {
    return { accepted: false, reason: 'MERCHANT_REQUEST_MISMATCH' };
  }

  // Idempotency: never overwrite an already verified COMPLETED payment
  if (tx.status === 'COMPLETED' && tx.verifiedByCallback) {
    return { accepted: true, duplicate: true };
  }

  const resultCode = Number(stkCallback.ResultCode);
  const resultDesc = String(stkCallback.ResultDesc || '');
  const now = new Date().toISOString();

  tx.resultCode = Number.isFinite(resultCode) ? resultCode : null;
  tx.resultDesc = resultDesc;
  tx.updatedAt = now;
  tx.verifiedByCallback = true;

  if (resultCode === 0) {
    const items = Array.isArray(stkCallback.CallbackMetadata?.Item)
      ? stkCallback.CallbackMetadata.Item
      : [];
    const getItem = (name) => items.find((item) => item.Name === name)?.Value;

    const paidAmount = Number(getItem('Amount'));
    const receipt = getItem('MpesaReceiptNumber') ? String(getItem('MpesaReceiptNumber')) : null;
    const txDate = getItem('TransactionDate') ? String(getItem('TransactionDate')) : null;

    // Verify paid amount matches requested amount and receipt exists
    if (!receipt || !Number.isFinite(paidAmount) || Math.round(paidAmount) !== tx.amount) {
      tx.status = 'FAILED';
      tx.resultDesc = 'Payment verification failed: confirmed amount or receipt mismatch.';
    } else {
      tx.status = 'COMPLETED';
      tx.mpesaReceiptNumber = receipt;
      tx.transactionDate = txDate;
      tx.resultDesc = 'Contribution confirmed by Safaricom M-Pesa.';
    }
  } else if (resultCode === 1032) {
    tx.status = 'CANCELLED';
    tx.resultDesc = resultDesc || 'Transaction cancelled by user.';
  } else {
    tx.status = 'FAILED';
    tx.resultDesc = resultDesc || 'Payment was not completed.';
  }

  transactions[idx] = tx;
  writeTransactions(transactions);

  return { accepted: true, status: tx.status };
}

export function getPublicTransactionStatus(checkoutRequestId) {
  const transactions = readTransactions();
  const tx = transactions.find((item) => item.checkoutRequestId === checkoutRequestId);
  if (!tx) return null;

  return {
    checkoutRequestId: tx.checkoutRequestId,
    status: tx.status,
    amount: tx.amount,
    maskedPhone: tx.maskedPhone,
    mpesaReceiptNumber: tx.status === 'COMPLETED' ? tx.mpesaReceiptNumber : null,
    resultDesc: tx.resultDesc,
    verifiedByCallback: tx.verifiedByCallback,
    environment: tx.environment,
    createdAt: tx.createdAt,
    updatedAt: tx.updatedAt,
  };
}

export function listAdminTransactions() {
  return readTransactions().map((tx) => ({
    id: tx.id,
    checkoutRequestId: tx.checkoutRequestId,
    amount: tx.amount,
    maskedPhone: tx.maskedPhone,
    supporterName: tx.supporterName,
    status: tx.status,
    mpesaReceiptNumber: tx.mpesaReceiptNumber,
    verifiedByCallback: tx.verifiedByCallback,
    environment: tx.environment,
    resultDesc: tx.resultDesc,
    createdAt: tx.createdAt,
    updatedAt: tx.updatedAt,
  }));
}
