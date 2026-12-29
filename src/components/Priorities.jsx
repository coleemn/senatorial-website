import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import Icon from './Icon';
import Reveal from './Reveal';
import VideoPlayer from './VideoPlayer';
import { useVideos } from '../context/VideoContext';
import { candidate, keyPriorities } from '../data/campaignData';

export default function Priorities() {
  const { getVideosBySection } = useVideos();
  const priorityVideos = getVideosBySection('priorities');

  return (
    <section
      id="priorities"
      className="section section--forest"
      aria-labelledby="priorities-heading"
    >
      <div className="container">
        <Reveal>
          <div className="section-header section-header--center">
            <span className="eyebrow eyebrow--light">{keyPriorities.eyebrow}</span>
            <h2 id="priorities-heading" className="section-title section-title--light">
              {keyPriorities.heading}
            </h2>
            <p className="section-lead section-lead--light">{keyPriorities.intro}</p>
            <div className="gold-rule gold-rule--center" aria-hidden="true" />
          </div>
        </Reveal>

        <div className="priorities-grid">
          {keyPriorities.items.map((item, index) => (
            <Reveal key={item.id} delay={(index % 3) * 60}>
              <article className="priority-card">
                <div className="priority-card__top">
                  <span className="priority-card__ref">{item.pillarRef}</span>
                  <Icon name={item.icon} size={20} className="priority-card__icon" />
                </div>
                <div className="priority-card__metric">{item.metric}</div>
                <h3 className="priority-card__title">{item.title}</h3>
                <p className="priority-card__desc">{item.description}</p>
              </article>
            </Reveal>
          ))}
        </div>

        {priorityVideos.length > 0 && (
          <div className="section-inline-videos section-inline-videos--dark">
            <h3 className="section-inline-videos__title">Oversight &amp; Priorities Videos</h3>
            <div className="videos-grid">
              {priorityVideos.map((video) => (
                <VideoPlayer key={video.id} video={video} compact />
              ))}
            </div>
          </div>
        )}

        <Reveal delay={120}>
          <div className="priorities-footnote" role="note">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>
              <strong>{candidate.headlineQuote}</strong> — All targets above are drawn directly
              from the official 8-page Murang&apos;a Transformation Manifesto.
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
