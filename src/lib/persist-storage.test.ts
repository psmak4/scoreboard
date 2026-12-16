import { describe, expect, it, vi } from 'vitest'
import { mapAndDateStorage, mergeSaves, unreadableBackupKey } from '@/lib/persist-storage'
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

type Game = { id: string; createdAt: Date; updatedAt: Date; score: number }
type GamesSave = { games: Map<string, Game> }

const at = (minute: number) => new Date(Date.UTC(2026, 11, 16, 20, minute))
const game = (id: string, score: number, minute = 0): Game => ({
	id,
	createdAt: at(0),
	updatedAt: at(minute),
	score,
})
const save = (...games: Game[]) => ({
	state: { games: new Map(games.map((g) => [g.id, g])) },
	version: 1,
})
const scores = (value: { state: GamesSave } | null) =>
	Object.fromEntries([...(value?.state.games.values() ?? [])].map((g) => [g.id, g.score]))

describe('mergeSaves', () => {
	const merge = (base: Game[], ours: Game[], theirs: Game[]) =>
		scores({
			state: mergeSaves<GamesSave>(
				save(...base).state,
				save(...ours).state,
				save(...theirs).state,
			),
		})

	it('keeps games each side added', () => {
		expect(
			merge([game('a', 1)], [game('a', 1), game('b', 2)], [game('a', 1), game('c', 3)]),
		).toEqual({
			a: 1,
			b: 2,
			c: 3,
		})
	})

	it('keeps changes each side made to different games', () => {
		const base = [game('a', 1), game('b', 1)]
		expect(
			merge(base, [game('a', 5, 1), game('b', 1)], [game('a', 1), game('b', 7, 2)]),
		).toEqual({
			a: 5,
			b: 7,
		})
	})

	it('honors a deletion on either side when the other side left the game alone', () => {
		const base = [game('a', 1), game('b', 1)]
		expect(merge(base, [game('b', 1)], base)).toEqual({ b: 1 })
		expect(merge(base, base, [game('a', 1)])).toEqual({ a: 1 })
	})

	it('keeps a game one side changed even if the other deleted it', () => {
		const base = [game('a', 1)]
		expect(merge(base, [game('a', 4, 3)], [])).toEqual({ a: 4 })
		expect(merge(base, [], [game('a', 4, 3)])).toEqual({ a: 4 })
	})

	it('picks the newer copy when both sides changed the same game', () => {
		const base = [game('a', 1)]
		expect(merge(base, [game('a', 2, 5)], [game('a', 3, 6)])).toEqual({ a: 3 })
		expect(merge(base, [game('a', 2, 7)], [game('a', 3, 6)])).toEqual({ a: 2 })
	})

	it('keeps this side’s plain fields only if this side changed them', () => {
		expect(mergeSaves({ on: true }, { on: true }, { on: false })).toEqual({ on: false })
		expect(mergeSaves({ on: true }, { on: false }, { on: true })).toEqual({ on: false })
	})
})

describe('two tabs saving', () => {
	it('merges another tab’s save instead of writing over it', async () => {
		const tabA = mapAndDateStorage<GamesSave>({ version: 1 })
		const tabB = mapAndDateStorage<GamesSave>({ version: 1 })
		await tabA.setItem('tabs-key', save(game('old', 1)))
		await tabB.getItem('tabs-key')

		// Tab A starts a new game; tab B, which hasn't caught up, then edits the old one.
		await tabA.setItem('tabs-key', save(game('old', 1), game('new', 9, 1)))
		await tabB.setItem('tabs-key', save(game('old', 4, 2)))

		expect(scores(await tabA.getItem('tabs-key'))).toEqual({ old: 4, new: 9 })
	})

	it('writes straight through when nobody else saved', async () => {
		const tab = mapAndDateStorage<GamesSave>({ version: 1 })
		await tab.getItem('solo-key')
		await tab.setItem('solo-key', save(game('a', 1)))
		await tab.setItem('solo-key', save())
		expect(scores(await tab.getItem('solo-key'))).toEqual({})
	})

	it('stops saving once another tab has saved in a newer version', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {})
		const tab = mapAndDateStorage<GamesSave>({ version: 1 })
		await tab.setItem('newer-tab-key', save(game('a', 1)))
		const newerText = JSON.stringify({
			state: { games: { __type: 'Map', value: [] } },
			version: 2,
		})
		localStorage.setItem('newer-tab-key', newerText)

		await tab.setItem('newer-tab-key', save(game('a', 5)))
		expect(localStorage.getItem('newer-tab-key')).toBe(newerText)
		expect(useSaveStatus.getState().newer.has('newer-tab-key')).toBe(true)
	})
})
