import { beforeEach, describe, expect, it } from 'vitest'
import { GIN } from '@/lib/round-games'
import { computeGinStats } from '@/stores/gin-stats'
import {
	addGame,
	addPlayer,
	addRound,
	roundGameStore,
	summarizeGame,
} from '@/stores/round-game-store'

const store = roundGameStore(GIN)
const game = (id: string) => store.getState().games.get(id)!

/** A two-player game where each entry is [winner's seat, points]. */
const play = (names: [string, string], hands: [0 | 1, number][]) => {
	const id = addGame(GIN)
	for (const name of names) addPlayer(GIN, name, id)
	const seats = game(id).players
	for (const [seat, points] of hands) {
		addRound(GIN, { winnerId: seats[seat].id, points: { [seats[seat].id]: points } }, id)
	}
	return id
}

beforeEach(() => store.setState({ games: new Map() }))

describe('Gin Rummy landing page', () => {
	it('rematch seats the same players in the same colors', () => {
		const first = play(['Ann', 'Bob'], [])
		const table = game(first).players.map((p) => ({ ...p, colorIndex: p.colorIndex + 3 }))
		const id = addGame(GIN, table)
		expect(game(id).players.map((p) => [p.name, p.colorIndex])).toEqual([
			['Ann', 3],
			['Bob', 4],
		])
		expect(game(id).players[0].id).not.toBe(table[0].id)
	})

	it('a finished game shows its final tally, bonuses included', () => {
		const id = play(
			['Ann', 'Bob'],
			[
				[0, 60],
				[1, 20],
				[0, 45],
			],
		)
		const summary = summarizeGame(GIN, game(id))
		const [ann, bob] = summary.players
		expect(summary.winnerIds).toEqual([ann.id])
		// Ann: 105 + 2 boxes (50) + game (100). Bob: 20 + 1 box (25).
		expect(ann.score).toBe(255)
		expect(bob.score).toBe(45)
	})

	it('a game in progress shows hand totals and how far along it is', () => {
		const fresh = summarizeGame(GIN, game(play(['Ann', 'Bob'], [])))
		expect(fresh.progress).toBe('Not started')
		const going = summarizeGame(GIN, game(play(['Ann', 'Bob'], [[1, 30]])))
		expect(going.players.map((p) => p.score)).toEqual([0, 30])
		expect(going.progress).toBe('Hand 1 played')
	})

	it('counts shutouts and the busiest rivalry', () => {
		play(['Ann', 'Bob'], [[0, 100]]) // shutout for Ann
		play(
			['bob', 'ann'],
			[
				[0, 50],
				[1, 10],
				[0, 60],
			],
		)
		play(['Ann', 'Bob'], [[1, 40]]) // still going
		play(['Cy', 'Dee'], [[0, 120]])

		expect(computeGinStats(store.getState().games.values())).toEqual({
			shutouts: 2,
			// Names as last spelled in a finished game.
			rivalry: { names: ['ann', 'bob'], wins: [1, 1] },
		})
	})

	it('has no rivalry before any game is finished', () => {
		play(['Ann', 'Bob'], [[0, 20]])
		expect(computeGinStats(store.getState().games.values()).rivalry).toBeNull()
	})
})
