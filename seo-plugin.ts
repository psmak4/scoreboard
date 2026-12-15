import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import { fileURLToPath, URL } from 'node:url'
import { Resvg } from '@resvg/resvg-js'
import { runnerImport, type Plugin } from 'vite'
import { HOME_TITLE } from './src/lib/seo.ts'

/**
 * Search engines and link previews (Slack, iMessage, Discord...) don't run the
 * app's JavaScript, so every page they might read gets real HTML at build time:
 *
 * - `index.html`, `about.html` and one per game (`nertz.html`...) with its own
 *   title, description, canonical URL and Open Graph / Twitter tags;
 * - a 1200×630 sharing image per page in `og/`, drawn with satori + resvg in
 *   the Game Night Pop style;
 * - `sitemap.xml`, `robots.txt`, and Netlify `_redirects` that serve each
 *   game's HTML for its pages (so a shared /nertz/<id> link previews as Nertz)
 *   before the usual fall back to index.html.
 *
 * The site's address comes from SITE_URL if set, else Netlify's URL for the
 * deploy (its primary domain in production, so a custom domain is picked up
 * on its own), else the netlify.app address. Anything but a production deploy
 * is marked noindex.
 */

const FALLBACK_SITE_URL = 'https://the-scoreboard-app.netlify.app'
const MARKER = /<!-- seo:[^>]*-->/

const siteUrl = () => {
	const env = process.env
	const fromNetlify = env.CONTEXT === 'production' ? env.URL : env.DEPLOY_PRIME_URL
	return (env.SITE_URL || fromNetlify || FALLBACK_SITE_URL).replace(/\/+$/, '')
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
	const css = readFileSync(cssPath, 'utf8')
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
}
type BuildModule = {
	seoPages: () => SeoPage[]
	renderOgSvg: (
		page: SeoPage,
		draw: {
			palette: Record<string, string>
			rasterize: (svg: string, width: number) => string
		},
		fonts: Record<'heading' | 'body' | 'bodyBlack', ArrayBuffer>,
	) => Promise<string>
}

const headTags = (page: SeoPage, base: string) => {
	const url = `${base}${page.path === '/' ? '/' : page.path}`
	const image = `${base}/${page.image}`
	const e = escapeHtml
	const tags = [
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
	if (page.path === '/') {
		const app = {
			'@context': 'https://schema.org',
			'@type': 'WebApplication',
			name: 'Scoreboard',
			url: `${base}/`,
			description: page.description,
			applicationCategory: 'GameApplication',
			operatingSystem: 'Any',
			offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
		}
		tags.push(
			`<script type="application/ld+json">${JSON.stringify(app).replace(/</g, '\\u003c')}</script>`,
		)
	}
	return tags.filter(Boolean).join('\n    ')
}

export const seoPlugin = (): Plugin => {
	let root = process.cwd()

	return {
		name: 'scoreboard:seo',
		enforce: 'post',
		configResolved(config) {
			root = config.root
		},
		// The dev server just gets a title; the build writes the full tags per page.
		transformIndexHtml: {
			order: 'post',
			handler(html, ctx) {
				if (ctx.bundle) return html
				return html.replace(MARKER, `<title>${escapeHtml(HOME_TITLE)}</title>`)
			},
		},
		async generateBundle(_options, bundle) {
			const indexHtml = bundle['index.html']
			if (indexHtml?.type !== 'asset') return
			const template = String(indexHtml.source)
			if (!MARKER.test(template)) this.error('index.html is missing its <!-- seo: --> marker')

			// The page list and image layouts live with the app's code (registry,
			// art), so load them through Vite to get its TSX and `@/` imports.
			const { module } = await runnerImport<BuildModule>('/src/seo/build.tsx', {
				root,
				configFile: false,
				logLevel: 'warn',
				resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
			})
			const pages = module.seoPages()
			const palette = readPalette(`${root}/src/index.css`)
			const fonts = {
				heading: font('@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff'),
				body: font('@fontsource/nunito/files/nunito-latin-800-normal.woff'),
				bodyBlack: font('@fontsource/nunito/files/nunito-latin-900-normal.woff'),
			}
			const base = siteUrl()
			const headingTtf = join(mkdtempSync(join(tmpdir(), 'scoreboard-og-')), 'lilita-one.ttf')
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
				const html = template.replace(MARKER, headTags(page, base))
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

			// Netlify: each game's HTML for its landing page and saved games, then the SPA fallback.
			const rewrites = pages
				.filter((p) => p.path !== '/')
				.flatMap((p) => [`${p.path} /${p.file} 200`, `${p.path}/* /${p.file} 200`])
				.filter((rule) => !rule.startsWith('/about/'))
			this.emitFile({
				type: 'asset',
				fileName: '_redirects',
				source: [...rewrites, '/* /index.html 200', ''].join('\n'),
			})
		},
	}
}
