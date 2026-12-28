import React from 'react';
import { ArrowUp, Mail } from 'lucide-react';
import DcpLogo from './DcpLogo';
import SocialIcon from './SocialIcon';
import { candidate, contactInfo, navigationLinks } from '../data/campaignData';

export default function Footer() {
  const year = new Date().getFullYear();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <DcpLogo variant="dark" />
            <p>
              Official campaign portal for <strong>{candidate.fullName}</strong>,{' '}
              {candidate.role}.
            </p>
            <p className="footer-slogan">&ldquo;{candidate.slogan}&rdquo;</p>
            <div className="footer-socials" aria-label="Official social media links">
              {contactInfo.socials.map((social) => (
                <a
                  key={social.id}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`footer-social-btn footer-social-btn--${social.id}`}
                  aria-label={`${social.label} (opens in a new tab)`}
                  title={social.label}
                >
                  <SocialIcon name={social.id} size={18} />
                </a>
              ))}
            </div>
            <a
              href={`mailto:${contactInfo.email}`}
              className="footer-email"
              aria-label={`Email ${candidate.fullName} at ${contactInfo.email}`}
            >
              <Mail size={16} aria-hidden="true" />
              <span>{contactInfo.email}</span>
            </a>
          </div>

          <div>
            <h2 className="footer-heading" style={{ fontFamily: 'var(--font-sans)' }}>
              Quick Links
            </h2>
            <ul className="footer-links">
              {navigationLinks.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
              <li>
                <a href="#download-manifesto">Manifesto PDF</a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer-heading" style={{ fontFamily: 'var(--font-sans)' }}>
              Navigation
            </h2>
            <button type="button" className="footer-top-btn" onClick={scrollToTop}>
              <ArrowUp size={16} aria-hidden="true" />
              <span>Back to top</span>
            </button>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            &copy; {year} {candidate.fullName} Campaign. All rights reserved.
          </span>
          <span>{candidate.closingMotto}</span>
        </div>
      </div>
    </footer>
  );
}
