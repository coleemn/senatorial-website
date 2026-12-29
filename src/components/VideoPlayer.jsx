import React, { useState } from 'react';
import { Film, Play } from 'lucide-react';
import { getSectionLabel, getYouTubeThumbnail } from '../utils/videoHelpers';

/**
 * Accessible, responsive video player component.
 * - NEVER autoplays with sound on page load.
 * - YouTube videos use a lightweight click-to-play facade (privacy-enhanced youtube-nocookie.com).
 * - Uploaded videos render native HTML5 <video controls preload="metadata" playsInline>.
 */
export default function VideoPlayer({ video, showSectionBadge = false, compact = false }) {
  const [activated, setActivated] = useState(false);
  const [thumbError, setThumbError] = useState(false);

  if (!video) return null;

  const isYouTube = video.sourceType === 'youtube' && video.youtubeId;
  const thumbnail =
    (!thumbError && (video.thumbnailUrl || (isYouTube ? getYouTubeThumbnail(video.youtubeId) : ''))) ||
    '';

  const embedUrl = isYouTube
    ? `https://www.youtube-nocookie.com/embed/${video.youtubeId}?rel=0&modestbranding=1&autoplay=1`
    : '';

  return (
    <article className={`video-card ${compact ? 'video-card--compact' : ''}`}>
      <div className="video-card__frame">
        {isYouTube ? (
          activated ? (
            <iframe
              className="video-card__iframe"
              src={embedUrl}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              loading="lazy"
            />
          ) : (
            <button
              type="button"
              className="video-card__poster-btn"
              onClick={() => setActivated(true)}
              aria-label={`Play video: ${video.title}`}
            >
              {thumbnail ? (
                <img
                  src={thumbnail}
                  alt=""
                  className="video-card__thumb"
                  loading="lazy"
                  onError={() => setThumbError(true)}
                />
              ) : (
                <div className="video-card__thumb-fallback" aria-hidden="true">
                  <Film size={36} />
                </div>
              )}
              <span className="video-card__scrim" aria-hidden="true" />
              <span className="video-card__play" aria-hidden="true">
                <Play size={26} fill="currentColor" />
              </span>
              <span className="video-card__source-tag">YouTube</span>
            </button>
          )
        ) : (
          <video
            className="video-card__native"
            src={video.videoUrl}
            poster={thumbnail || undefined}
            controls
            preload="metadata"
            playsInline
            aria-label={video.title}
          >
            Your browser does not support embedded video playback.
          </video>
        )}
      </div>

      <div className="video-card__meta">
        <div className="video-card__badges">
          {showSectionBadge && (
            <span className="video-card__section-badge">
              {getSectionLabel(video.section, true)}
            </span>
          )}
          {video.featured && <span className="video-card__featured-badge">Featured</span>}
        </div>
        <h3 className="video-card__title">{video.title}</h3>
        {video.description && <p className="video-card__desc">{video.description}</p>}
      </div>
    </article>
  );
}
