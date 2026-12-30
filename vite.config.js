import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build as viteBuild, defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * True React SSR prerender plugin (zero extra dependencies).
 *
 * Root cause fix for FOUC:
 * Previously, raw unstyled fallback HTML was injected into #root, causing the
 * browser to flash plain text until JS loaded and replaced #root.
 *
 * This plugin runs ReactDOMServer.renderToString(<App />) after the client
 * bundle builds so dist/index.html ships the EXACT styled markup on first paint
 * (identical CSS classes, hero, portrait, flip cards, priorities, FAQ, footer).
 * React then hydrates cleanly via hydrateRoot() with zero flash or mismatch,
 * while search engines and AI crawlers still receive 100% full HTML without JS.
 *
 * It also emits dist/admin.html (empty #root + noindex) for /admin* routes so
 * admin logins never flash the public homepage or get indexed.
 */
function reactSsrPrerenderPlugin() {
  let isSsrChild = false;

  return {
    name: 'react-ssr-prerender',
    apply: 'build',
    configResolved(config) {
      isSsrChild = Boolean(config.build.ssr);
    },
    async closeBundle() {
      if (isSsrChild) return;

      const rootDir = process.cwd();
      const distDir = path.resolve(rootDir, 'dist');
      const indexPath = path.join(distDir, 'index.html');
      const volunteerPath = path.join(distDir, 'volunteer.html');
      const adminPath = path.join(distDir, 'admin.html');
      const ssrOutDir = path.resolve(rootDir, '.ssr-tmp');

      if (!fs.existsSync(indexPath)) return;

      const templateHtml = fs.readFileSync(indexPath, 'utf8');

      // 1. Emit clean noindex shell for /admin and /admin/login
      const adminHtml = templateHtml
        .replace(
          /<title>.*?<\/title>/,
          '<title>Admin Portal | Robert Mburu Njoroge</title>'
        )
        .replace(
          /<meta\s+name="robots"\s+content="[^"]*"\s*\/>/,
          '<meta name="robots" content="noindex, nofollow, noarchive" />'
        );
      fs.writeFileSync(adminPath, adminHtml, 'utf8');

      // 2. Build SSR entry and render the exact styled React trees for `/` and `/volunteer`
      try {
        await viteBuild({
          configFile: false,
          root: rootDir,
          plugins: [react()],
          logLevel: 'silent',
          build: {
            ssr: path.resolve(rootDir, 'src/entry-server.jsx'),
            outDir: ssrOutDir,
            emptyOutDir: true,
            rollupOptions: {
              output: {
                entryFileNames: 'entry-server.mjs',
              },
            },
          },
        });

        const entryPath = path.join(ssrOutDir, 'entry-server.mjs');
        const entryUrl = `${pathToFileURL(entryPath).href}?t=${Date.now()}`;
        const { render } = await import(entryUrl);

        // Homepage SSR (metadata preserved verbatim from index.html)
        const homeHtml = render('public');
        const prerenderedHome = templateHtml.replace(
          '<div id="root"></div>',
          `<div id="root" data-ssr="true">${homeHtml}</div>`
        );
        fs.writeFileSync(indexPath, prerenderedHome, 'utf8');

        // /volunteer SSR with dedicated title, description, canonical, and OG/Twitter metadata
        const volTitle = "Volunteer With Us | Robert Mburu Njoroge — Murang'a Senate 2027";
        const volDesc =
          "Be part of the change for Murang'a County. Register your interest in volunteering with the Robert Mburu Njoroge campaign team.";
        const volUrl = 'https://www.mburunjoroge.live/volunteer';
        const volunteerHtml = render('volunteer');
        const prerenderedVolunteer = templateHtml
          .replace(/<title>.*?<\/title>/, `<title>${volTitle}</title>`)
          .replace(
            /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
            `<meta name="description" content="${volDesc}" />`
          )
          .replace(
            /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
            `<link rel="canonical" href="${volUrl}" />`
          )
          .replace(
            /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
            `<meta property="og:url" content="${volUrl}" />`
          )
          .replace(
            /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
            `<meta property="og:title" content="${volTitle}" />`
          )
          .replace(
            /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
            `<meta property="og:description" content="${volDesc}" />`
          )
          .replace(
            /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
            `<meta name="twitter:title" content="${volTitle}" />`
          )
          .replace(
            /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
            `<meta name="twitter:description" content="${volDesc}" />`
          )
          .replace(
            /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
            ''
          )
          .replace(
            '<div id="root"></div>',
            `<div id="root" data-ssr="true">${volunteerHtml}</div>`
          );
        fs.writeFileSync(volunteerPath, prerenderedVolunteer, 'utf8');
      } finally {
        fs.rmSync(ssrOutDir, { recursive: true, force: true });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), reactSsrPrerenderPlugin()],
  server: {
    port: 5173,
    open: false,
    proxy: {
      '/api': 'http://localhost:3001',
      '/uploads': 'http://localhost:3001',
    },
  },
});
