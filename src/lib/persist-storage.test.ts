import { describe, expect, it, vi } from 'vitest'
import { mapAndDateStorage, unreadableBackupKey } from '@/lib/persist-storage'
import { isQuotaError, retryFailedSaves, useSaveStatus } from '@/lib/save-status'

type State = { games: Map<string, { id: string; createdAt: Date; nested: { createdAt: Date } }> }

describe('mapAndDateStorage', () => {
	it('saves Maps and createdAt Dates and reads them back', async () => {
		const storage = mapAndDateStorage<State>()!
		const createdAt = new Date('2026-12-01T19:00:00.000Z')
		const games = new Map([['g1', { id: 'g1', createdAt, nested: { createdAt } }]])

		await storage.setItem('test-key', { state: { games }, version: 3 })

		const raw = JSON.parse(localStorage.getItem('test-key')!)
		expect(raw.state.games).toEqual({
			__type: 'Map',
			value: [
				[
					'g1',
					{
						id: 'g1',
						createdAt: createdAt.toISOString(),
						nested: { createdAt: createdAt.toISOString() },
					},
				],
			],
		})

		const loaded = (await storage.getItem('test-key'))!
		expect(loaded.version).toBe(3)
		expect(loaded.state.games).toBeInstanceOf(Map)
		const game = loaded.state.games.get('g1')!
		expect(game.createdAt).toBeInstanceOf(Date)
		expect(game.createdAt.getTime()).toBe(createdAt.getTime())
	})

	it('keeps a copy of a save it cannot read, so the next save cannot wipe it', async () => {
		const storage = mapAndDateStorage<State>()
		localStorage.setItem('broken-key', '{"state": {"games"')

		expect(await storage.getItem('broken-key')).toBeNull()
		expect(localStorage.getItem(unreadableBackupKey('broken-key'))).toBe('{"state": {"games"')

		// A second damaged save doesn't replace the first copy.
		localStorage.setItem('broken-key', 'still broken')
		await storage.getItem('broken-key')
		expect(localStorage.getItem(unreadableBackupKey('broken-key'))).toBe('{"state": {"games"')
	})
})

describe('failed saves', () => {
	it('reports a full device instead of throwing, and saves on Try again', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {})
		const storage = mapAndDateStorage<State>()
		const full = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
			throw new DOMException('full', 'QuotaExceededError')
		})

		await storage.setItem('quota-key', { state: { games: new Map() }, version: 1 })
		expect(localStorage.getItem('quota-key')).toBeNull()
		expect(useSaveStatus.getState().failed.has('quota-key')).toBe(true)
		expect(isQuotaError(useSaveStatus.getState().error)).toBe(true)

		// Still full: it stays on the list.
		retryFailedSaves()
		expect(useSaveStatus.getState().failed.has('quota-key')).toBe(true)

		full.mockRestore()
		retryFailedSaves()
		expect(useSaveStatus.getState().failed.size).toBe(0)
		expect(localStorage.getItem('quota-key')).not.toBeNull()
	})

	it('clears the warning once the next save of that store works', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {})
		const storage = mapAndDateStorage<State>()
		const fail = vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
			throw new Error('nope')
		})
		await storage.setItem('flaky-key', { state: { games: new Map() }, version: 1 })
		expect(useSaveStatus.getState().failed.has('flaky-key')).toBe(true)
		fail.mockRestore()
		await storage.setItem('flaky-key', { state: { games: new Map() }, version: 1 })
		expect(useSaveStatus.getState().failed.has('flaky-key')).toBe(false)
	})
})

describe('backUpRaw', () => {
	it('keeps every different copy instead of writing over the first', async () => {
		const { backUpRaw } = await import('@/lib/persist-storage')
		localStorage.setItem('copy-key', 'first')
		backUpRaw('copy-key', 'copy-key:backup')
		localStorage.setItem('copy-key', 'second')
		backUpRaw('copy-key', 'copy-key:backup')
		backUpRaw('copy-key', 'copy-key:backup')
		expect(localStorage.getItem('copy-key:backup')).toBe('first')
		const extra = Object.keys(
			Object.fromEntries(
				Array.from({ length: localStorage.length }, (_, i) => [localStorage.key(i)!, 1]),
			),
		).filter((k) => k.startsWith('copy-key:backup:'))
		expect(extra).toHaveLength(1)
		expect(localStorage.getItem(extra[0])).toBe('second')
	})
})
