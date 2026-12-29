import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import {
  aboutProfile,
  candidate,
  contactInfo,
  faqItems,
  keyPriorities,
  manifestoDocument,
  manifestoPillars,
  siteMeta,
} from './src/data/campaignData.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Zero-dependency build-time prerender fallback.
 * Injects complete, readable, semantic HTML into dist/index.html inside #root
 * so search crawlers and AI systems that do not execute JavaScript can read
 * the full candidate profile, all six manifesto pillars verbatim, priorities,
 * FAQ answers, PDF link, and verified contact/social links.
 * React replaces #root cleanly on client boot with zero visual difference.
 */
function seoStaticFallbackPlugin() {
  return {
    name: 'seo-static-fallback',
    apply: 'build',
    transformIndexHtml(html) {
      const pillarsHtml = manifestoPillars
        .map((pillar) => {
          const items = pillar.commitments
            .map(
              (c) =>
                `<li><strong>${escapeHtml(c.prefix ? `${c.prefix} ${c.label}` : c.label)}:</strong> ${escapeHtml(c.text)}</li>`
            )
            .join('');
          return `
            <article>
              <h3>Pillar ${escapeHtml(pillar.number)} — ${escapeHtml(pillar.title)}</h3>
              ${pillar.tagline ? `<p><em>${escapeHtml(pillar.tagline)}</em></p>` : ''}
              <ul>${items}</ul>
            </article>`;
        })
        .join('');

      const prioritiesHtml = keyPriorities.items
        .map(
          (item) =>
            `<li><strong>${escapeHtml(item.metric)} — ${escapeHtml(item.title)} (${escapeHtml(item.pillarRef)}):</strong> ${escapeHtml(item.description)}</li>`
        )
        .join('');

      const faqHtml = faqItems
        .map(
          (item) =>
            `<article><h3>${escapeHtml(item.question)}</h3><p>${escapeHtml(item.answer)}</p></article>`
        )
        .join('');

      const socialsHtml = contactInfo.socials
        .map(
          (s) =>
            `<li><a href="${escapeHtml(s.href)}" rel="noopener noreferrer">${escapeHtml(s.label)}</a></li>`
        )
        .join('');

      const fallback = `
      <main id="main-content">
        <header>
          <p>${escapeHtml(candidate.county)} &bull; ${escapeHtml(candidate.slogan)}</p>
          <h1>${escapeHtml(candidate.fullName)}</h1>
          <p>${escapeHtml(candidate.role)} &mdash; ${escapeHtml(candidate.tagline)}</p>
          <p>${escapeHtml(candidate.personalBio)}</p>
          <img src="${escapeHtml(candidate.portraitPath)}" alt="${escapeHtml(candidate.portraitAlt)}" width="387" height="387" />
        </header>
        <section id="about">
          <h2>${escapeHtml(aboutProfile.heading)}</h2>
          <p>${escapeHtml(aboutProfile.lead)}</p>
          <ul>${aboutProfile.inefficiencies.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
          <p>${escapeHtml(aboutProfile.summaryParagraph)}</p>
          <p><strong>${escapeHtml(aboutProfile.corePhilosophy.label)}:</strong> ${escapeHtml(aboutProfile.corePhilosophy.statement)}</p>
          <p><strong>${escapeHtml(aboutProfile.politicalAffiliation.label)}:</strong> ${escapeHtml(aboutProfile.politicalAffiliation.partyName)} &mdash; ${escapeHtml(aboutProfile.politicalAffiliation.description)}</p>
          <ul>${aboutProfile.credentials.map((c) => `<li><strong>${escapeHtml(c.label)} (${escapeHtml(c.value)}):</strong> ${escapeHtml(c.detail)}</li>`).join('')}</ul>
        </section>
        <section id="manifesto">
          <h2>${escapeHtml(manifestoDocument.title)}</h2>
          ${pillarsHtml}
          <p><a href="${escapeHtml(manifestoDocument.filePath)}">Download ${escapeHtml(manifestoDocument.title)} (PDF)</a></p>
        </section>
        <section id="priorities">
          <h2>${escapeHtml(keyPriorities.heading)}</h2>
          <ul>${prioritiesHtml}</ul>
        </section>
        <section id="faq">
          <h2>Frequently Asked Questions</h2>
          ${faqHtml}
        </section>
        <section id="contact">
          <h2>${escapeHtml(contactInfo.heading)}</h2>
          <p>Official website: <a href="${escapeHtml(siteMeta.canonicalUrl)}">${escapeHtml(siteMeta.canonicalUrl)}</a></p>
          <p>Email: <a href="mailto:${escapeHtml(contactInfo.email)}">${escapeHtml(contactInfo.email)}</a></p>
          <ul>${socialsHtml}<li><a href="https://wa.me/senatormburunjoroge" rel="noopener noreferrer">WhatsApp (@senatormburunjoroge)</a></li></ul>
        </section>
      </main>`;

      return html.replace('<div id="root"></div>', `<div id="root">${fallback}</div>`);
    },
  };
}

export default defineConfig({
  plugins: [react(), seoStaticFallbackPlugin()],
  server: {
    port: 5173,
    open: false,
    proxy: {
      '/api': 'http://localhost:3001',
      '/uploads': 'http://localhost:3001',
    },
  },
});
