/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { seoPlugin } from './seo-plugin.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Per-page HTML with search and sharing tags, sharing images, sitemap, robots.txt.
    seoPlugin(),
    // Installable app with full offline support. The service worker precaches
    // the whole build (every lazy-loaded game page included), so any game opens
    // without a connection. A new deploy waits for the player to tap Reload
    // (see src/components/update-prompt.tsx) instead of swapping mid-game.
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        id: '/',
        name: 'Scoreboard',
        short_name: 'Scoreboard',
        description: 'Keep score for card and dice games, saved right on your device.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#fff4d6',
        theme_color: '#fff4d6',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // woff2 only: every browser that runs service workers reads woff2, so
        // the .woff fallbacks would just be dead weight in the cache.
        // Only the app shell's HTML: the per-page copies (nertz.html...) differ
        // only in their head tags for crawlers, and every navigation is served
        // index.html anyway. The og/ sharing images are for link previews, not
        // the app, so they stay out of the cache too.
        globPatterns: ['index.html', '**/*.{js,css,svg,png,woff2,webmanifest}'],
        globIgnores: ['og/**'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    setupFiles: ['./src/test/setup.ts'],
  },
})
