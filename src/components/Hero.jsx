import React, { useState } from 'react';
import { ArrowDownRight, Download, GraduationCap, Heart, MapPin, Shield } from 'lucide-react';
import { candidate } from '../data/campaignData';
import { useVideos } from '../context/VideoContext';
import VideoPlayer from './VideoPlayer';

export default function Hero() {
  const [imageError, setImageError] = useState(false);
  const { getVideosBySection } = useVideos();
  const heroVideos = getVideosBySection('hero');

  /*
   * OFFICIAL CANDIDATE PHOTOGRAPH
   * -----------------------------------------------------------------------
   * Using the verified portrait extracted directly from page 2 of the
   * Murang'a Transformation Manifesto PDF:
   *   public/images/mburu-njoroge-portrait.jpg (387 x 387, 1:1 uncropped)
   * To replace it with a higher-resolution photo later, overwrite that file
   * (or update `portraitPath` in src/data/campaignData.js).
   */
  const showPortraitImage = candidate.portraitAvailable && !imageError;

  return (
    <section id="home" className="hero" aria-label="Candidate introduction">
      <div className="hero__pattern" aria-hidden="true" />
      <div className="container">
        <div className="hero__grid">
          <div className="hero__content">
            <div className="hero__badge">
              <span className="hero__badge-dot" aria-hidden="true" />
              <span>
                {candidate.county} &bull; Official Personal Profile
              </span>
            </div>

            <p className="hero__slogan">&ldquo;{candidate.slogan}&rdquo;</p>
            <h1 className="hero__name">{candidate.fullName}</h1>
            <p className="hero__role">{candidate.role}</p>
            <p className="hero__statement">{candidate.tagline}</p>
            <p className="hero__bio">{candidate.personalBio}</p>

            <div className="hero__actions">
              <a href="#manifesto" className="btn btn--gold">
                <span>Explore the Manifesto</span>
                <ArrowDownRight size={18} aria-hidden="true" />
              </a>
              <a href="#support" className="btn btn--outline-light">
                <Heart size={16} aria-hidden="true" />
                <span>Support Campaign</span>
              </a>
              <a href="#download-manifesto" className="btn btn--outline-light">
                <Download size={16} aria-hidden="true" />
                <span>Download PDF</span>
              </a>
            </div>

            <div className="hero__meta">
              <span className="hero__meta-item">
                <MapPin size={16} aria-hidden="true" />
                <span>{candidate.county}</span>
              </span>
              <span className="hero__meta-item">
                <Shield size={16} aria-hidden="true" />
                <span>20+ Years Global Experience</span>
              </span>
              <span className="hero__meta-item">
                <GraduationCap size={16} aria-hidden="true" />
                <span>Master&apos;s in Public Health</span>
              </span>
            </div>
          </div>

          <div className="hero__media">
            <figure className="portrait-frame">
              <div className="portrait-frame__accent" aria-hidden="true" />
              <div className="portrait-frame__box">
                {/* Official candidate portrait (from manifesto PDF page 2) */}
                {showPortraitImage ? (
                  <img
                    src={candidate.portraitPath}
                    alt={candidate.portraitAlt}
                    width={387}
                    height={387}
                    decoding="async"
                    fetchPriority="high"
                    className="portrait-frame__img"
                    onError={() => setImageError(true)}
                  />
                ) : (
                  <div
                    className="portrait-placeholder"
                    role="img"
                    aria-label="Placeholder for official portrait of Robert Mburu Njoroge"
                  >
                    <span className="portrait-placeholder__tag">Official Portrait Space</span>

                    {/* Neutral dignified silhouette SVG (not a real photograph) */}
                    <svg
                      className="portrait-placeholder__silhouette"
                      viewBox="0 0 260 300"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id="silhouetteGrad" x1="130" y1="30" x2="130" y2="300" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="#d8e3dd" stopOpacity="0.48" />
                          <stop offset="100%" stopColor="#8ba399" stopOpacity="0.22" />
                        </linearGradient>
                      </defs>
                      <circle cx="130" cy="100" r="48" fill="url(#silhouetteGrad)" />
                      <path
                        d="M36 296C36 226.4 78.1 174 130 174C181.9 174 224 226.4 224 296H36Z"
                        fill="url(#silhouetteGrad)"
                      />
                      <path
                        d="M104 176L130 218L156 176"
                        stroke="#d9b44a"
                        strokeOpacity="0.45"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                )}

                <figcaption className="portrait-frame__caption">
                  <span className="portrait-frame__caption-name">{candidate.fullName}</span>
                  <span className="portrait-frame__caption-note">
                    {showPortraitImage
                      ? candidate.role
                      : 'Add official photo: public/images/mburu-njoroge-portrait.png'}
                  </span>
                </figcaption>
              </div>
            </figure>
          </div>
        </div>

        {heroVideos.length > 0 && (
          <div className="hero__video-block" aria-label="Candidate introduction video">
            <div className="hero__video-grid">
              {heroVideos.slice(0, 2).map((video) => (
                <VideoPlayer key={video.id} video={video} compact />
              ))}
            </div>
          </div>
        )}

        <div className="hero__strip">
          <span className="hero__strip-brand">
            {candidate.values.join(' • ')}
          </span>
          <span>{candidate.manifestoQuote}</span>
        </div>
      </div>
    </section>
  );
}
