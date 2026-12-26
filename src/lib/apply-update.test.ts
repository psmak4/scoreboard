import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyUpdate, checkForUpdate } from './apply-update'

/** A waiting service worker that records messages and can change state. */
class FakeWorker extends EventTarget {
	state: ServiceWorkerState = 'installed'
	messages: unknown[] = []

	postMessage(message: unknown) {
		this.messages.push(message)
	}

	moveTo(state: ServiceWorkerState) {
		this.state = state
		this.dispatchEvent(new Event('statechange'))
	}
}

const setup = (waiting: FakeWorker | null = new FakeWorker()) => {
	const reload = vi.fn()
	const serviceWorker = new EventTarget()
	const registration = { waiting } as unknown as ServiceWorkerRegistration
	applyUpdate(registration, { reload, serviceWorker, timeoutMs: 4000 })
	return { reload, serviceWorker, waiting }
}

describe('applyUpdate', () => {
	beforeEach(() => {
		vi.useFakeTimers()
	})

	afterEach(() => {
		vi.useRealTimers()
	})

	it('asks the waiting worker to take over', () => {
		const { waiting, reload } = setup()
		expect(waiting?.messages).toEqual([{ type: 'SKIP_WAITING' }])
		expect(reload).not.toHaveBeenCalled()
	})

	it('reloads once the new worker controls the page', () => {
		const { serviceWorker, reload } = setup()
		serviceWorker.dispatchEvent(new Event('controllerchange'))
		expect(reload).toHaveBeenCalledTimes(1)
	})

	it('reloads when the worker activates, even if this page is not controlled', () => {
		const { waiting, reload } = setup()
		waiting?.moveTo('activating')
		expect(reload).not.toHaveBeenCalled()
		waiting?.moveTo('activated')
		expect(reload).toHaveBeenCalledTimes(1)
	})

	it('reloads when the waiting worker is replaced by a newer one', () => {
		const { waiting, reload } = setup()
		waiting?.moveTo('redundant')
		expect(reload).toHaveBeenCalledTimes(1)
	})

	it('reloads straight away when nothing is waiting any more', () => {
		const { reload } = setup(null)
		expect(reload).toHaveBeenCalledTimes(1)
	})

	it('falls back to a reload if the worker never activates', () => {
		const { reload } = setup()
		vi.advanceTimersByTime(3999)
		expect(reload).not.toHaveBeenCalled()
		vi.advanceTimersByTime(1)
		expect(reload).toHaveBeenCalledTimes(1)
	})

	it('reloads only once when several signals arrive', () => {
		const { waiting, serviceWorker, reload } = setup()
		serviceWorker.dispatchEvent(new Event('controllerchange'))
		waiting?.moveTo('activated')
		vi.advanceTimersByTime(10_000)
		expect(reload).toHaveBeenCalledTimes(1)
	})
})

describe('checkForUpdate', () => {
	afterEach(() => vi.unstubAllGlobals())

	it('swallows a failed check, whether it rejects or throws', async () => {
		vi.stubGlobal('navigator', { onLine: true })
		const rejects = vi.fn().mockRejectedValue(new TypeError('Failed to update a ServiceWorker'))
		await expect(checkForUpdate({ update: rejects })).resolves.toBeUndefined()
		expect(rejects).toHaveBeenCalledOnce()

		const throws = vi.fn(() => {
			throw new TypeError('Cannot update a null/nonexistent service worker registration')
		})
		await expect(checkForUpdate({ update: throws })).resolves.toBeUndefined()
	})

	it('skips the check while offline', async () => {
		vi.stubGlobal('navigator', { onLine: false })
		const update = vi.fn()
		await checkForUpdate({ update })
		expect(update).not.toHaveBeenCalled()
	})
})
