/** How long to wait for the new service worker before reloading anyway. */
export const UPDATE_FALLBACK_MS = 4000

type ApplyUpdateOptions = {
	/** Reloads the page. Swappable so tests can watch it. */
	reload?: () => void
	timeoutMs?: number
	serviceWorker?: Pick<ServiceWorkerContainer, 'addEventListener' | 'removeEventListener'>
}

/**
 * Switches to the new version waiting in `registration` and reloads the page.
 *
 * The plugin's own updateServiceWorker() only reloads on `controllerchange`,
 * which never fires for a page the service worker doesn't control (a hard
 * refresh, or Safari loading the page around the worker). The new worker then
 * activates but the page sits on the old version, so Reload looks dead.
 * Here the page reloads as soon as any of these happens:
 * - the new worker takes control of this page (`controllerchange`),
 * - the new worker finishes activating, or is replaced by a newer one,
 * - nothing is waiting any more (another tab already switched),
 * - the fallback timer runs out.
 *
 * Only the page reloads; saved games in localStorage are never touched.
 */
export function applyUpdate(
	registration: ServiceWorkerRegistration | undefined,
	{
		reload = () => window.location.reload(),
		timeoutMs = UPDATE_FALLBACK_MS,
		serviceWorker = navigator.serviceWorker,
	}: ApplyUpdateOptions = {},
) {
	let done = false
	let timer: ReturnType<typeof setTimeout> | undefined
	const waiting = registration?.waiting

	const reloadOnce = () => {
		if (done) return
		done = true
		if (timer !== undefined) clearTimeout(timer)
		serviceWorker?.removeEventListener('controllerchange', reloadOnce)
		waiting?.removeEventListener('statechange', onStateChange)
		reload()
	}

	function onStateChange() {
		if (waiting?.state === 'activated' || waiting?.state === 'redundant') reloadOnce()
	}

	if (!waiting) {
		reloadOnce()
		return
	}

	serviceWorker?.addEventListener('controllerchange', reloadOnce)
	waiting.addEventListener('statechange', onStateChange)
	timer = setTimeout(reloadOnce, timeoutMs)
	waiting.postMessage({ type: 'SKIP_WAITING' })
}

let registration: ServiceWorkerRegistration | undefined

/** Remembers the app's service worker registration, so anything can reload into a waiting update. */
export const setUpdateRegistration = (value: ServiceWorkerRegistration | undefined) => {
	registration = value
}

/** Reloads into the newest version: the waiting one if there is one, else just reloads. */
export const reloadToLatest = () => applyUpdate(registration)

/**
 * Asks the server for a newer version. A failed check is fine: a dropped
 * connection, a busy phone or a registration the browser has since thrown away
 * all reject here, and the app keeps running the version it has and asks again
 * later. So the failure stops here rather than landing in the crash reports.
 */
export const checkForUpdate = async (registration: Pick<ServiceWorkerRegistration, 'update'>) => {
	if (!navigator.onLine) return
	try {
		await registration.update()
	} catch {
		// Next check will try again.
	}
}
