import React from 'react';
import { Calendar, Megaphone } from 'lucide-react';
import Reveal from './Reveal';
import VideoPlayer from './VideoPlayer';
import { useVideos } from '../context/VideoContext';
import { campaignUpdates } from '../data/campaignData';

export default function Updates() {
  const { getVideosBySection } = useVideos();
  const updateVideos = getVideosBySection('updates');

  return (
    <section id="updates" className="section" aria-labelledby="updates-heading">
      <div className="container">
        <Reveal>
          <div className="section-header">
            <span className="eyebrow">{campaignUpdates.eyebrow}</span>
            <h2 id="updates-heading" className="section-title">
              {campaignUpdates.heading}
            </h2>
            <p className="section-lead">{campaignUpdates.intro}</p>
            <div className="gold-rule" aria-hidden="true" />
          </div>
        </Reveal>

        <div className="updates-grid">
          {campaignUpdates.items.map((item, index) => (
            <Reveal key={item.id} delay={index * 70}>
              <article className="update-card">
                <div className="update-card__meta">
                  <span className="update-card__badge">{item.category}</span>
                  <span className="update-card__date">
                    <Calendar size={14} aria-hidden="true" />
                    <span>{item.date}</span>
                  </span>
                </div>
                <h3 className="update-card__title">{item.title}</h3>
                <p className="update-card__summary">{item.summary}</p>
                <span className="update-card__footer">
                  <Megaphone size={14} aria-hidden="true" />
                  <span>{item.status === 'Published' ? 'Official release' : 'Announcement slot ready'}</span>
                </span>
              </article>
            </Reveal>
          ))}
        </div>

        {updateVideos.length > 0 && (
          <div className="section-inline-videos">
            <h3 className="section-inline-videos__title">Campaign Update Videos</h3>
            <div className="videos-grid">
              {updateVideos.map((video) => (
                <VideoPlayer key={video.id} video={video} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
