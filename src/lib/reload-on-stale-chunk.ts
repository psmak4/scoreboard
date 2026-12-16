/** How recently a reload for a missing chunk must have happened to not try again. */
const RETRY_WINDOW_MS = 10_000
const KEY = 'scoreboard:chunk-reload'

type Options = {
	reload?: () => void
	now?: () => number
	storage?: Pick<Storage, 'getItem' | 'setItem'>
	target?: Pick<Window, 'addEventListener'>
}

/**
 * A page left open across an update still runs the old version, whose game
 * pages load on demand from files the new version has replaced (the service
 * worker clears them out, and the server no longer has them). Opening a game
 * there would fail, so reload into the new version instead.
 *
 * Only once in a short while: if the reload doesn't fix it, the error screen
 * shows as usual instead of reloading forever.
 */
export const reloadOnStaleChunk = ({
	reload = () => window.location.reload(),
	now = Date.now,
	storage = sessionStorage,
	target = window,
}: Options = {}) => {
	target.addEventListener('vite:preloadError', (event) => {
		let last = 0
		try {
			last = Number(storage.getItem(KEY)) || 0
		} catch {
			// No sessionStorage: still worth one reload.
		}
		if (now() - last < RETRY_WINDOW_MS) return
		try {
			storage.setItem(KEY, String(now()))
		} catch {
			// Can't remember it; the reload still helps.
		}
		event.preventDefault()
		reload()
	})
}
