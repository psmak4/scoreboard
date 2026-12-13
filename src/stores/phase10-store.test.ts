import { beforeEach, describe, expect, it } from 'vitest'
import {
	addGame,
	addPlayer,
	addRound,
	currentPhase,
	deleteRound,
	editRound,
	getOutcome,
	rankPlayers,
	setTiebreakWinner,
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
