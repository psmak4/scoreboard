import { fileURLToPath, URL } from 'node:url'
import posthog from '@posthog/rollup-plugin'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { configDefaults } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'
import { buildDefines } from './build-info.ts'
import { seoPlugin } from './seo-plugin.ts'

/**
 * Source maps let PostHog turn a crash's minified stack trace back into our
 * file and line. They hold the app's source, so they're never published: the
 * live site's build uploads them to PostHog privately and deletes them, also
 * when the upload fails. Every other build makes none.
 *
 * HOG_PERSONAL_API_KEY is a secret set in Netlify (scope: error tracking
 * write). Without it the build works as usual, and crash reports stay minified.
 */
const uploadSourceMaps =
	process.env.CONTEXT === 'production' && Boolean(process.env.HOG_PERSONAL_API_KEY)

// https://vite.dev/config/
export default defineConfig({
	// The build's version for the footer, the same in the app and the prerendered HTML.
	define: buildDefines(),
	plugins: [
		react(),
		tailwindcss(),
		// Per-page HTML with search and sharing tags, sharing images, sitemap, robots.txt.
		seoPlugin(),
		posthog({
			projectId: '823960',
			sourcemaps: {
				enabled: uploadSourceMaps,
				releaseName: 'scoreboard',
				releaseVersion: process.env.COMMIT_REF,
				deleteAfterUpload: true,
				// PostHog being down shouldn't hold up a release.
				failOnError: false,
			},
		}),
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
				// Would otherwise follow the build and publish a map of sw.js.
				sourcemap: false,
				// woff2 only: every browser that runs service workers reads woff2, so
				// the .woff fallbacks would just be dead weight in the cache.
				// Only the Latin subsets, though: the Cyrillic and Vietnamese ones still
				// load online if a name needs them, but aren't worth caching everywhere.
				// Every page's HTML is cached: home, About, each game's landing page
				// and its rules come prerendered (see src/lib/prerender.ts), and
				// Workbox serves /nertz from nertz.html (and /nertz/how-to-play from
				// nertz/how-to-play.html) on its own. Other routes (a saved game at
				// /nertz/<id>) fall back to index.html, which the app renders over.
				// The og/ sharing images are for link previews, not the app, so they
				// stay out of the cache.
				globPatterns: [
					'**/*.html',
					'**/*.{js,css,svg,png,webmanifest}',
					'**/*-latin-*.woff2',
				],
				globIgnores: ['og/**'],
				navigateFallback: 'index.html',
				// Files opened in the browser (sitemap.xml, robots.txt, an og/ image)
				// go to the network instead of getting the app's 404 page. App routes
				// never have a dot in their last segment.
				navigateFallbackDenylist: [/\.[^/]+$/],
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
		// Playwright's end-to-end tests live in e2e/ and run with `pnpm test:e2e`.
		exclude: [...configDefaults.exclude, 'e2e/**'],
	},
})
