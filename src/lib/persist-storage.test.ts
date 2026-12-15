import { describe, expect, it } from 'vitest'
import { mapAndDateStorage, unreadableBackupKey } from '@/lib/persist-storage'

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
