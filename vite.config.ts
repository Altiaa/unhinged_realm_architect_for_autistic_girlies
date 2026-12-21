import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const isOnlineRelease = process.env.VITE_ENABLE_ONLINE_RELEASE === 'true';

const ONLINE_CSP =
  "default-src 'self'; connect-src 'self' https://daisy-logs.zip https://urafag.daisy-logs.zip https://timer.daisy-logs.zip; img-src 'self' data: blob: https://*.googleusercontent.com; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self' 'unsafe-inline'; worker-src 'self' blob:;";

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'daisy-csp-mode',
      transformIndexHtml(html) {
        if (!isOnlineRelease) return html;
        return html.replace(
          /content="default-src 'self'; connect-src 'none';[^"]*"/,
          `content="${ONLINE_CSP}"`,
        );
      },
    },
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'inline',
      includeAssets: ['icon.svg', 'manifest.webmanifest'],
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
    }),
  ],
  define: {
    __ONLINE_RELEASE_ENABLED__: JSON.stringify(isOnlineRelease),
  },
  server: {
    port: 5179,
    strictPort: false,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 8192,
  },
});
