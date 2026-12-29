import React, { useState } from 'react';
import { BookOpen, PlayCircle, RotateCcw, RotateCw } from 'lucide-react';
import Icon from './Icon';
import Reveal from './Reveal';
import VideoPlayer from './VideoPlayer';
import { useVideos } from '../context/VideoContext';
import { manifestoPillars } from '../data/campaignData';

function renderCommitmentText(commitment) {
  if (!commitment.parts) return commitment.text;
  return commitment.parts.map((part, idx) => {
    if (part.bold) return <strong key={idx}>{part.text}</strong>;
    if (part.italic) return <em key={idx}>{part.text}</em>;
    return <React.Fragment key={idx}>{part.text}</React.Fragment>;
  });
}

export default function Manifesto() {
  const [flippedIds, setFlippedIds] = useState([]);
  // Per-pillar view preference when videos exist: 'both' | 'video' | 'text'
  const [viewModes, setViewModes] = useState({});
  const { getVideosBySection } = useVideos();

  const toggleFlip = (id) => {
    setFlippedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const flipAll = () => {
    setFlippedIds(manifestoPillars.map((pillar) => pillar.id));
  };

  const resetAll = () => {
    setFlippedIds([]);
  };

  const setPillarView = (id, mode) => {
    setViewModes((prev) => ({ ...prev, [id]: mode }));
  };

  const handleBackClick = (event, id) => {
    // Allow interacting with buttons, links, tabs, and video controls without flipping back.
    if (event.target.closest('button, a, iframe, video, [role="tablist"], [role="tab"]')) {
      return;
    }
    // Allow visitors to highlight/copy text without accidentally flipping the card.
    const selection = window.getSelection?.();
    if (selection && selection.toString().length > 0) {
      return;
    }
    toggleFlip(id);
  };

  const handleBackKeyDown = (event, id) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      toggleFlip(id);
    }
  };

  const allFlipped = flippedIds.length === manifestoPillars.length;

  return (
    <section
      id="manifesto"
      className="section section--surface"
      aria-labelledby="manifesto-heading"
    >
      <div className="container">
        <Reveal>
          <div className="section-header">
            <span className="eyebrow">The Six Pillars</span>
            <h2 id="manifesto-heading" className="section-title">
              Murang&apos;a Transformation Manifesto
            </h2>
            <p className="section-lead">
              Select any pillar card to flip it and read its complete commitments from the manifesto.
              Click again to return to the front.
            </p>
            <div className="gold-rule" aria-hidden="true" />
          </div>
        </Reveal>

        <div className="manifesto-toolbar">
          <div className="manifesto-actions">
            <button
              type="button"
              className="link-btn"
              onClick={allFlipped ? resetAll : flipAll}
            >
              {allFlipped ? 'Reset all cards' : 'Flip all cards'}
            </button>
          </div>
        </div>

        <div className="flip-grid" role="list">
          {manifestoPillars.map((pillar, index) => {
            const isFlipped = flippedIds.includes(pillar.id);
            const frontId = `pillar-front-${pillar.id}`;
            const backId = `pillar-back-${pillar.id}`;
            const pillarVideos = getVideosBySection(`pillar:${pillar.id}`);
            const hasVideos = pillarVideos.length > 0;
            const currentMode = viewModes[pillar.id] || 'both';
            const showVideo = hasVideos && (currentMode === 'both' || currentMode === 'video');
            const showText = !hasVideos || currentMode === 'both' || currentMode === 'text';

            return (
              <Reveal key={pillar.id} delay={(index % 3) * 55} className="flip-grid__cell">
                <article
                  role="listitem"
                  className={`flip-card flip-card--${pillar.accent} ${
                    isFlipped ? 'flip-card--flipped' : ''
                  }`}
                >
                  <div className="flip-card__inner">
                    {/* ================= FRONT FACE ================= */}
                    <button
                      id={frontId}
                      type="button"
                      className="flip-card__face flip-card__front"
                      aria-expanded={isFlipped}
                      aria-controls={backId}
                      aria-label={`Pillar ${pillar.number}: ${pillar.title}. Click to explore.`}
                      tabIndex={isFlipped ? -1 : 0}
                      onClick={() => toggleFlip(pillar.id)}
                    >
                      <span className="flip-card__topbar" aria-hidden="true" />

                      <span className="flip-card__front-head">
                        <span className="flip-card__icon">
                          <Icon name={pillar.icon} size={26} />
                        </span>
                        <span className="flip-card__badge">Pillar {pillar.number}</span>
                      </span>

                      <span className="flip-card__front-body">
                        <span className="flip-card__title">{pillar.title}</span>
                        {hasVideos && (
                          <span className="accordion-chip accordion-chip--video flip-card__video-chip">
                            <PlayCircle size={13} aria-hidden="true" />
                            <span>
                              {pillarVideos.length === 1
                                ? 'Video Available'
                                : `${pillarVideos.length} Videos`}
                            </span>
                          </span>
                        )}
                      </span>

                      <span className="flip-card__cta" aria-hidden="true">
                        <span>Click to explore</span>
                        <RotateCw size={15} className="flip-card__cta-icon" />
                      </span>
                    </button>

                    {/* ================= BACK FACE ================= */}
                    <div
                      id={backId}
                      role="region"
                      aria-labelledby={`${backId}-title`}
                      aria-hidden={!isFlipped}
                      className="flip-card__face flip-card__back"
                      onClick={(event) => handleBackClick(event, pillar.id)}
                      onKeyDown={(event) => handleBackKeyDown(event, pillar.id)}
                    >
                      <div className="flip-card__topbar" aria-hidden="true" />

                      <div className="flip-card__back-header">
                        <div className="flip-card__back-meta">
                          <span className="flip-card__back-num">
                            <Icon name={pillar.icon} size={15} />
                            <span>Pillar {pillar.number}</span>
                          </span>
                          <h3 id={`${backId}-title`} className="flip-card__back-title">
                            {pillar.detailTitle || pillar.title}
                          </h3>
                        </div>

                        <button
                          type="button"
                          className="flip-card__return-btn"
                          tabIndex={isFlipped ? 0 : -1}
                          aria-label={`Return to front of Pillar ${pillar.number}`}
                          onClick={() => toggleFlip(pillar.id)}
                        >
                          <RotateCcw size={14} aria-hidden="true" />
                          <span>Back</span>
                        </button>
                      </div>

                      <div className="flip-card__back-scroll">
                        {pillar.detailTitle && (
                          <p className="flip-card__overview-title">{pillar.title}</p>
                        )}
                        {pillar.tagline && (
                          <p className="flip-card__tagline">{pillar.tagline}</p>
                        )}

                        {hasVideos && (
                          <div
                            className="pillar-view-tabs flip-card__view-tabs"
                            role="tablist"
                            aria-label={`${pillar.title} content view`}
                          >
                            <button
                              type="button"
                              role="tab"
                              tabIndex={isFlipped ? 0 : -1}
                              aria-selected={currentMode === 'both'}
                              className={`pillar-view-tab ${
                                currentMode === 'both' ? 'pillar-view-tab--active' : ''
                              }`}
                              onClick={() => setPillarView(pillar.id, 'both')}
                            >
                              Both
                            </button>
                            <button
                              type="button"
                              role="tab"
                              tabIndex={isFlipped ? 0 : -1}
                              aria-selected={currentMode === 'video'}
                              className={`pillar-view-tab ${
                                currentMode === 'video' ? 'pillar-view-tab--active' : ''
                              }`}
                              onClick={() => setPillarView(pillar.id, 'video')}
                            >
                              <PlayCircle size={13} aria-hidden="true" />
                              <span>Video</span>
                            </button>
                            <button
                              type="button"
                              role="tab"
                              tabIndex={isFlipped ? 0 : -1}
                              aria-selected={currentMode === 'text'}
                              className={`pillar-view-tab ${
                                currentMode === 'text' ? 'pillar-view-tab--active' : ''
                              }`}
                              onClick={() => setPillarView(pillar.id, 'text')}
                            >
                              <BookOpen size={13} aria-hidden="true" />
                              <span>Text</span>
                            </button>
                          </div>
                        )}

                        {showVideo && (
                          <div className="flip-card__videos">
                            {pillarVideos.map((video) => (
                              <VideoPlayer key={video.id} video={video} compact />
                            ))}
                          </div>
                        )}

                        {showText && (
                          <div className="flip-card__details">
                            {pillar.listStyle === 'bullet' && (
                              <ul className="flip-bullets">
                                {pillar.commitments.map((commitment, idx) => (
                                  <li key={idx}>
                                    <strong className="flip-bullets__label">
                                      {commitment.label}:
                                    </strong>{' '}
                                    <span>{renderCommitmentText(commitment)}</span>
                                  </li>
                                ))}
                              </ul>
                            )}

                            {pillar.listStyle === 'numbered' && (
                              <ol className="flip-numbered">
                                {pillar.commitments.map((commitment, idx) => (
                                  <li key={idx} className="flip-numbered__item">
                                    <h4 className="flip-numbered__heading">
                                      <span className="flip-numbered__prefix">
                                        {commitment.prefix}
                                      </span>{' '}
                                      {commitment.label}
                                    </h4>
                                    <p className="flip-numbered__text">
                                      {renderCommitmentText(commitment)}
                                    </p>
                                  </li>
                                ))}
                              </ol>
                            )}

                            {pillar.listStyle === 'cards' && (
                              <div className="flip-subcards">
                                {pillar.commitments.map((commitment, idx) => (
                                  <div key={idx} className="flip-subcard">
                                    <span className="flip-subcard__num">{commitment.prefix}</span>
                                    <h4 className="flip-subcard__heading">{commitment.label}</h4>
                                    <p className="flip-subcard__text">
                                      {renderCommitmentText(commitment)}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}

                            <p className="pillar-source-note flip-card__source">
                              {pillar.sourceNote}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="flip-card__back-footer">
                        <span>Click card to return to front</span>
                      </div>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
