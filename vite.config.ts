import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1];
  const isCapacitorBuild = process.env.VITE_CAPACITOR_BUILD === 'true';
  const isGitHubSubpath =
    !isCapacitorBuild &&
    process.env.GITHUB_ACTIONS === 'true' &&
    !!repoName &&
    !repoName.endsWith('.github.io');
  const base = isGitHubSubpath ? `/${repoName}/` : '/';

  const pwaManifest = {
    id: base,
    name: 'Khanqah Darul Falah',
    short_name: 'دارالفلاح',
    description:
      'خانقاہ دارالفلاح - حضرت مولانا پیر محمد جمشید نقشبندی مجددی (دامت برکاتہم العالیہ)',
    theme_color: '#064326',
    background_color: '#09150f',
    display: 'standalone' as const,
    orientation: 'portrait-primary' as const,
    start_url: base,
    scope: base,
    icons: [
      {
        src: `${base}kdf-icon-192-v4.png?v=6`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any' as const,
      },
      {
        src: `${base}kdf-icon-512-v4.png?v=6`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any' as const,
      },
      {
        src: `${base}kdf-icon-maskable-v4.png?v=6`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable' as const,
      },
    ],
  };

  const devManifestPlugin: Plugin = {
    name: 'kdf-dev-manifest',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] === `${base}manifest.webmanifest`) {
          res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(pwaManifest, null, 2));
          return;
        }
        next();
      });
    },
    transformIndexHtml(html) {
      if (html.includes('rel="manifest"')) return html;
      return html.replace(
        '</head>',
        `  <link rel="manifest" href="${base}manifest.webmanifest" />\n  </head>`
      );
    },
  };

  const pruneAiStudioAttachmentsPlugin: Plugin = {
    name: 'kdf-prune-aistudio-attachments',
    apply: 'build',
    closeBundle() {
      try {
        const distAistudio = path.resolve('dist/assets/aistudio');
        if (fs.existsSync(distAistudio)) {
          fs.rmSync(distAistudio, { recursive: true, force: true });
        }
      } catch {
        // Ignore cleanup errors
      }
    },
  };

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      devManifestPlugin,
      pruneAiStudioAttachmentsPlugin,
      VitePWA({
        selfDestroying: isCapacitorBuild,
        registerType: 'autoUpdate',
        useCredentials: true,
        includeAssets: [
          'favicon.ico',
          'favicon.png',
          'kdf-favicon-v4.png',
          'kdf-apple-touch-v4.png',
          'kdf-icon-192-v4.png',
          'kdf-icon-512-v4.png',
          'kdf-icon-maskable-v4.png',
          'kdf-logo-v4.webp',
          'apple-touch-icon.png',
          'app-icon-192.png',
          'app-icon-512.png',
          'app-icon-maskable.png',
          'app-logo.webp',
          'sheikh-glass-banner.webp',
          'khanqah-theme.html',
          'khanqah-blogger-template.html',
          'khanqah-auto-silent.html',
          'khanqah-jamaat.html',
          'khanqah-message.html',
        ],
        manifest: pwaManifest,
        workbox: {
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          ignoreURLParametersMatching: [/^_kdf_/],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2}'],
          globIgnores: ['**/assets/aistudio/**', '**/sheikh-glass-banner.png'],
          navigateFallback: isCapacitorBuild ? undefined : `${base}index.html`,
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: ({ url }) =>
                /\/khanqah-(jamaat|message|theme)\.html$/i.test(url.pathname),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'kdf-live-config-html',
                networkTimeoutSeconds: 3,
                expiration: {
                  maxEntries: 12,
                  maxAgeSeconds: 30 * 24 * 60 * 60,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: ({ request }) => request.mode === 'navigate',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'kdf-pages-cache',
                networkTimeoutSeconds: 3,
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 7 * 24 * 60 * 60,
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 12,
                  maxAgeSeconds: 365 * 24 * 60 * 60,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 365 * 24 * 60 * 60,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/(.*\.)?archive\.org\/(metadata|advancedsearch|services|cors).*/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'kdf-archive-meta-cache',
                networkTimeoutSeconds: 4,
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 30 * 24 * 60 * 60,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/(.*\.)?archive\.org\/download\/.*\.(png|jpg|jpeg|webp|gif|pdf|html|txt)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'kdf-archive-images-cache',
                expiration: {
                  maxEntries: 120,
                  maxAgeSeconds: 90 * 24 * 60 * 60,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/naqshbandia\.github\.io\/.*/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'kdf-github-feed-cache',
                networkTimeoutSeconds: 4,
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 30 * 24 * 60 * 60,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve('.'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true as const,
    },
  };
});
