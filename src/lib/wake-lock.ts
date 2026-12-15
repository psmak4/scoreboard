import { useEffect } from 'react'

/** Whether this browser can keep the screen on (Safari 16.4+, Chrome 84+, installed apps). */
export const isWakeLockSupported = () => typeof navigator !== 'undefined' && 'wakeLock' in navigator

type WakeLockApi = Pick<WakeLock, 'request'>
type VisibilityTarget = Pick<
	Document,
	'visibilityState' | 'addEventListener' | 'removeEventListener'
>

/**
 * Keeps the screen from dimming or locking until `release` is called. The
 * browser drops the lock whenever the page is hidden (switching apps, locking
 * the phone), so it is asked for again each time the page comes back.
 * Where it isn't supported, or the browser says no (low battery mode, say),
 * nothing happens and the screen sleeps as usual.
 */
export const keepScreenAwake = (
	wakeLock: WakeLockApi | undefined = isWakeLockSupported() ? navigator.wakeLock : undefined,
	doc: VisibilityTarget = document,
) => {
	if (!wakeLock) return () => {}

	let sentinel: WakeLockSentinel | null = null
	let requesting = false
	let released = false

	const acquire = async () => {
		if (released || requesting || doc.visibilityState !== 'visible') return
		if (sentinel && !sentinel.released) return
		requesting = true
		try {
			const lock = await wakeLock.request('screen')
			if (released) void lock.release()
			else sentinel = lock
		} catch {
			// Refused: leave the screen to sleep as usual.
		} finally {
			requesting = false
		}
	}

	const onVisibilityChange = () => void acquire()

	void acquire()
	doc.addEventListener('visibilitychange', onVisibilityChange)

	return () => {
		released = true
		doc.removeEventListener('visibilitychange', onVisibilityChange)
		if (sentinel && !sentinel.released) void sentinel.release()
		sentinel = null
	}
}

/** Keeps the screen on while the calling component is mounted and `enabled` is true. */
export const useWakeLock = (enabled: boolean) => {
	useEffect(() => (enabled ? keepScreenAwake() : undefined), [enabled])
}
