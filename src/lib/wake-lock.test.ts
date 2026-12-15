import { describe, expect, it, vi } from 'vitest'
import { keepScreenAwake } from '@/lib/wake-lock'

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

/** A fake page and Wake Lock API: the browser drops the lock when the page hides. */
const setup = (refuse = false) => {
	const listeners = new Set<() => void>()
	const doc = {
		visibilityState: 'visible' as DocumentVisibilityState,
		addEventListener: (_: string, fn: () => void) => listeners.add(fn),
		removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
	}
	const locks: { released: boolean; release: () => Promise<void> }[] = []
	const wakeLock = {
		request: vi.fn(async () => {
			if (refuse) throw new Error('NotAllowedError')
			const lock = {
				released: false,
				release: async () => {
					lock.released = true
				},
			}
			locks.push(lock)
			return lock as unknown as WakeLockSentinel
		}),
	}
	const setVisible = (visible: boolean) => {
		doc.visibilityState = visible ? 'visible' : 'hidden'
		if (!visible) for (const lock of locks) lock.released = true
		for (const fn of listeners) fn()
	}
	return { doc: doc as unknown as Document, wakeLock, locks, listeners, setVisible }
}

describe('keepScreenAwake', () => {
	it('holds a screen lock and lets go on release', async () => {
		const { doc, wakeLock, locks, listeners } = setup()
		const release = keepScreenAwake(wakeLock, doc)
		await flush()
		expect(wakeLock.request).toHaveBeenCalledWith('screen')
		expect(locks[0].released).toBe(false)

		release()
		expect(locks[0].released).toBe(true)
		expect(listeners.size).toBe(0)
	})

	it('asks again when the page comes back into view', async () => {
		const { doc, wakeLock, locks, setVisible } = setup()
		keepScreenAwake(wakeLock, doc)
		await flush()

		setVisible(false)
		await flush()
		expect(wakeLock.request).toHaveBeenCalledTimes(1)

		setVisible(true)
		await flush()
		expect(wakeLock.request).toHaveBeenCalledTimes(2)
		expect(locks[1].released).toBe(false)
	})

	it('lets go of a lock that arrives after leaving the game', async () => {
		const { doc, wakeLock, locks } = setup()
		const release = keepScreenAwake(wakeLock, doc)
		release()
		await flush()
		expect(locks[0].released).toBe(true)
	})

	it('shrugs off a refusal and does nothing where unsupported', async () => {
		const { doc, wakeLock } = setup(true)
		const release = keepScreenAwake(wakeLock, doc)
		await flush()
		expect(() => release()).not.toThrow()
		expect(() => keepScreenAwake(undefined, doc)()).not.toThrow()
	})
})
