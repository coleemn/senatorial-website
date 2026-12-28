import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, FileText } from 'lucide-react';
import Icon from './Icon';
import Reveal from './Reveal';
import { manifestoPillars } from '../data/campaignData';

export default function Manifesto() {
  // Default all 6 pillars to expanded so every commitment is visible on the page at once
  // while keeping expand/collapse toggles fully interactive.
  const [expandedIds, setExpandedIds] = useState(() =>
    manifestoPillars.map((pillar) => pillar.id)
  );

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
              Six core policy pillars anchored in practical representation, public accountability,
              and inclusive development for Murang&apos;a County. Select any pillar below to expand
              its commitments.
            </p>
            <div className="gold-rule" aria-hidden="true" />
          </div>
        </Reveal>

        <div className="manifesto-toolbar">
          <span className="manifesto-notice manifesto-notice--official">
            <FileText size={15} aria-hidden="true" />
            <span>Official 8-Page Murang&apos;a Transformation Manifesto &bull; All 6 Pillars</span>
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

        <div className="pillars-grid">
          {manifestoPillars.map((pillar, index) => {
            const isOpen = expandedIds.includes(pillar.id);
            const panelId = `pillar-panel-${pillar.id}`;
            const isWide = pillar.id === 'healthcare' || pillar.id === 'security';

            return (
              <Reveal
                key={pillar.id}
                delay={(index % 3) * 60}
                className={isWide ? 'pillar-reveal--wide' : ''}
              >
                <article
                  className={`pillar-card pillar-card--${pillar.accent} ${isOpen ? 'pillar-card--open' : ''} ${isWide ? 'pillar-card--wide' : ''}`}
                >
                  <div className="pillar-card__topbar" aria-hidden="true" />
                  <div className="pillar-card__body">
                    <div className="pillar-card__header">
                      <span className="pillar-card__icon">
                        <Icon name={pillar.icon} size={24} />
                      </span>
                      <span className="pillar-card__number" aria-hidden="true">
                        {pillar.number}
                      </span>
                    </div>

                    <h3 className="pillar-card__title">{pillar.title}</h3>
                    {pillar.tagline && (
                      <p className="pillar-card__tagline">{pillar.tagline}</p>
                    )}
                    <p className="pillar-card__summary">{pillar.shortSummary}</p>

                    <button
                      type="button"
                      className="pillar-card__toggle"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => togglePillar(pillar.id)}
                    >
                      <span>{isOpen ? 'Hide pillar details' : 'View pillar commitments'}</span>
                      <ChevronDown
                        size={18}
                        className={`pillar-card__chevron ${isOpen ? 'pillar-card__chevron--open' : ''}`}
                        aria-hidden="true"
                      />
                    </button>

                    <div
                      id={panelId}
                      className={`pillar-panel ${isOpen ? 'pillar-panel--open' : ''}`}
                      role="region"
                      aria-label={`${pillar.title} commitments`}
                    >
                      <div className="pillar-panel__inner">
                        <div className="pillar-panel__content">
                          <ul className="commitments-list">
                            {pillar.commitments.map((commitment, idx) => (
                              <li key={idx}>
                                <CheckCircle2 size={16} aria-hidden="true" />
                                <span>
                                  <strong>{commitment.label}:</strong> {commitment.text}
                                </span>
                              </li>
                            ))}
                          </ul>
                          <p className="pillar-source-note">{pillar.sourceNote}</p>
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
