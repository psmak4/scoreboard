/**
 * Build-time only (see seo-plugin.ts): renders a page's HTML for the static
 * files, so search engines, link previews and AI crawlers that don't run
 * JavaScript still read the page. The browser then hydrates it (main.tsx).
 *
 * Saved games live on each device, so the build has none: every page renders
 * as it looks on a first visit (the game's empty state, no Hall of fame), and
 * the stores' hooks give the same empty state while the browser hydrates
 * before filling in what's saved.
 */
import { prerender } from 'react-dom/static'
import { StaticRouter } from 'react-router'
import App from '@/App'
import AppShell from '@/app-shell'

const render = async (path: string) => {
	const errors: unknown[] = []
	const { prelude } = await prerender(
		<AppShell>
			<StaticRouter location={path}>
				<App />
			</StaticRouter>
		</AppShell>,
		{
			onError: (error) => void errors.push(error),
			// React moves a big finished section out to the end of the page, to
			// be swapped in by a script; crawlers without JavaScript would see
			// the loading screen there instead. Keep everything in place.
			progressiveChunkSize: Number.POSITIVE_INFINITY,
		},
	)
	// React would ship the loading fallback and leave the page to the browser:
	// stop the build instead, so a crawler never gets an empty page.
	if (errors.length > 0) {
		throw new Error(`Couldn't prerender ${path}`, { cause: errors[0] })
	}
	return new Response(prelude).text()
}

/** The body HTML for `path`, with its lazy-loaded page resolved and in place. */
export const renderPage = async (path: string) => {
	const html = await render(path)
	if (html.includes('<template')) {
		throw new Error(`${path} still has a part waiting to load after prerendering`)
	}
	return html
}
