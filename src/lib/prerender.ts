/**
 * The home page, About and each game's landing page are rendered to HTML at
 * build time (see src/seo/prerender.tsx), so search engines and link previews
 * read real content. A small script in each page's head (`prerenderScript`)
 * marks `<html data-prerender>` before anything paints:
 *
 * - `live`: the HTML is this page's, so the app hydrates it in place;
 * - `hold`: the same, but this device has saved games the page will show, so
 *   the page body stays hidden until the app has filled them in, rather than
 *   flashing the empty state first;
 * - `stale`: the HTML is some other page's (a saved game at /nertz/<id> is
 *   served nertz.html, an offline navigation index.html), so it stays hidden
 *   and the app renders from scratch.
 *
 * No attribute (the dev server) means nothing was prerendered.
 */
export type PrerenderState = 'live' | 'hold' | 'stale'

export const prerenderState = (): PrerenderState | undefined => {
	const state = document.documentElement.dataset.prerender
	return state === 'live' || state === 'hold' || state === 'stale' ? state : undefined
}

/** Shows the page body once the app has drawn it with this device's data. */
export const revealPrerender = () => {
	const root = document.documentElement
	if (root.dataset.prerender === 'hold') root.dataset.prerender = 'live'
}

/** True if a saved store's text holds at least one game (a non-empty Map). */
export const hasSavedGames = (raw: string | null) =>
	raw !== null && raw.includes('"__type":"Map","value":[[')

/**
 * The inline head script for a prerendered page at `path`, which shows the
 * saved games under `storageKeys`. Kept tiny and dependency free: it runs
 * before the app's JavaScript has loaded.
 */
export const prerenderScript = (path: string, storageKeys: readonly string[]) => {
	const check = hasSavedGames.toString()
	return `(function(){var d=document.documentElement,s=location.pathname===${JSON.stringify(path)}&&!location.search?'live':'stale';if(s==='live')try{var has=${check};${JSON.stringify(storageKeys)}.forEach(function(k){if(has(localStorage.getItem(k)))s='hold'})}catch(e){}d.dataset.prerender=s})()`
}
