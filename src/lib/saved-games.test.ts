import { describe, expect, it, vi } from 'vitest'
import type { GameSummary } from '@/lib/game-summary'
import { combineSavedGames, savedGames, summarizeAll } from '@/lib/saved-games'

type Game = { id: string; createdAt: Date; updatedAt: Date; broken?: boolean }

const summarize = (game: Game): GameSummary => {
	if (game.broken) throw new Error('bad save')
	return {
		id: game.id,
		createdAt: game.createdAt,
		updatedAt: game.updatedAt,
		players: [],
		winnerIds: [],
		progress: '',
	}
}

const fakeStore = (games: Map<string, Game>) => {
	let state = { games }
	const listeners = new Set<() => void>()
	return {
		getState: () => state,
		subscribe: (l: () => void) => (listeners.add(l), () => listeners.delete(l)),
		set: (next: Map<string, Game>) => {
			state = { games: next }
			listeners.forEach((l) => l())
		},
	}
}

const game = (id: string, day: number, broken = false, playedDay = day): Game => ({
	id,
	createdAt: new Date(2026, 11, day),
	updatedAt: new Date(2026, 11, playedDay),
	broken,
})

describe('summarizeAll', () => {
	it('sorts newest first and skips games that cannot be read', () => {
		vi.spyOn(console, 'error').mockImplementation(() => {})
		const ids = summarizeAll([game('a', 1), game('b', 3), game('c', 2, true)], summarize).map(
			(s) => s.id,
		)
		expect(ids).toEqual(['b', 'a'])
	})

	it('puts the game played last first, even if it was started earlier', () => {
		const ids = summarizeAll([game('old', 1, false, 9), game('new', 5)], summarize).map(
			(s) => s.id,
		)
		expect(ids).toEqual(['old', 'new'])
	})

	it('skips a game with no real dates instead of breaking the sort', () => {
		vi.spyOn(console, 'error').mockImplementation(() => {})
		const undated = { id: 'x', createdAt: undefined, updatedAt: undefined } as unknown as Game
		const bad = { ...game('y', 2), updatedAt: new Date('nope') }
		const ids = summarizeAll([game('a', 1), undated, bad], summarize).map((s) => s.id)
		expect(ids).toEqual(['a'])
	})
})

describe('savedGames', () => {
	it('keeps the same summaries until the games change', () => {
		const store = fakeStore(new Map([['a', game('a', 1)]]))
		const saved = savedGames(store, summarize)
		const first = saved.getSummaries()
		expect(saved.getSummaries()).toBe(first)
		store.set(new Map([['b', game('b', 2)]]))
		expect(saved.getSummaries()).not.toBe(first)
		expect(saved.getSummaries().map((s) => s.id)).toEqual(['b'])
	})

	it('combines several games into one snapshot that only changes when one does', () => {
		const one = fakeStore(new Map([['a', game('a', 1)]]))
		const two = fakeStore(new Map())
		const all = combineSavedGames([savedGames(one, summarize), savedGames(two, summarize)])
		const listener = vi.fn()
		const unsubscribe = all.subscribe(listener)
		const first = all.getSnapshot()
		expect(all.getSnapshot()).toBe(first)
		two.set(new Map([['b', game('b', 2)]]))
		expect(listener).toHaveBeenCalledTimes(1)
		expect(all.getSnapshot()).not.toBe(first)
		expect(all.getSnapshot().map((list) => list.length)).toEqual([1, 1])
		unsubscribe()
	})
})
