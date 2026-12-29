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

      // 2. Build SSR entry and render the exact styled React tree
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
        const appHtml = render();

        const prerenderedHtml = templateHtml.replace(
          '<div id="root"></div>',
          `<div id="root" data-ssr="true">${appHtml}</div>`
        );

        fs.writeFileSync(indexPath, prerenderedHtml, 'utf8');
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
