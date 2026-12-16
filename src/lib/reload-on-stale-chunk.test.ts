import { describe, expect, it, vi } from 'vitest'
import { reloadOnStaleChunk } from '@/lib/reload-on-stale-chunk'

const setup = (start = 100_000) => {
	const target = new EventTarget()
	const reload = vi.fn()
	const values = new Map<string, string>()
	const storage = {
		getItem: (k: string) => values.get(k) ?? null,
		setItem: (k: string, v: string) => void values.set(k, v),
	}
	let time = start
	reloadOnStaleChunk({ reload, storage, target: target as unknown as Window, now: () => time })
	const fire = () => {
		const event = new Event('vite:preloadError', { cancelable: true })
		target.dispatchEvent(event)
		return event
	}
	return { reload, fire, advance: (ms: number) => (time += ms) }
}

describe('reloadOnStaleChunk', () => {
	it('reloads when a page chunk fails to load, and stops the error', () => {
		const { reload, fire } = setup()
		expect(fire().defaultPrevented).toBe(true)
		expect(reload).toHaveBeenCalledOnce()
	})

	it('lets the error through if it fails again right after reloading', () => {
		const { reload, fire, advance } = setup()
		fire()
		advance(2000)
		expect(fire().defaultPrevented).toBe(false)
		expect(reload).toHaveBeenCalledOnce()
		advance(20_000)
		fire()
		expect(reload).toHaveBeenCalledTimes(2)
	})
})
