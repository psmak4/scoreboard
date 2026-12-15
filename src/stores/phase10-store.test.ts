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

/** A game where Ann and Bob both make phase 10 in round 10 with `annLast` and `bobLast` points. */
const finishedGame = (annLast: number, bobLast: number) => {
	const id = addGame()
	addPlayer('Ann', id)
	addPlayer('Bob', id)
	for (let i = 0; i < 9; i++) addRound([made(5), made(5)], id)
	addRound([made(annLast), made(bobLast)], id)
	return id
}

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
		expect(() => addRound([missed(505)], id)).toThrow('between 0 and 500')
	})

	it('gives the win to the lowest finisher', () => {
		const id = finishedGame(0, 10)
		const outcome = getOutcome(game(id))
		expect(outcome.status === 'won' && outcome.winner.name).toBe('Ann')
		expect(() => addRound([made(0), made(0)], id)).toThrow('already over')
	})

	it('settles a tie with a replay and clears it when the rounds change', () => {
		const id = finishedGame(5, 5)
		expect(getOutcome(game(id)).status).toBe('tied')
		expect(() => setTiebreakWinner('nobody', id)).toThrow('Only a player tied')
		const bob = game(id).players[1]
		setTiebreakWinner(bob.id, id)
		const outcome = getOutcome(game(id))
		expect(outcome.status === 'won' && outcome.viaTiebreak && outcome.winner.name).toBe('Bob')

		editRound(10, [made(0), made(5)], id)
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

		addRound([made(40), missed(5)], id)
		const summary = summarizeGame(game(id))
		expect(summary.progress).toBe('Round 1 played')
		// Ann is ahead on phase despite more points.
		expect(summary.players.map((p) => [p.name, p.rank, p.score, p.note])).toEqual([
			['Ann', 1, 40, 'Phase 2'],
			['Bob', 2, 5, 'Phase 1'],
		])
	})

	it('names the winner and keeps a tie open until the replay', () => {
		const won = summarizeGame(game(finishedGame(5, 20)))
		expect(won.winnerIds).toEqual([won.players[0].id])
		expect(won.players[0]).toMatchObject({ name: 'Ann', note: 'Made 10' })

		const tiedId = finishedGame(10, 10)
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
		finishedGame(30, 40) // Ann wins with 75 in 10 hands
		finishedGame(20, 0) // Bob wins with 45
		const { fastest, lowestWin } = phase10Records(usePhase10Store.getState().games.values())
		expect(fastest).toMatchObject({ name: 'Ann', value: 10 })
		expect(lowestWin).toMatchObject({ name: 'Bob', value: 45 })
	})
})
