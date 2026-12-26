import { afterEach, describe, expect, it, vi } from 'vitest'
import { createGameStore, gameTimes, playAgainTable } from '@/lib/game-store'
import { addProfile, useRosterStore } from '@/stores/roster-store'

type TestGame = { id: string; createdAt: Date; updatedAt: Date; completedAt?: Date; done: boolean }

afterEach(() => {
	vi.useRealTimers()
})

const at = (iso: string) => vi.setSystemTime(new Date(iso))

describe('createGameStore timestamps', () => {
	it('stamps updatedAt on every save, and completedAt when the game is won', () => {
		vi.useFakeTimers()
		const store = createGameStore<TestGame>({
			name: 'test-timestamps-games',
			version: 1,
			isFinished: (game) => game.done,
			roundsPlayed: () => 0,
		})

		at('2026-12-01T19:00:00Z')
		const id = store.addGame({ done: false })
		const started = store.getGame(id)!
		expect(started.updatedAt).toEqual(started.createdAt)
		expect(started.completedAt).toBeUndefined()

		at('2026-12-05T20:00:00Z')
		store.updateGame(id, (g) => ({ ...g, done: true }))
		expect(store.getGame(id)!.updatedAt).toEqual(new Date('2026-12-05T20:00:00Z'))
		expect(store.getGame(id)!.completedAt).toEqual(new Date('2026-12-05T20:00:00Z'))
		expect(store.getGame(id)!.createdAt).toEqual(new Date('2026-12-01T19:00:00Z'))

		// Fixing a score after the win keeps when it was won.
		at('2026-12-06T09:00:00Z')
		store.updateGame(id, (g) => ({ ...g }))
		expect(store.getGame(id)!.completedAt).toEqual(new Date('2026-12-05T20:00:00Z'))
		expect(store.getGame(id)!.updatedAt).toEqual(new Date('2026-12-06T09:00:00Z'))

		// Undoing the win (say, deleting the last round) clears it.
		store.updateGame(id, (g) => ({ ...g, done: false }))
		expect(store.getGame(id)!.completedAt).toBeUndefined()
	})

	it('gives games saved before updatedAt existed their start time', () => {
		const createdAt = '2026-11-20T18:30:00.000Z'
		localStorage.setItem(
			'test-old-games',
			JSON.stringify({
				state: {
					games: { __type: 'Map', value: [['g1', { id: 'g1', createdAt, done: true }]] },
				},
				version: 1,
			}),
		)
		const store = createGameStore<TestGame>({
			name: 'test-old-games',
			version: 1,
			roundsPlayed: () => 0,
		})
		const game = store.getGame('g1')!
		expect(game.updatedAt).toEqual(new Date(createdAt))
		expect(gameTimes(game)).toEqual({ createdAt: game.createdAt, updatedAt: game.createdAt })
	})

	it('reads updatedAt and completedAt back as Dates', () => {
		const store = createGameStore<TestGame>({
			name: 'test-roundtrip-games',
			version: 1,
			isFinished: (game) => game.done,
			roundsPlayed: () => 0,
		})
		const id = store.addGame({ done: true })
		const raw = localStorage.getItem('test-roundtrip-games')!
		localStorage.setItem('test-roundtrip-copy', raw)
		const copy = createGameStore<TestGame>({
			name: 'test-roundtrip-copy',
			version: 1,
			roundsPlayed: () => 0,
		})
		const game = copy.getGame(id)!
		expect(game.updatedAt).toBeInstanceOf(Date)
		expect(game.completedAt).toBeInstanceOf(Date)
	})
})

describe('playAgainTable', () => {
	it('keeps seats, colors and saved players, under their current names', () => {
		useRosterStore.setState({ players: new Map(), groups: new Map() })
		const { id: profile } = addProfile({ name: 'Sam', colorIndex: 4 })
		expect(
			playAgainTable([
				{ name: 'Ann', colorIndex: 2 },
				{ name: 'Sammy', colorIndex: 1, profileId: profile },
			]),
		).toEqual([
			{ name: 'Ann', colorIndex: 2 },
			{ name: 'Sam', colorIndex: 4, profileId: profile },
		])
	})
})

describe('createGameStore and saves from other versions', () => {
	const saved = (version: number, games: unknown = { __type: 'Map', value: [] }) =>
		JSON.stringify({ state: { games }, version })

	it("leaves a newer version's save alone, even after a change here", async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {})
		const { useSaveStatus } = await import('@/lib/save-status')
		const newer = saved(3, {
			__type: 'Map',
			value: [['g1', { id: 'g1', createdAt: '2026-12-01T19:00:00.000Z', shape: 'new' }]],
		})
		localStorage.setItem('test-newer-games', newer)

		const store = createGameStore<TestGame>({
			name: 'test-newer-games',
			version: 2,
			roundsPlayed: () => 0,
		})
		expect(store.useStore.getState().games.size).toBe(0)
		expect(useSaveStatus.getState().newer.has('test-newer-games')).toBe(true)

		store.addGame({ done: false })
		expect(localStorage.getItem('test-newer-games')).toBe(newer)
	})

	it('keeps a copy of an older save before migrating it', () => {
		const old = saved(1)
		localStorage.setItem('test-older-games', old)
		createGameStore<TestGame>({
			name: 'test-older-games',
			version: 2,
			migrate: (state) => state as never,
			roundsPlayed: () => 0,
		})
		expect(localStorage.getItem('test-older-games:v1')).toBe(old)
		expect(JSON.parse(localStorage.getItem('test-older-games')!).version).toBe(2)
	})

	it('keeps a copy of a save that has no games list before starting over', () => {
		const odd = JSON.stringify({ state: { games: [] }, version: 1 })
		localStorage.setItem('test-odd-games', odd)
		const store = createGameStore<TestGame>({
			name: 'test-odd-games',
			version: 1,
			roundsPlayed: () => 0,
		})
		store.addGame({ done: false })
		expect(localStorage.getItem('test-odd-games:unreadable')).toBe(odd)
	})
})
