import React from 'react';
import { ArrowUpRight, Hash } from 'lucide-react';
import Icon from './Icon';
import SocialIcon from './SocialIcon';
import Reveal from './Reveal';
import { candidate, contactInfo } from '../data/campaignData';

export default function Contact() {
  return (
    <section
      id="contact"
      className="section section--surface"
      aria-labelledby="contact-heading"
    >
      <div className="container">
        <Reveal>
          <div className="section-header">
            <span className="eyebrow">{contactInfo.eyebrow}</span>
            <h2 id="contact-heading" className="section-title">
              {contactInfo.heading}
            </h2>
            <p className="section-lead">{contactInfo.intro}</p>
            <div className="gold-rule" aria-hidden="true" />
          </div>
        </Reveal>

        <div className="contact-grid">
          <div className="contact-cards">
            {contactInfo.channels.map((channel, index) => (
              <Reveal key={channel.id} delay={index * 60}>
                <div className="contact-card">
                  <span className="contact-card__icon">
                    <Icon name={channel.icon} size={20} />
                  </span>
                  <div>
                    <div className="contact-card__label">{channel.label}</div>
                    {channel.href ? (
                      <a href={channel.href} className="contact-card__value">
                        {channel.value}
                      </a>
                    ) : (
                      <p
                        className={`contact-card__value ${
                          channel.isVerified ? '' : 'contact-card__value--pending'
                        }`}
                      >
                        {channel.value}
                      </p>
                    )}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={100}>
            <div className="socials-panel">
              <div>
                <h3 className="socials-panel__title">Connect &amp; Share on Social Media</h3>
                <p className="socials-panel__text">
                  Follow the official campaign channels below for updates, community forums, and
                  announcements across Murang&apos;a County.
                </p>
              </div>

              <div className="hashtags-list" aria-label="Official campaign hashtags">
                {candidate.hashtags.map((tag) => (
                  <span key={tag} className="hashtag-pill">
                    <Hash size={12} aria-hidden="true" />
                    <span>{tag.replace(/^#/, '')}</span>
                  </span>
                ))}
              </div>

              <div className="socials-list">
                {contactInfo.socials.map((social) => (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`social-slot social-slot--link social-slot--${social.id}`}
                    aria-label={`${social.label} (opens in a new tab)`}
                  >
                    <span className="social-slot__left">
                      <span className={`social-slot__icon social-slot__icon--${social.id}`}>
                        <SocialIcon name={social.id} size={18} />
                      </span>
                      <span className="social-slot__text">
                        <span className="social-slot__name">{social.label}</span>
                        <span className="social-slot__handle">{social.handle}</span>
                      </span>
                    </span>
                    <ArrowUpRight size={16} className="social-slot__arrow" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
