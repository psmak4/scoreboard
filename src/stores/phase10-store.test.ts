import { beforeEach, describe, expect, it } from 'vitest'
import {
	addGame,
	addPlayer,
	addRound,
	currentPhase,
	deleteRound,
	editRound,
	getOutcome,
	phase10Records,
	rankPlayers,
	setTiebreakWinner,
	summarizeGame,
	usePhase10Store,
} from '@/stores/phase10-store'

const game = (id: string) => usePhase10Store.getState().games.get(id)!
const made = (points: number) => ({ points, completed: true })
const missed = (points: number) => ({ points, completed: false })

/**
 * A game where Ann and Bob both make phase 10 in round 10 with `annLast` and
 * `bobLast` points. Over the first nine rounds they take turns going out, Ann
 * first, and pick up `before` points each (45 unless given).
 */
const finishedGame = (
	annLast: number,
	bobLast: number,
	before: { ann?: number; bob?: number } = {},
) => {
	const id = addGame()
	addPlayer('Ann', id)
	addPlayer('Bob', id)
	// Ann scores in the 4 rounds Bob goes out, Bob in the 5 Ann goes out.
	const ann = spread(before.ann ?? 45, 4)
	const bob = spread(before.bob ?? 45, 5)
	for (let i = 0; i < 9; i++) {
		const annOut = i % 2 === 0
		addRound(annOut ? [made(0), made(bob[i / 2])] : [made(ann[(i - 1) / 2]), made(0)], id)
	}
	addRound([made(annLast), made(bobLast)], id)
	return id
}

/** Splits `total` over `rounds` hands of at least 5 each. */
const spread = (total: number, rounds: number) => [
	total - 5 * (rounds - 1),
	...Array<number>(rounds - 1).fill(5),
]

beforeEach(() => {
	usePhase10Store.setState({ games: new Map() })
})

describe('Phase 10 store', () => {
	it('tracks phases and ranks by phase, then points', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		addRound([made(0), missed(50)], id)
		expect(currentPhase(game(id).players[0])).toBe(2)
		expect(currentPhase(game(id).players[1])).toBe(1)
		expect(rankPlayers(game(id)).map((r) => [r.player.name, r.rank])).toEqual([
			['Ann', 1],
			['Bob', 2],
		])
		expect(getOutcome(game(id))).toEqual({ status: 'playing' })
	})

	it('only takes points in fives up to 500', () => {
		const id = addGame()
		addPlayer('Ann', id)
		expect(() => addRound([missed(7)], id)).toThrow('Points come in fives')
		expect(() => addRound([missed(235)], id)).toThrow('between 0 and 230')
	})

	it('has exactly one player go out each round, having made their phase', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		addPlayer('Cy', id)
		expect(() => addRound([made(5), missed(10), missed(20)], id)).toThrow(
			'ends when someone goes out',
		)
		expect(() => addRound([made(0), made(0), missed(20)], id)).toThrow('Only one player')
		expect(() => addRound([missed(0), made(10), missed(20)], id)).toThrow(
			'must have made their phase',
		)
		addRound([made(0), made(10), missed(20)], id)
		// A player who sat a round out doesn't count.
		expect(() => editRound(1, [made(5), null, missed(20)], id)).toThrow(
			'ends when someone goes out',
		)
		editRound(1, [made(0), null, missed(20)], id)
	})

	it('gives the win to the lowest finisher', () => {
		const id = finishedGame(0, 10)
		const outcome = getOutcome(game(id))
		expect(outcome.status === 'won' && outcome.winner.name).toBe('Ann')
		expect(() => addRound([made(0), made(0)], id)).toThrow('already over')
	})

	it('settles a tie with a replay and clears it when the rounds change', () => {
		const id = finishedGame(0, 5, { ann: 50 })
		expect(getOutcome(game(id)).status).toBe('tied')
		expect(() => setTiebreakWinner('nobody', id)).toThrow('Only a player tied')
		const bob = game(id).players[1]
		setTiebreakWinner(bob.id, id)
		const outcome = getOutcome(game(id))
		expect(outcome.status === 'won' && outcome.viaTiebreak && outcome.winner.name).toBe('Bob')

		editRound(10, [made(0), made(10)], id)
		expect(game(id).tiebreakWinnerId).toBeNull()
	})

	it('refuses edits that would end the game before later rounds', () => {
		const id = addGame()
		addPlayer('Ann', id)
		for (let i = 0; i < 9; i++) addRound([made(0)], id)
		addRound([missed(0)], id)
		addRound([made(0)], id)
		expect(() => editRound(10, [made(0)], id)).toThrow('which would have ended the game')
		deleteRound(11, id)
		expect(game(id).rounds).toBe(10)
	})
})

describe('Phase 10 landing page', () => {
	it('summarizes standings by phase, then points', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		expect(summarizeGame(game(id))).toMatchObject({ progress: 'Not started', winnerIds: [] })

		addPlayer('Cy', id)
		addRound([made(40), missed(5), made(0)], id)
		const summary = summarizeGame(game(id))
		expect(summary.progress).toBe('Round 1 played')
		// Ann is ahead of Bob on phase despite more points.
		expect(summary.players.map((p) => [p.name, p.rank, p.score, p.note])).toEqual([
			['Cy', 1, 0, 'Phase 2'],
			['Ann', 2, 40, 'Phase 2'],
			['Bob', 3, 5, 'Phase 1'],
		])
	})

	it('names the winner and keeps a tie open until the replay', () => {
		const won = summarizeGame(game(finishedGame(0, 15)))
		expect(won.winnerIds).toEqual([won.players[0].id])
		expect(won.players[0]).toMatchObject({ name: 'Ann', note: 'Made 10' })

		const tiedId = finishedGame(0, 5, { ann: 50 })
		expect(summarizeGame(game(tiedId))).toMatchObject({
			progress: 'Tied at phase 10',
			winnerIds: [],
		})
	})

	it('reseats a table for a rematch', () => {
		const id = addGame([
			{ name: 'Ann', colorIndex: 3 },
			{ name: 'Bob', colorIndex: 0 },
		])
		expect(game(id).players).toMatchObject([
			{ name: 'Ann', colorIndex: 3, results: [] },
			{ name: 'Bob', colorIndex: 0, results: [] },
		])
	})

	it('keeps records for the fastest finish and lowest winning score', () => {
		expect(phase10Records(usePhase10Store.getState().games.values())).toEqual({
			fastest: null,
			lowestWin: null,
		})
		finishedGame(0, 40, { ann: 75 }) // Ann wins with 75 in 10 hands
		finishedGame(20, 0) // Bob wins with 45
		const { fastest, lowestWin } = phase10Records(usePhase10Store.getState().games.values())
		expect(fastest).toMatchObject({ name: 'Ann', value: 10 })
		expect(lowestWin).toMatchObject({ name: 'Bob', value: 45 })
	})
})
