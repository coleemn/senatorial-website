import React from 'react';
import { Award, Check } from 'lucide-react';
import DcpLogo from './DcpLogo';
import Icon from './Icon';
import Reveal from './Reveal';
import VideoPlayer from './VideoPlayer';
import { useVideos } from '../context/VideoContext';
import { aboutProfile, candidate } from '../data/campaignData';

export default function About() {
  const { getVideosBySection } = useVideos();
  const aboutVideos = getVideosBySection('about');

  return (
    <section id="about" className="section" aria-labelledby="about-heading">
      <div className="container">
        <div className="about-grid">
          <Reveal>
            <div className="section-header" style={{ marginBottom: '20px' }}>
              <span className="eyebrow">{aboutProfile.eyebrow}</span>
              <h2 id="about-heading" className="section-title">
                {aboutProfile.heading}
              </h2>
              <div className="gold-rule" aria-hidden="true" />
            </div>

            <div className="about-copy">
              <p className="about-copy__lead">{aboutProfile.lead}</p>

              <ul className="inefficiencies-list" aria-label="Systemic inefficiencies addressed">
                {aboutProfile.inefficiencies.map((item) => (
                  <li key={item}>
                    <span className="inefficiencies-list__dot" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <p className="about-copy__text">{aboutProfile.summaryParagraph}</p>

              <div className="about-callout">
                <Award size={22} aria-hidden="true" />
                <div>
                  <strong>{aboutProfile.corePhilosophy.label}</strong>
                  <span>{aboutProfile.corePhilosophy.statement}</span>
                </div>
              </div>

              <div className="values-row" aria-label="Campaign values">
                {candidate.values.map((val) => (
                  <span key={val} className="value-pill">
                    <Check size={14} aria-hidden="true" />
                    <span>{val}</span>
                  </span>
                ))}
              </div>
            </div>
          </Reveal>

          <div className="credentials-grid">
            {aboutProfile.credentials.map((item, index) => (
              <Reveal key={item.id} delay={index * 70}>
                <article className="credential-card">
                  <div className="credential-card__icon">
                    <Icon name={item.icon} size={24} />
                  </div>
                  <div>
                    <span className="credential-card__label">{item.label}</span>
                    <div className="credential-card__value">{item.value}</div>
                    <p className="credential-card__detail">{item.detail}</p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>

        {/* Political Affiliation — relocated from the top navbar/hero for personal-first branding */}
        <Reveal delay={100}>
          <div className="affiliation-card" aria-labelledby="affiliation-heading">
            <div className="affiliation-card__logo">
              <DcpLogo variant="light" />
            </div>
            <div className="affiliation-card__body">
              <span className="affiliation-card__eyebrow">
                {aboutProfile.politicalAffiliation.label}
              </span>
              <h3 id="affiliation-heading" className="affiliation-card__title">
                {aboutProfile.politicalAffiliation.partyName}
              </h3>
              <p className="affiliation-card__text">
                {aboutProfile.politicalAffiliation.description}
              </p>
            </div>
          </div>
        </Reveal>

        {aboutVideos.length > 0 && (
          <div className="section-inline-videos">
            <h3 className="section-inline-videos__title">About Robert — Video Messages</h3>
            <div className="videos-grid">
              {aboutVideos.map((video) => (
                <VideoPlayer key={video.id} video={video} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
