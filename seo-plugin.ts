import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import { fileURLToPath, URL } from 'node:url'
import { Resvg } from '@resvg/resvg-js'
import { createServer, type Plugin } from 'vite'
import { buildDefines } from './build-info.ts'
import { ANALYTICS_PATH, HOME_TITLE, SITE_URL } from './src/lib/seo.ts'
import { themeScript } from './src/lib/theme.ts'

/**
 * Search engines and link previews (Slack, iMessage, Discord...) don't run the
 * app's JavaScript, so every page they might read gets real HTML at build time:
 *
 * - `index.html`, `about.html`, one per game (`nertz.html`...) and one per
 *   game's rules (`nertz/how-to-play.html`) and score sheet
 *   (`nertz/score-sheet.html`), each with its own
 *   title, description, canonical URL, Open Graph / Twitter tags and schema.org
 *   JSON-LD, and the page itself rendered into `#root` (src/seo/prerender.tsx;
 *   the browser hydrates it, see src/lib/prerender.ts);
 * - a 1200×630 sharing image per page in `og/`, drawn with satori + resvg in
 *   the Game Night Pop style;
 * - `sitemap.xml`, `robots.txt`, and Netlify `_redirects` that serve each
 *   game's HTML for its pages (so a shared /nertz/<id> link previews as Nertz)
 *   before the usual fall back to index.html.
 *
 * The site's address comes from the SITE_URL environment variable if set,
 * else Netlify's URL for the deploy (its primary domain in production, so a
 * custom domain is picked up on its own), else the SITE_URL constant in
 * src/lib/seo.ts (thescoreboard.games). Anything but a production deploy is
 * marked noindex.
 */

/** PostHog's address for incoming events (US cloud). */
const POSTHOG_HOST = 'https://us.i.posthog.com'
/** Where the site lived before thescoreboard.games; redirected there in production. */
const OLD_SITE_URL = 'https://the-scoreboard-app.netlify.app'
const MARKER = /<!-- seo:[^>]*-->/
const ROOT = '<div id="root"></div>'

const siteUrl = () => {
	const env = process.env
	const fromNetlify = env.CONTEXT === 'production' ? env.URL : env.DEPLOY_PRIME_URL
	return (env.SITE_URL || fromNetlify || SITE_URL).replace(/\/+$/, '')
}

/** Indexable only for the real site: production on Netlify, or a local build. */
const indexable = () => !process.env.CONTEXT || process.env.CONTEXT === 'production'

const escapeHtml = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const require = createRequire(import.meta.url)
const font = (file: string) => {
	const buffer = readFileSync(require.resolve(file))
	return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)
}

/**
 * WOFF (1.0) to plain TrueType: resvg can't read WOFF, and the game art draws
 * some labels (Phase 10's "10", Uno's "UNO") as SVG text in Lilita One.
 */
const woffToSfnt = (woff: Buffer) => {
	const numTables = woff.readUInt16BE(12)
	const tables = Array.from({ length: numTables }, (_, i) => {
		const at = 44 + i * 20
		const offset = woff.readUInt32BE(at + 4)
		const compLength = woff.readUInt32BE(at + 8)
		const origLength = woff.readUInt32BE(at + 12)
		const raw = woff.subarray(offset, offset + compLength)
		return {
			tag: woff.readUInt32BE(at),
			checksum: woff.readUInt32BE(at + 16),
			data: compLength < origLength ? inflateSync(raw) : raw,
		}
	})
	const pad = (n: number) => (n + 3) & ~3
	const headerSize = 12 + numTables * 16
	const out = Buffer.alloc(headerSize + tables.reduce((sum, t) => sum + pad(t.data.length), 0))
	const entrySelector = Math.floor(Math.log2(numTables))
	out.writeUInt32BE(woff.readUInt32BE(4), 0)
	out.writeUInt16BE(numTables, 4)
	out.writeUInt16BE(16 * 2 ** entrySelector, 6)
	out.writeUInt16BE(entrySelector, 8)
	out.writeUInt16BE(numTables * 16 - 16 * 2 ** entrySelector, 10)
	let offset = headerSize
	tables.forEach((t, i) => {
		out.writeUInt32BE(t.tag, 12 + i * 16)
		out.writeUInt32BE(t.checksum, 16 + i * 16)
		out.writeUInt32BE(offset, 20 + i * 16)
		out.writeUInt32BE(t.data.length, 24 + i * 16)
		t.data.copy(out, offset)
		offset += pad(t.data.length)
	})
	return out
}

/** The palette from index.css (--ink: #1a1a2e; ...), so the images match the app. */
const readPalette = (cssPath: string) => {
	// Only the light palette in :root; the .dark block's colors aren't for images.
	const css =
		readFileSync(cssPath, 'utf8')
			.split(/^:root\s*\{/m)[1]
			?.split(/^\}/m)[0] ?? ''
	return Object.fromEntries(
		[...css.matchAll(/--([a-z]+):\s*(#[0-9a-f]{3,8})\s*;/gi)].map(([, name, hex]) => [
			name,
			hex,
		]),
	)
}

/** What src/seo/build.tsx exports (it's typed with the app, so restated here). */
type SeoPage = {
	path: string
	file: string
	title: string
	description: string
	image: string
	imageAlt: string
	storageKeys: string[]
	hasSubpages?: boolean
	structuredData: (base: string) => object | undefined
}
type BuildModule = {
	seoPages: () => Promise<SeoPage[]>
	renderPage: (path: string) => Promise<string>
	prerenderScript: (path: string, storageKeys: readonly string[]) => string
	renderOgSvg: (
		page: SeoPage,
		draw: {
			palette: Record<string, string>
			rasterize: (svg: string, width: number) => string
		},
		fonts: Record<'heading' | 'body' | 'bodyBlack', ArrayBuffer>,
	) => Promise<string>
}

const headTags = (page: SeoPage, base: string, script: string) => {
	const url = `${base}${page.path === '/' ? '/' : page.path}`
	const image = `${base}/${page.image}`
	const e = escapeHtml
	const tags = [
		// Runs before the first paint; see src/lib/prerender.ts.
		`<script>${script}</script>`,
		`<title>${e(page.title)}</title>`,
		`<meta name="description" content="${e(page.description)}" />`,
		indexable() ? '' : '<meta name="robots" content="noindex" />',
		`<link rel="canonical" href="${url}" />`,
		'<meta property="og:type" content="website" />',
		'<meta property="og:site_name" content="Scoreboard" />',
		'<meta property="og:locale" content="en_US" />',
		`<meta property="og:title" content="${e(page.title)}" />`,
		`<meta property="og:description" content="${e(page.description)}" />`,
		`<meta property="og:url" content="${url}" />`,
		`<meta property="og:image" content="${image}" />`,
		'<meta property="og:image:type" content="image/png" />',
		'<meta property="og:image:width" content="1200" />',
		'<meta property="og:image:height" content="630" />',
		`<meta property="og:image:alt" content="${e(page.imageAlt)}" />`,
		'<meta name="twitter:card" content="summary_large_image" />',
		`<meta name="twitter:title" content="${e(page.title)}" />`,
		`<meta name="twitter:description" content="${e(page.description)}" />`,
		`<meta name="twitter:image" content="${image}" />`,
		`<meta name="twitter:image:alt" content="${e(page.imageAlt)}" />`,
	]
	const data = page.structuredData(base)
	if (data) {
		tags.push(
			`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`,
		)
	}
	return tags.filter(Boolean).join('\n    ')
}

/**
 * The update prompt registers the service worker through vite-plugin-pwa's
 * virtual module, which only exists in the app build. Prerendering just needs
 * its first render: no update waiting.
 */
const pwaRegisterStub = (): Plugin => ({
	name: 'scoreboard:pwa-register-stub',
	resolveId: (id) => (id === 'virtual:pwa-register/react' ? '\0pwa-register-stub' : undefined),
	load: (id) =>
		id === '\0pwa-register-stub'
			? 'export const useRegisterSW = () => ({ needRefresh: [false, () => {}], offlineReady: [false, () => {}], updateServiceWorker: async () => {} })'
			: undefined,
})

export const seoPlugin = (): Plugin => {
	let root = process.cwd()

	return {
		name: 'scoreboard:seo',
		enforce: 'post',
		configResolved(config) {
			root = config.root
		},
		// Every page sets light or dark first thing (src/lib/theme.ts). The dev
		// server then just gets a title; the build writes the full tags per page.
		transformIndexHtml: {
			order: 'post',
			handler(html, ctx) {
				const themed = html.replace(
					'<head>',
					() => `<head>\n\t\t<script>${themeScript()}</script>`,
				)
				if (ctx.bundle) return themed
				return themed.replace(MARKER, `<title>${escapeHtml(HOME_TITLE)}</title>`)
			},
		},
		async generateBundle(_options, bundle) {
			const indexHtml = bundle['index.html']
			if (indexHtml?.type !== 'asset') return
			const template = String(indexHtml.source)
			if (!MARKER.test(template)) this.error('index.html is missing its <!-- seo: --> marker')
			if (!template.includes(ROOT)) this.error(`index.html is missing its empty ${ROOT}`)

			// The page list, image layouts and pages themselves live with the
			// app's code (registry, art, routes), so load them through a Vite
			// server for its TSX and `@/` imports. It stays open while the pages
			// render, since each game's page is a lazy import.
			const server = await createServer({
				root,
				configFile: false,
				logLevel: 'warn',
				appType: 'custom',
				define: buildDefines(),
				server: { middlewareMode: true, hmr: false, ws: false },
				resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
				plugins: [pwaRegisterStub()],
			})
			try {
				const module = (await server.ssrLoadModule('/src/seo/build.tsx')) as BuildModule
				const pages = await module.seoPages()
				const palette = readPalette(`${root}/src/index.css`)
				const fonts = {
					heading: font('@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff'),
					body: font('@fontsource/nunito/files/nunito-latin-800-normal.woff'),
					bodyBlack: font('@fontsource/nunito/files/nunito-latin-900-normal.woff'),
				}
				const base = siteUrl()
				const headingTtf = join(
					mkdtempSync(join(tmpdir(), 'scoreboard-og-')),
					'lilita-one.ttf',
				)
				writeFileSync(
					headingTtf,
					woffToSfnt(
						readFileSync(
							require.resolve('@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff'),
						),
					),
				)

				const fontOptions = {
					fontFiles: [headingTtf],
					loadSystemFonts: false,
					defaultFontFamily: 'Lilita One',
				}
				const rasterize = (svg: string, width: number) => {
					const png = new Resvg(svg, {
						fitTo: { mode: 'width', value: width },
						font: fontOptions,
					})
						.render()
						.asPng()
					return `data:image/png;base64,${png.toString('base64')}`
				}

				const drawn = new Set<string>()
				for (const page of pages) {
					const body = await module.renderPage(page.path)
					const script = module.prerenderScript(page.path, page.storageKeys)
					const html = template
						.replace(MARKER, () => headTags(page, base, script))
						.replace(ROOT, () => `<div id="root">${body}</div>`)
					if (page.file === 'index.html') indexHtml.source = html
					else this.emitFile({ type: 'asset', fileName: page.file, source: html })

					if (drawn.has(page.image)) continue
					drawn.add(page.image)
					const svg = await module.renderOgSvg(page, { palette, rasterize }, fonts)
					const png = new Resvg(svg, {
						fitTo: { mode: 'width', value: 1200 },
						font: fontOptions,
					})
						.render()
						.asPng()
					this.emitFile({ type: 'asset', fileName: page.image, source: png })
				}

				const today = new Date().toISOString().slice(0, 10)
				this.emitFile({
					type: 'asset',
					fileName: 'sitemap.xml',
					source: [
						'<?xml version="1.0" encoding="UTF-8"?>',
						'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
						...pages.map(
							(p) =>
								`  <url><loc>${base}${p.path}</loc><lastmod>${today}</lastmod></url>`,
						),
						'</urlset>',
						'',
					].join('\n'),
				})

				this.emitFile({
					type: 'asset',
					fileName: 'robots.txt',
					source: indexable()
						? `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`
						: 'User-agent: *\nDisallow: /\n',
				})

				// Netlify: each page's HTML, plus each game's for its saved games, then
				// the SPA fallback. Netlify takes the first rule that matches, so every
				// exact page (like /nertz/how-to-play) comes before the /nertz/* catch-all.
				const others = pages.filter((p) => p.path !== '/')
				const rewrites = [
					...others.map((p) => `${p.path} /${p.file} 200`),
					...others.flatMap((p) => (p.hasSubpages ? [`${p.path}/* /${p.file} 200`] : [])),
				]
				// The production site's old netlify.app address sends everyone to the
				// real domain. Only that exact host: deploy previews and branch deploys
				// (deploy-preview-1--the-scoreboard-app.netlify.app) are left alone.
				const oldHost =
					process.env.CONTEXT === 'production' && base !== OLD_SITE_URL
						? ['http', 'https'].map(
								(scheme) =>
									`${OLD_SITE_URL.replace('https', scheme)}/* ${base}/:splat 301!`,
							)
						: []
				// Usage counts, passed on to PostHog (see ANALYTICS_PATH). It has to be
				// here and not in netlify.toml: Netlify reads _redirects first, and the
				// fall back below would swallow it.
				const analytics = `${ANALYTICS_PATH}/* ${POSTHOG_HOST}/:splat 200!`
				this.emitFile({
					type: 'asset',
					fileName: '_redirects',
					source: [...oldHost, analytics, ...rewrites, '/* /index.html 200', ''].join(
						'\n',
					),
				})
			} finally {
				await server.close()
			}
		},
	}
}
