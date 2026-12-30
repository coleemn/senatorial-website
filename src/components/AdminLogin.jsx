import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useVideos } from '../context/VideoContext';
import { candidate } from '../data/campaignData';

export default function AdminLogin({ onSuccess, onBackToSite }) {
  const {
    serverOnline,
    convexConfigured,
    authConfigured,
    authChecked,
    loginAdmin,
    refreshVideos,
  } = useVideos();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await loginAdmin(email.trim(), password);
      setPassword('');
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="container admin-topbar__inner">
          <div className="admin-topbar__brand">
            <span className="personal-brand__monogram" aria-hidden="true">
              <img
                src={candidate.iconPath}
                alt=""
                width={42}
                height={42}
                className="personal-brand__avatar"
              />
            </span>
            <div>
              <h1 className="admin-topbar__title">Private Admin Portal</h1>
              <p className="admin-topbar__sub">{candidate.fullName} &bull; Authorized Access Only</p>
            </div>
          </div>

          <div className="admin-topbar__actions">
            <button type="button" className="btn btn--outline-dark admin-back-btn" onClick={onBackToSite}>
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Return to Website</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container admin-main">
        {!authChecked ? (
          <div className="admin-auth-card">
            <Loader2 size={28} className="spin admin-auth-card__icon" aria-hidden="true" />
            <p>Checking authentication status…</p>
          </div>
        ) : !serverOnline ? (
          <div className="admin-auth-card">
            <ShieldAlert size={36} className="admin-auth-card__icon" aria-hidden="true" />
            <h2>Authentication Server Offline</h2>
            <p>
              {convexConfigured ? (
                <>
                  Could not connect to the Convex backend. Run <code>npx convex dev</code> locally
                  (or check your deployed Convex service) and try again.
                </>
              ) : (
                <>
                  The Convex backend URL (<code>VITE_CONVEX_URL</code>) is not configured yet. Run{' '}
                  <code>npx convex dev</code> and add <code>VITE_CONVEX_URL</code> to your
                  environment variables.
                </>
              )}
            </p>
            <button type="button" className="btn btn--forest" onClick={refreshVideos}>
              <RefreshCw size={16} aria-hidden="true" />
              <span>Retry Connection</span>
            </button>
          </div>
        ) : !authConfigured ? (
          <div className="admin-auth-card">
            <ShieldCheck size={36} className="admin-auth-card__icon" aria-hidden="true" />
            <h2>No Administrator Account Configured</h2>
            <p>
              Public registration is disabled. Create an authorized administrator account manually
              from your terminal using:
            </p>
            <code className="admin-cli-snippet">
              npx convex run authActions:createAdmin
            </code>
            <button type="button" className="btn btn--outline-dark" onClick={refreshVideos}>
              <RefreshCw size={16} aria-hidden="true" />
              <span>Check Again</span>
            </button>
          </div>
        ) : (
          <div className="admin-auth-card">
            <div className="admin-auth-badge">
              <Lock size={14} aria-hidden="true" />
              <span>Restricted Area</span>
            </div>
            <h2>Administrator Sign In</h2>
            <p>
              Sign in with your authorized email and password. There is no public sign-up or
              automatic account creation.
            </p>

            <form onSubmit={handleSubmit} className="admin-auth-form" autoComplete="on">
              <div className="form-group" style={{ textAlign: 'left' }}>
                <label htmlFor="admin-email" className="form-label">
                  Email Address
                </label>
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  className="form-input"
                  placeholder="admin@yourdomain.co.ke"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="form-group" style={{ textAlign: 'left' }}>
                <label htmlFor="admin-password" className="form-label">
                  Password
                </label>
                <input
                  id="admin-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  className="form-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              {error && (
                <div className="tx-banner tx-banner--error" role="alert" style={{ textAlign: 'left' }}>
                  <AlertCircle size={16} aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" className="btn btn--forest" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 size={16} className="spin" aria-hidden="true" />
                    <span>Verifying…</span>
                  </>
                ) : (
                  <span>Sign In to Dashboard</span>
                )}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
