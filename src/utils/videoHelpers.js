export const VIDEO_SECTIONS = [
  { id: 'hero', label: 'Homepage Introduction', shortLabel: 'Homepage Intro' },
  { id: 'about', label: 'About the Candidate', shortLabel: 'About' },
  { id: 'videos', label: 'Campaign Videos Gallery', shortLabel: 'Videos Gallery' },
  {
    id: 'pillar:agriculture',
    label: 'Pillar I — Agriculture & Food Security',
    shortLabel: 'Pillar I: Agriculture',
  },
  {
    id: 'pillar:fiscal-transparency',
    label: 'Pillar II — Fiscal Transparency',
    shortLabel: 'Pillar II: Transparency',
  },
  {
    id: 'pillar:healthcare',
    label: 'Pillar III — Universal Healthcare',
    shortLabel: 'Pillar III: Healthcare',
  },
  {
    id: 'pillar:roads',
    label: 'Pillar IV — All-Weather Feeder Roads',
    shortLabel: 'Pillar IV: Roads',
  },
  {
    id: 'pillar:youth',
    label: 'Pillar V — Youth Livelihoods & Enterprise',
    shortLabel: 'Pillar V: Youth',
  },
  {
    id: 'pillar:security',
    label: 'Pillar VI — Security & Community Safety',
    shortLabel: 'Pillar VI: Security',
  },
  {
    id: 'priorities',
    label: 'Key Priorities & Oversight',
    shortLabel: 'Priorities',
  },
  {
    id: 'updates',
    label: 'News & Campaign Updates',
    shortLabel: 'Updates',
  },
];

export function getSectionLabel(sectionId, short = false) {
  const match = VIDEO_SECTIONS.find((s) => s.id === sectionId);
  if (!match) return sectionId;
  return short ? match.shortLabel : match.label;
}

export function extractYouTubeId(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;

      const match = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([a-zA-Z0-9_-]{11})/);
      if (match) return match[1];
    }
  } catch {
    return null;
  }

  return null;
}

export function getYouTubeThumbnail(youtubeId) {
  if (!youtubeId) return '';
  return `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
}

export function sortVideos(videos) {
  return [...videos].sort((a, b) => {
    if (Boolean(b.featured) !== Boolean(a.featured)) {
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    }
    if ((a.sortOrder || 0) !== (b.sortOrder || 0)) {
      return (a.sortOrder || 0) - (b.sortOrder || 0);
    }
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });
}
