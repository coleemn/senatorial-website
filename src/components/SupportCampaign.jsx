import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  Users,
  XCircle,
} from 'lucide-react';
import Reveal from './Reveal';
import {
  convexApi,
  getConvexClient,
  isConvexConfigured,
} from '../lib/convexClient';

const PRESET_AMOUNTS = [100, 500, 1000, 2500, 5000];
const MAX_POLL_ATTEMPTS = 30;
const POLL_INTERVAL_MS = 3000;

function normalizePhoneForDisplay(raw) {
  const digits = String(raw || '').replace(/[\s\-()]/g, '').replace(/^\+/, '');
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^[17]\d{8}$/.test(digits)) return `254${digits}`;
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  return null;
}

export default function SupportCampaign({ onOpenVolunteer }) {
  const [config, setConfig] = useState({
    loading: true,
    serverAvailable: false,
    configured: false,
    environment: 'sandbox',
    missingKeys: [],
  });

  const [selectedPreset, setSelectedPreset] = useState(1000);
  const [amount, setAmount] = useState('1000');
  const [phone, setPhone] = useState('');
  const [supporterName, setSupporterName] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

  // Transaction state: idle | initiating | pending | completed | failed | cancelled | timeout
  const [txState, setTxState] = useState('idle');
  const [txDetails, setTxDetails] = useState(null);
  const pollTimerRef = useRef(null);
  const pollAttemptsRef = useRef(0);

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      const client = getConvexClient();
      if (!client || !isConvexConfigured) {
        if (active) {
          setConfig({
            loading: false,
            serverAvailable: false,
            configured: false,
            environment: 'sandbox',
            missingKeys: [],
          });
        }
        return;
      }
      try {
        const data = await client.action(convexApi.mpesaActions.getConfig, {});
        if (active) {
          setConfig({
            loading: false,
            serverAvailable: Boolean(data?.serverAvailable),
            configured: Boolean(data?.configured),
            environment: data?.environment || 'sandbox',
            missingKeys: Array.isArray(data?.missingKeys) ? data.missingKeys : [],
          });
        }
      } catch {
        if (active) {
          setConfig({
            loading: false,
            serverAvailable: false,
            configured: false,
            environment: 'sandbox',
            missingKeys: [],
          });
        }
      }
    })();

    return () => {
      active = false;
      stopPolling();
    };
  }, []);

  const pollStatus = async (checkoutRequestId) => {
    pollAttemptsRef.current += 1;
    try {
      const client = getConvexClient();
      if (!client) throw new Error('Convex unavailable');
      const data = await client.query(convexApi.mpesa.getPublicStatus, {
        checkoutRequestId,
      });
      if (!data) {
        throw new Error('Unable to verify status');
      }

      if (data.status === 'COMPLETED' && data.verifiedByCallback) {
        setTxState('completed');
        setTxDetails(data);
        stopPolling();
        return;
      }

      if (data.status === 'CANCELLED') {
        setTxState('cancelled');
        setTxDetails(data);
        stopPolling();
        return;
      }

      if (data.status === 'FAILED') {
        setTxState('failed');
        setTxDetails(data);
        stopPolling();
        return;
      }
    } catch {
      // Keep polling until max attempts in case of brief network hiccup
    }

    if (pollAttemptsRef.current >= MAX_POLL_ATTEMPTS) {
      setTxState('timeout');
      stopPolling();
      return;
    }

    pollTimerRef.current = setTimeout(() => pollStatus(checkoutRequestId), POLL_INTERVAL_MS);
  };

  const handlePresetClick = (value) => {
    setSelectedPreset(value);
    setAmount(String(value));
    setFormError('');
  };

  const handleAmountChange = (e) => {
    const val = e.target.value.replace(/[^\d]/g, '');
    setAmount(val);
    setSelectedPreset(PRESET_AMOUNTS.includes(Number(val)) ? Number(val) : null);
    setFormError('');
  };

  const resetTransaction = () => {
    stopPolling();
    pollAttemptsRef.current = 0;
    setTxState('idle');
    setTxDetails(null);
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const normalizedPhone = normalizePhoneForDisplay(phone);
    if (!normalizedPhone) {
      setFormError('Please enter a valid Kenyan M-Pesa number (e.g., 0712345678 or 254712345678).');
      return;
    }

    const parsedAmount = Number(amount);
    if (!Number.isInteger(parsedAmount) || parsedAmount < 1 || parsedAmount > 150000) {
      setFormError('Contribution amount must be a whole number between KES 1 and KES 150,000.');
      return;
    }

    if (!config.serverAvailable || !config.configured) {
      setFormError(
        'M-Pesa STK Push is not yet active because the payment server or Safaricom Daraja credentials are not configured.'
      );
      return;
    }

    stopPolling();
    pollAttemptsRef.current = 0;
    setTxState('initiating');
    setTxDetails(null);

    try {
      const client = getConvexClient();
      if (!client) throw new Error('Convex backend is not configured.');
      const data = await client.action(convexApi.mpesaActions.initiateStkPush, {
        phone: normalizedPhone,
        amount: parsedAmount,
        supporterName: supporterName.trim(),
        note: note.trim(),
      });
      if (!data?.checkoutRequestId) {
        setTxState('failed');
        setTxDetails({
          resultDesc: 'Could not send M-Pesa prompt. Please try again.',
          amount: parsedAmount,
        });
        return;
      }

      // Only transition to PENDING upon STK initiation — NEVER mark completed here!
      setTxState('pending');
      setTxDetails({
        checkoutRequestId: data.checkoutRequestId,
        amount: data.amount || parsedAmount,
        maskedPhone: data.maskedPhone,
        resultDesc:
          data.message ||
          'Check your phone and enter your M-Pesa PIN to complete your contribution.',
      });

      pollTimerRef.current = setTimeout(
        () => pollStatus(data.checkoutRequestId),
        POLL_INTERVAL_MS
      );
    } catch (err) {
      setTxState('failed');
      setTxDetails({
        resultDesc:
          err?.message ||
          'Could not reach the payment server. Please check your connection and try again.',
        amount: parsedAmount,
      });
    }
  };

  const isBusy = txState === 'initiating' || txState === 'pending';

  return (
    <section
      id="support"
      className="section section--navy support-section"
      aria-labelledby="support-heading"
    >
      <div className="container">
        <div className="support-grid">
          <Reveal>
            <div className="support-copy">
              <span className="eyebrow eyebrow--light">Make a Contribution</span>
              <h2 id="support-heading" className="section-title section-title--light">
                Support the Campaign
              </h2>
              <div className="gold-rule" aria-hidden="true" />
              <p className="support-copy__lead">
                Grassroots engagement, Skiza Wakenya listening clinics, and ward-level outreach
                across all 35 wards of Murang&apos;a County are powered by supporters who believe in
                evidence-based leadership.
              </p>

              <ul className="support-trust-list">
                <li>
                  <ShieldCheck size={20} aria-hidden="true" />
                  <div>
                    <strong>Verified Safaricom Daraja Processing</strong>
                    <span>
                      All M-Pesa STK Push requests are handled strictly on a secure server. API
                      credentials are never exposed in the browser.
                    </span>
                  </div>
                </li>
                <li>
                  <Lock size={20} aria-hidden="true" />
                  <div>
                    <strong>Confirmed Callback Verification</strong>
                    <span>
                      A contribution is marked complete only after Safaricom sends a verified
                      payment confirmation callback matching the exact amount.
                    </span>
                  </div>
                </li>
                <li>
                  <Smartphone size={20} aria-hidden="true" />
                  <div>
                    <strong>Simple M-Pesa Prompt</strong>
                    <span>
                      Enter your phone number and preferred amount in KES to receive a direct
                      prompt on your handset.
                    </span>
                  </div>
                </li>
              </ul>

              <div className="support-volunteer-cta">
                <p>Prefer to give your time and skills to the grassroots team?</p>
                <a
                  href="/volunteer"
                  className="btn btn--gold"
                  onClick={(e) => {
                    if (onOpenVolunteer) {
                      e.preventDefault();
                      onOpenVolunteer();
                    }
                  }}
                >
                  <Users size={17} aria-hidden="true" />
                  <span>Volunteer With Us</span>
                </a>
              </div>
            </div>
          </Reveal>

          <Reveal delay={90}>
            <div className="support-card">
              <div className="support-card__header">
                <div className="mpesa-badge" aria-label="M-Pesa">
                  <Smartphone size={16} aria-hidden="true" />
                  <span>Lipa Na M-Pesa</span>
                </div>
                {config.configured && (
                  <span className="support-env-pill">
                    {config.environment === 'production' ? 'Live' : 'Sandbox'}
                  </span>
                )}
              </div>

              {!config.loading && (!config.serverAvailable || !config.configured) && (
                <div className="support-config-notice" role="status">
                  <Info size={18} aria-hidden="true" />
                  <div>
                    <strong>
                      {!config.serverAvailable
                        ? 'Payment server offline'
                        : 'M-Pesa Daraja credentials required'}
                    </strong>
                    <p>
                      {!config.serverAvailable
                        ? 'Online STK Push contributions require the backend API server (`npm run server`) with Safaricom Daraja credentials configured. No payments are simulated.'
                        : `Configure the following server environment variables in .env to enable live STK Push: ${config.missingKeys.join(', ')}.`}
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="support-form" noValidate>
                <div className="form-group">
                  <label className="form-label">Select Amount (KES)</label>
                  <div className="amount-presets" role="group" aria-label="Preset contribution amounts">
                    {PRESET_AMOUNTS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className={`amount-preset-btn ${
                          selectedPreset === preset ? 'amount-preset-btn--active' : ''
                        }`}
                        onClick={() => handlePresetClick(preset)}
                        disabled={isBusy}
                      >
                        KES {preset.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-row-two">
                  <div className="form-group">
                    <label htmlFor="mpesa-amount" className="form-label">
                      Amount (KES) <span className="req">*</span>
                    </label>
                    <input
                      id="mpesa-amount"
                      name="amount"
                      type="text"
                      inputMode="numeric"
                      className="form-input"
                      placeholder="e.g. 500"
                      value={amount}
                      onChange={handleAmountChange}
                      disabled={isBusy}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="mpesa-phone" className="form-label">
                      M-Pesa Phone Number <span className="req">*</span>
                    </label>
                    <input
                      id="mpesa-phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      className="form-input"
                      placeholder="0712 345 678"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        setFormError('');
                      }}
                      disabled={isBusy}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="supporter-name" className="form-label">
                    Your Name <span className="optional">(optional)</span>
                  </label>
                  <input
                    id="supporter-name"
                    name="supporterName"
                    type="text"
                    maxLength={80}
                    className="form-input"
                    placeholder="Supporter name"
                    value={supporterName}
                    onChange={(e) => setSupporterName(e.target.value)}
                    disabled={isBusy}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="supporter-note" className="form-label">
                    Message / Ward <span className="optional">(optional)</span>
                  </label>
                  <input
                    id="supporter-note"
                    name="note"
                    type="text"
                    maxLength={200}
                    className="form-input"
                    placeholder="e.g. Kangema Ward — Keep up the great work"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    disabled={isBusy}
                  />
                </div>

                {formError && (
                  <div className="tx-banner tx-banner--error" role="alert">
                    <AlertCircle size={18} aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                )}

                {txState === 'initiating' && (
                  <div className="tx-banner tx-banner--pending" role="status" aria-live="polite">
                    <Loader2 size={18} className="spin" aria-hidden="true" />
                    <span>Sending M-Pesa STK Push prompt securely…</span>
                  </div>
                )}

                {txState === 'pending' && (
                  <div className="tx-banner tx-banner--pending" role="status" aria-live="polite">
                    <Clock size={18} aria-hidden="true" />
                    <div>
                      <strong>Awaiting M-Pesa PIN confirmation</strong>
                      <p>
                        {txDetails?.resultDesc}
                        {txDetails?.maskedPhone ? ` (${txDetails.maskedPhone})` : ''}
                      </p>
                    </div>
                  </div>
                )}

                {txState === 'completed' && (
                  <div className="tx-banner tx-banner--success" role="status" aria-live="polite">
                    <CheckCircle2 size={18} aria-hidden="true" />
                    <div>
                      <strong>Contribution Confirmed!</strong>
                      <p>
                        KES {Number(txDetails?.amount || 0).toLocaleString()} received via M-Pesa.
                        Receipt: <code>{txDetails?.mpesaReceiptNumber}</code>.
                      </p>
                    </div>
                  </div>
                )}

                {txState === 'cancelled' && (
                  <div className="tx-banner tx-banner--warning" role="status" aria-live="polite">
                    <XCircle size={18} aria-hidden="true" />
                    <div>
                      <strong>Transaction Cancelled</strong>
                      <p>{txDetails?.resultDesc || 'You cancelled the M-Pesa prompt on your phone.'}</p>
                    </div>
                  </div>
                )}

                {txState === 'failed' && (
                  <div className="tx-banner tx-banner--error" role="alert">
                    <XCircle size={18} aria-hidden="true" />
                    <div>
                      <strong>Transaction Not Completed</strong>
                      <p>{txDetails?.resultDesc || 'The payment failed or could not be verified.'}</p>
                    </div>
                  </div>
                )}

                {txState === 'timeout' && (
                  <div className="tx-banner tx-banner--warning" role="status" aria-live="polite">
                    <Clock size={18} aria-hidden="true" />
                    <div>
                      <strong>Confirmation Still Pending</strong>
                      <p>
                        We have not yet received a confirmed callback from Safaricom for checkout ID{' '}
                        <code>{txDetails?.checkoutRequestId}</code>. Do not pay twice if you already
                        received an M-Pesa SMS confirmation.
                      </p>
                    </div>
                  </div>
                )}

                <div className="support-form__actions">
                  <button
                    type="submit"
                    className="btn btn--mpesa support-submit-btn"
                    disabled={isBusy || config.loading || !config.serverAvailable || !config.configured}
                  >
                    {txState === 'initiating' ? (
                      <>
                        <Loader2 size={18} className="spin" aria-hidden="true" />
                        <span>Connecting to M-Pesa…</span>
                      </>
                    ) : txState === 'pending' ? (
                      <>
                        <Clock size={18} aria-hidden="true" />
                        <span>Waiting for Phone Confirmation…</span>
                      </>
                    ) : (
                      <>
                        <Smartphone size={18} aria-hidden="true" />
                        <span>
                          Contribute KES{' '}
                          {Number(amount || 0) > 0 ? Number(amount).toLocaleString() : '—'} via M-Pesa
                        </span>
                      </>
                    )}
                  </button>

                  {txState !== 'idle' && txState !== 'initiating' && (
                    <button
                      type="button"
                      className="btn btn--outline-dark"
                      onClick={resetTransaction}
                    >
                      Make Another Contribution
                    </button>
                  )}
                </div>
              </form>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
