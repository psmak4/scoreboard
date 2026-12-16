import { useSyncExternalStore } from 'react'

/**
 * Chrome, Edge and Samsung Internet offer to install the app by firing
 * `beforeinstallprompt` once the page loads. Keep hold of it so the About
 * page's Install button can show the browser's own prompt later; Safari and
 * Firefox never fire it, so they get the written steps only.
 */
type InstallPromptEvent = Event & {
	prompt: () => Promise<void>
	userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/** `ready`: the browser will install on request. `installed`: running as the installed app. */
export type InstallState = 'unavailable' | 'ready' | 'installed'

let deferred: InstallPromptEvent | null = null
let installedNow = false
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

const runningInstalled = () =>
	installedNow ||
	window.matchMedia?.('(display-mode: standalone)').matches ||
	// iPhone and iPad home screen apps.
	(navigator as Navigator & { standalone?: boolean }).standalone === true

/** Starts listening; main.tsx calls it before the app renders, as the event can fire early. */
export const listenForInstallPrompt = () => {
	window.addEventListener('beforeinstallprompt', (event) => {
		event.preventDefault()
		deferred = event as InstallPromptEvent
		notify()
	})
	window.addEventListener('appinstalled', () => {
		deferred = null
		installedNow = true
		notify()
	})
}

export const installState = (): InstallState =>
	runningInstalled() ? 'installed' : deferred ? 'ready' : 'unavailable'

// The prerendered HTML has no browser to ask, so it (and hydration) shows the steps only.
const getServerSnapshot = (): InstallState => 'unavailable'

const subscribe = (listener: () => void) => {
	listeners.add(listener)
	return () => void listeners.delete(listener)
}

export const useInstallState = () =>
	useSyncExternalStore(subscribe, installState, getServerSnapshot)

/** Shows the browser's install prompt. The event can only be used once. */
export const promptInstall = async () => {
	const event = deferred
	if (!event) return
	deferred = null
	notify()
	await event.prompt()
	await event.userChoice.catch(() => undefined)
}
