import React, { useMemo, useState } from 'react';
import { Film, PlayCircle } from 'lucide-react';
import Reveal from './Reveal';
import VideoPlayer from './VideoPlayer';
import { useVideos } from '../context/VideoContext';

export default function VideoSection() {
  const { videos, loading } = useVideos();
  const [filter, setFilter] = useState('all');

  const galleryVideos = useMemo(() => {
    if (filter === 'gallery') return videos.filter((v) => v.section === 'videos');
    if (filter === 'pillars') return videos.filter((v) => v.section.startsWith('pillar:'));
    return videos;
  }, [videos, filter]);

  const hasPillarVideos = videos.some((v) => v.section.startsWith('pillar:'));
  const hasGalleryVideos = videos.some((v) => v.section === 'videos');

  return (
    <section id="videos" className="section" aria-labelledby="videos-heading">
      <div className="container">
        <Reveal>
          <div className="section-header-row">
            <div className="section-header" style={{ marginBottom: 0 }}>
              <span className="eyebrow">Video Briefings</span>
              <h2 id="videos-heading" className="section-title">
                Watch the Vision &amp; Policy Explainers
              </h2>
              <p className="section-lead">
                Direct messages from Robert Mburu Njoroge and concise video breakdowns across the
                six manifesto pillars. Videos never play automatically with sound.
              </p>
              <div className="gold-rule" aria-hidden="true" />
            </div>

            {videos.length > 0 && (hasPillarVideos || hasGalleryVideos) && (
              <div className="video-filters" role="tablist" aria-label="Filter videos">
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'all'}
                  className={`video-filter-btn ${filter === 'all' ? 'video-filter-btn--active' : ''}`}
                  onClick={() => setFilter('all')}
                >
                  All ({videos.length})
                </button>
                {hasGalleryVideos && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={filter === 'gallery'}
                    className={`video-filter-btn ${filter === 'gallery' ? 'video-filter-btn--active' : ''}`}
                    onClick={() => setFilter('gallery')}
                  >
                    Featured
                  </button>
                )}
                {hasPillarVideos && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={filter === 'pillars'}
                    className={`video-filter-btn ${filter === 'pillars' ? 'video-filter-btn--active' : ''}`}
                    onClick={() => setFilter('pillars')}
                  >
                    Manifesto Pillars
                  </button>
                )}
              </div>
            )}
          </div>
        </Reveal>

        {loading ? (
          <div className="videos-empty" role="status">
            <Film size={28} aria-hidden="true" />
            <p>Loading campaign videos…</p>
          </div>
        ) : galleryVideos.length > 0 ? (
          <div className="videos-grid">
            {galleryVideos.map((video, index) => (
              <Reveal key={video.id} delay={(index % 3) * 60}>
                <VideoPlayer video={video} showSectionBadge />
              </Reveal>
            ))}
          </div>
        ) : (
          <Reveal>
            <div className="videos-empty">
              <div className="videos-empty__icon" aria-hidden="true">
                <PlayCircle size={36} />
              </div>
              <h3 className="videos-empty__title">Video Briefings Coming Soon</h3>
              <p className="videos-empty__text">
                Short policy explainers, town-hall recordings, and personal messages from Robert
                Mburu Njoroge will appear here and directly inside each matching manifesto pillar.
              </p>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
