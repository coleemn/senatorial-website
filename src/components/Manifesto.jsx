import React, { useState } from 'react';
import { BookOpen, CheckCircle2, ChevronDown, FileText, PlayCircle } from 'lucide-react';
import Icon from './Icon';
import Reveal from './Reveal';
import VideoPlayer from './VideoPlayer';
import { useVideos } from '../context/VideoContext';
import { manifestoPillars } from '../data/campaignData';

export default function Manifesto() {
  // Initially collapsed to reduce vertical scrolling and give a clean, scannable overview.
  const [expandedIds, setExpandedIds] = useState([]);
  // Per-pillar view preference when videos exist: 'both' | 'video' | 'text'
  const [viewModes, setViewModes] = useState({});
  const { getVideosBySection } = useVideos();

  const togglePillar = (id) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const expandAll = () => {
    setExpandedIds(manifestoPillars.map((pillar) => pillar.id));
  };

  const collapseAll = () => {
    setExpandedIds([]);
  };

  const setPillarView = (id, mode) => {
    setViewModes((prev) => ({ ...prev, [id]: mode }));
  };

  const allExpanded = expandedIds.length === manifestoPillars.length;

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
              Click any pillar below to reveal its complete policy commitments and attached video
              explanations. Collapse pillars anytime to keep reading focused.
            </p>
            <div className="gold-rule" aria-hidden="true" />
          </div>
        </Reveal>

        <div className="manifesto-toolbar">
          <span className="manifesto-notice manifesto-notice--official">
            <FileText size={15} aria-hidden="true" />
            <span>Official 8-Page Murang&apos;a Transformation Manifesto &bull; 6 Pillars</span>
          </span>
          <div className="manifesto-actions">
            <button
              type="button"
              className="link-btn"
              onClick={allExpanded ? collapseAll : expandAll}
            >
              {allExpanded ? 'Collapse all pillars' : 'Expand all pillars'}
            </button>
          </div>
        </div>

        <div className="pillars-accordion" role="list">
          {manifestoPillars.map((pillar, index) => {
            const isOpen = expandedIds.includes(pillar.id);
            const panelId = `pillar-panel-${pillar.id}`;
            const headerId = `pillar-header-${pillar.id}`;
            const pillarVideos = getVideosBySection(`pillar:${pillar.id}`);
            const hasVideos = pillarVideos.length > 0;
            const currentMode = viewModes[pillar.id] || 'both';
            const showVideo = hasVideos && (currentMode === 'both' || currentMode === 'video');
            const showText = !hasVideos || currentMode === 'both' || currentMode === 'text';

            return (
              <Reveal key={pillar.id} delay={(index % 3) * 45}>
                <article
                  role="listitem"
                  className={`accordion-item accordion-item--${pillar.accent} ${
                    isOpen ? 'accordion-item--open' : ''
                  }`}
                >
                  <div className="accordion-item__accent" aria-hidden="true" />

                  <button
                    id={headerId}
                    type="button"
                    className="accordion-trigger"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => togglePillar(pillar.id)}
                  >
                    <span className="accordion-trigger__icon-wrap">
                      <span className="accordion-trigger__icon">
                        <Icon name={pillar.icon} size={22} />
                      </span>
                      <span className="accordion-trigger__num" aria-hidden="true">
                        {pillar.number}
                      </span>
                    </span>

                    <span className="accordion-trigger__content">
                      <span className="accordion-trigger__title">{pillar.title}</span>
                      <span className="accordion-trigger__summary">{pillar.shortSummary}</span>
                      <span className="accordion-trigger__chips">
                        <span className="accordion-chip">
                          {pillar.commitments.length} Commitments
                        </span>
                        {hasVideos && (
                          <span className="accordion-chip accordion-chip--video">
                            <PlayCircle size={13} aria-hidden="true" />
                            <span>
                              {pillarVideos.length === 1
                                ? 'Video Available'
                                : `${pillarVideos.length} Videos`}
                            </span>
                          </span>
                        )}
                      </span>
                    </span>

                    <span className="accordion-trigger__caret" aria-hidden="true">
                      <span className="accordion-trigger__action-label">
                        {isOpen ? 'Collapse' : 'Read more'}
                      </span>
                      <ChevronDown
                        size={20}
                        className={`pillar-card__chevron ${
                          isOpen ? 'pillar-card__chevron--open' : ''
                        }`}
                      />
                    </span>
                  </button>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={headerId}
                    aria-hidden={!isOpen}
                    className={`pillar-panel ${isOpen ? 'pillar-panel--open' : ''}`}
                  >
                    <div className="pillar-panel__inner">
                      <div className="accordion-panel__body">
                        {pillar.tagline && (
                          <p className="accordion-panel__tagline">{pillar.tagline}</p>
                        )}

                        {hasVideos && (
                          <div
                            className="pillar-view-tabs"
                            role="tablist"
                            aria-label={`${pillar.title} content view`}
                          >
                            <button
                              type="button"
                              role="tab"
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
                              aria-selected={currentMode === 'video'}
                              className={`pillar-view-tab ${
                                currentMode === 'video' ? 'pillar-view-tab--active' : ''
                              }`}
                              onClick={() => setPillarView(pillar.id, 'video')}
                            >
                              <PlayCircle size={14} aria-hidden="true" />
                              <span>Watch Video</span>
                            </button>
                            <button
                              type="button"
                              role="tab"
                              aria-selected={currentMode === 'text'}
                              className={`pillar-view-tab ${
                                currentMode === 'text' ? 'pillar-view-tab--active' : ''
                              }`}
                              onClick={() => setPillarView(pillar.id, 'text')}
                            >
                              <BookOpen size={14} aria-hidden="true" />
                              <span>Written Details</span>
                            </button>
                          </div>
                        )}

                        <div
                          className={`accordion-panel__grid ${
                            showVideo && showText ? 'accordion-panel__grid--split' : ''
                          }`}
                        >
                          {showVideo && (
                            <div className="accordion-panel__videos">
                              {pillarVideos.map((video) => (
                                <VideoPlayer key={video.id} video={video} compact />
                              ))}
                            </div>
                          )}

                          {showText && (
                            <div className="accordion-panel__commitments">
                              <ul className="commitments-list commitments-list--accordion">
                                {pillar.commitments.map((commitment, idx) => (
                                  <li key={idx}>
                                    <CheckCircle2 size={17} aria-hidden="true" />
                                    <span>
                                      <strong>{commitment.label}:</strong> {commitment.text}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                              <p className="pillar-source-note">{pillar.sourceNote}</p>
                            </div>
                          )}
                        </div>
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
