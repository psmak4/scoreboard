import { useSyncExternalStore } from 'react'

const subscribe = (listener: () => void) => {
	window.addEventListener('online', listener)
	window.addEventListener('offline', listener)
	return () => {
		window.removeEventListener('online', listener)
		window.removeEventListener('offline', listener)
	}
}

/** Whether the browser thinks it has a connection. Prerendering (and hydration) assume it does. */
export const useOnline = () =>
	useSyncExternalStore(
		subscribe,
		() => navigator.onLine,
		() => true,
	)
