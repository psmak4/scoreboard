import { beforeEach, describe, expect, it } from 'vitest'
import { roundGameRecords } from '@/components/round-game/records'
import { SKIPBO, configFor, scoreRound } from '@/lib/round-games'
import {
	addGame,
	addPlayer,
	addRound,
	canAddPlayer,
	editRound,
	getWinners,
	isTiedAtTarget,
	lastSetup,
	roundGameStore,
	scorePlayers,
	setGoal,
	setMode,
	summarizeGame,
} from '@/stores/round-game-store'

const store = roundGameStore(SKIPBO)
const game = (id: string) => store.getState().games.get(id)!

/** A game with Ann, Bob and Cy seated; returns its id and their player ids. */
const table = (mode?: 'hands') => {
	const id = addGame(SKIPBO, [], mode ? { goal: 3, mode } : undefined)
	for (const name of ['Ann', 'Bob', 'Cy']) addPlayer(SKIPBO, name, id)
	const [a, b, c] = game(id).players.map((p) => p.id)
	return { id, a, b, c }
}

beforeEach(() => store.setState({ games: new Map() }))

describe('Skip-Bo scoring', () => {
	it('gives the winner 25 plus 5 per card left in the other stockpiles', () => {
		expect(scoreRound(SKIPBO, { winnerId: 'a', points: { b: 7, c: 12 } })).toEqual({
			a: 25 + 5 * 19,
			b: 0,
			c: 0,
		})
	})

	it('still gives 25 when everyone else is out too', () => {
		expect(scoreRound(SKIPBO, { winnerId: 'a', points: { b: 0 } })).toEqual({ a: 25, b: 0 })
	})

	it('counts one hand won per hand in hands-won mode', () => {
		const hands = configFor(SKIPBO, 'hands')
		expect(hands.entry).toBe('tally')
		expect(hands.goal.default).toBe(3)
		expect(scoreRound(hands, { winnerId: 'b', points: { a: 0, b: 0, c: 0 } })).toEqual({
			a: 0,
			b: 1,
			c: 0,
		})
	})

	it('leaves games without a hands mode alone', () => {
		const uno = configFor({ ...SKIPBO, handsMode: undefined }, 'hands')
		expect(uno.entry).toBe('stockpile')
	})
})

describe('Skip-Bo games', () => {
	it('starts in points, to 500', () => {
		const { id } = table()
		expect(game(id).goal).toBe(500)
		expect(game(id).mode).toBeUndefined()
	})

	it('stores the winner without a stockpile count and totals the hands', () => {
		const { id, a, b, c } = table()
		addRound(SKIPBO, { winnerId: a, points: { [a]: 9, [b]: 10, [c]: 4 } }, id)
		expect(game(id).rounds[0].points).toEqual({ [b]: 10, [c]: 4 })
		addRound(SKIPBO, { winnerId: b, points: { [a]: 3, [c]: 1 } }, id)

		const totals = Object.fromEntries(
			scorePlayers(SKIPBO, game(id)).map((p) => [p.id, p.total]),
		)
		expect(totals).toEqual({ [a]: 95, [b]: 45, [c]: 0 })
	})

	it('ends once someone reaches the target with the outright lead', () => {
		const { id, a, b, c } = table()
		setGoal(SKIPBO, 100, id)
		addRound(SKIPBO, { winnerId: a, points: { [b]: 10, [c]: 5 } }, id) // 100
		expect(getWinners(SKIPBO, game(id)).map((p) => p.id)).toEqual([a])
		expect(canAddPlayer(SKIPBO, game(id))).toBe(false)
		expect(() => addRound(SKIPBO, { winnerId: b, points: { [a]: 1, [c]: 1 } }, id)).toThrow(
			/already over/,
		)
	})

	it('keeps playing on a tied lead at the target', () => {
		const { id, a, b, c } = table()
		setGoal(SKIPBO, 40, id)
		// Lower the target after the fact so both end up on 40 at once.
		addRound(SKIPBO, { winnerId: a, points: { [b]: 2, [c]: 1 } }, id)
		expect(getWinners(SKIPBO, game(id)).map((p) => p.id)).toEqual([a])
		setGoal(SKIPBO, 100, id)
		addRound(SKIPBO, { winnerId: b, points: { [a]: 2, [c]: 1 } }, id)
		setGoal(SKIPBO, 40, id)

		expect(isTiedAtTarget(SKIPBO, game(id))).toBe(true)
		expect(getWinners(SKIPBO, game(id))).toEqual([])
		expect(summarizeGame(SKIPBO, game(id)).progress).toBe('Tied after hand 2')
	})

	it('rejects counts out of range and a missing winner', () => {
		const { id, a, b } = table()
		expect(() => addRound(SKIPBO, { winnerId: '', points: {} }, id)).toThrow(
			/emptied their stockpile/,
		)
		expect(() => addRound(SKIPBO, { winnerId: b, points: { [a]: 61 } }, id)).toThrow(
			/between 0 and 60/,
		)
		// Nobody but the winner has emptied their stockpile.
		expect(() => addRound(SKIPBO, { winnerId: b, points: { [a]: 0 } }, id)).toThrow(
			/still has cards in their stockpile/,
		)
	})
})

describe('Skip-Bo hands-won games', () => {
	it('counts hands and ends when someone wins the set number', () => {
		const { id, a, b } = table('hands')
		expect(game(id).mode).toBe('hands')
		addRound(SKIPBO, { winnerId: a, points: {} }, id)
		addRound(SKIPBO, { winnerId: b, points: {} }, id)
		addRound(SKIPBO, { winnerId: a, points: {} }, id)
		expect(getWinners(SKIPBO, game(id))).toEqual([])
		addRound(SKIPBO, { winnerId: a, points: {} }, id)

		const winners = getWinners(SKIPBO, game(id))
		expect(winners.map((p) => [p.id, p.total])).toEqual([[a, 3]])
		expect(summarizeGame(SKIPBO, game(id)).players.map((p) => p.score)).toEqual([3, 1, 0])
	})

	it('keeps everyone dealt in with no counts to enter', () => {
		const { id, a, b, c } = table('hands')
		addRound(SKIPBO, { winnerId: c, points: { [a]: 12 } }, id)
		expect(game(id).rounds[0].points).toEqual({ [a]: 0, [b]: 0, [c]: 0 })
	})

	it('fixes who won a hand', () => {
		const { id, a, b } = table('hands')
		addRound(SKIPBO, { winnerId: a, points: {} }, id)
		editRound(SKIPBO, 1, { winnerId: b, points: {} }, id)
		expect(scorePlayers(SKIPBO, game(id)).map((p) => p.total)).toEqual([0, 1, 0])
	})

	it('switches modes only before the first hand, resetting the goal', () => {
		const { id, a, b, c } = table()
		setMode(SKIPBO, 'hands', id)
		expect(game(id)).toMatchObject({ mode: 'hands', goal: 3 })
		expect(() => setGoal(SKIPBO, 60, id)).toThrow(/1 to 50/)
		setGoal(SKIPBO, 5, id)
		setMode(SKIPBO, 'points', id)
		expect(game(id).mode).toBeUndefined()
		expect(game(id).goal).toBe(500)

		addRound(SKIPBO, { winnerId: a, points: { [b]: 1, [c]: 1 } }, id)
		expect(() => setMode(SKIPBO, 'hands', id)).toThrow(/before the first hand/)
	})

	it('leaves hands-won games out of the biggest-hand record', () => {
		const pts = table()
		addRound(SKIPBO, { winnerId: pts.a, points: { [pts.b]: 2, [pts.c]: 1 } }, pts.id) // 40
		const hands = table('hands')
		addRound(SKIPBO, { winnerId: hands.b, points: {} }, hands.id)

		const records = roundGameRecords(SKIPBO, store.getState().games.values())
		expect(records.find((r) => r.label === 'Hands played')?.value).toBe(2)
		const biggest = records.find((r) => r.label === 'Biggest hand')
		expect(biggest).toBeDefined()
	})
})

describe('New Skip-Bo games', () => {
	it('play the same way as the newest saved game', () => {
		expect(lastSetup(SKIPBO, [])).toBeUndefined()
		const first = addGame(SKIPBO, [], { mode: 'hands', goal: 5 })
		const setup = lastSetup(SKIPBO, store.getState().games.values())
		expect(setup).toEqual({ mode: 'hands', goal: 5 })

		const next = addGame(SKIPBO, game(first).players, setup)
		expect(game(next)).toMatchObject({ mode: 'hands', goal: 5 })
	})

	it('fall back to the default goal when the carried one does not fit', () => {
		const id = addGame(SKIPBO, [], { goal: 9999 })
		expect(game(id).goal).toBe(500)
	})

	it('only carry a setup for games that have more than one way to score', () => {
		expect(lastSetup({ ...SKIPBO, handsMode: undefined }, [])).toBeUndefined()
	})
})
