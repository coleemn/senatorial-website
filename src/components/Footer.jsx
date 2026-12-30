import React from 'react';
import { ArrowUp, Mail, Settings } from 'lucide-react';
import DcpLogo from './DcpLogo';
import SocialIcon from './SocialIcon';
import { candidate, contactInfo, navigationLinks } from '../data/campaignData';

export default function Footer({ onOpenAdmin, onOpenVolunteer }) {
  const year = new Date().getFullYear();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="personal-brand personal-brand--footer">
              <span className="personal-brand__monogram" aria-hidden="true">
                <img
                  src={candidate.iconPath}
                  alt=""
                  width={42}
                  height={42}
                  loading="lazy"
                  decoding="async"
                  className="personal-brand__avatar"
                />
              </span>
              <span className="personal-brand__text">
                <span className="personal-brand__name">{candidate.fullName}</span>
                <span className="personal-brand__role">{candidate.role}</span>
              </span>
            </div>
            <p>
              Official personal profile and campaign portal for{' '}
              <strong>{candidate.fullName}</strong>, {candidate.role}.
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
                <a
                  href="/volunteer"
                  onClick={(e) => {
                    if (onOpenVolunteer) {
                      e.preventDefault();
                      onOpenVolunteer();
                    }
                  }}
                >
                  Volunteer With Us
                </a>
              </li>
              <li>
                <a href="#download-manifesto">Manifesto PDF</a>
              </li>
              <li>
                <a href="#faq">FAQ</a>
              </li>
              <li>
                <a href="#updates">Updates</a>
              </li>
            </ul>
          </div>

          <div className="footer-affiliation-col">
            <h2 className="footer-heading" style={{ fontFamily: 'var(--font-sans)' }}>
              Political Affiliation
            </h2>
            <DcpLogo variant="dark" compact />
            <div className="footer-actions-stack">
              <button type="button" className="footer-top-btn" onClick={scrollToTop}>
                <ArrowUp size={16} aria-hidden="true" />
                <span>Back to top</span>
              </button>
              {onOpenAdmin && (
                <button
                  type="button"
                  className="footer-admin-link"
                  onClick={onOpenAdmin}
                >
                  <Settings size={14} aria-hidden="true" />
                  <span>Admin Login</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            &copy; {year} {candidate.fullName}. All rights reserved.
          </span>
          <span>{candidate.closingMotto}</span>
        </div>
      </div>
    </footer>
  );
}
