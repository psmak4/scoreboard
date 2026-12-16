import { afterEach, describe, expect, it, vi } from 'vitest'

/** A fake browser window that can fire install events, optionally already running installed. */
const setup = async (standalone = false) => {
	vi.resetModules()
	const win = Object.assign(new EventTarget(), {
		matchMedia: () => ({ matches: standalone }),
	})
	vi.stubGlobal('window', win)
	vi.stubGlobal('navigator', {})
	const mod = await import('@/lib/install-prompt')
	mod.listenForInstallPrompt()
	return { win, ...mod }
}

const installEvent = (outcome: 'accepted' | 'dismissed' = 'accepted') =>
	Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
		prompt: vi.fn(async () => {}),
		userChoice: Promise.resolve({ outcome }),
	})

afterEach(() => vi.unstubAllGlobals())

describe('install prompt', () => {
	it('has nothing to offer until the browser fires its event', async () => {
		const { installState } = await setup()
		expect(installState()).toBe('unavailable')
	})

	it('holds the browser’s prompt and shows it once on request', async () => {
		const { win, installState, promptInstall } = await setup()
		const event = installEvent()
		win.dispatchEvent(event)
		expect(event.defaultPrevented).toBe(true)
		expect(installState()).toBe('ready')

		await promptInstall()
		expect(event.prompt).toHaveBeenCalledOnce()
		expect(installState()).toBe('unavailable')
		await promptInstall()
		expect(event.prompt).toHaveBeenCalledOnce()
	})

	it('knows when it is the installed app', async () => {
		expect((await setup(true)).installState()).toBe('installed')
		const { win, installState } = await setup()
		win.dispatchEvent(installEvent())
		win.dispatchEvent(new Event('appinstalled'))
		expect(installState()).toBe('installed')
	})
})
