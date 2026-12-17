import { beforeEach, describe, expect, it } from 'vitest'
import {
	addGame,
	addPlayer,
	addRound,
	maxHandPips,
	setPips,
	deletePlayer,
	deleteRound,
	doubleName,
	editRound,
	engineDouble,
	getRecords,
	getWinners,
	isGameOver,
	setSetup,
	summarizeGame,
	useMexicanTrainStore,
} from '@/stores/mexican-train-store'

const game = (id: string) => useMexicanTrainStore.getState().games.get(id)!

beforeEach(() => {
	useMexicanTrainStore.setState({ games: new Map() })
})

/** Adds `count` rounds where everyone scores `score`. */
const playRounds = (id: string, count: number, score = 5) => {
	for (let i = 0; i < count; i++)
		addRound(
			game(id).players.map(() => score),
			id,
		)
}

describe('Mexican Train store', () => {
	it('defaults to 13 rounds on a double-12 set, double-blank worth 0', () => {
		const id = addGame()
		expect(game(id)).toMatchObject({
			highestDouble: 12,
			roundCount: 13,
			doubleBlank: 0,
			roundsPlayed: 0,
		})
		expect(engineDouble(game(id), 1)).toBe(12)
		expect(engineDouble(game(id), 13)).toBe(0)
		expect(doubleName(12)).toBe('Double-12')
		expect(doubleName(0)).toBe('Double-blank')
	})

	it('totals the pips entered and the lowest total wins after the last round', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		addPlayer('Cy', id)
		playRounds(id, 12, 0)
		expect(isGameOver(game(id))).toBe(false)
		expect(getWinners(game(id))).toEqual([])
		addRound([0, 14, 37], id)
		expect(game(id).players.map((p) => p.total)).toEqual([0, 14, 37])
		expect(getWinners(game(id)).map((p) => p.name)).toEqual(['Ann'])
		expect(() => addRound([0, 0, 0], id)).toThrow('already over')
	})

	it('shares the win on a tie for lowest', () => {
		const id = addGame([], { highestDouble: 6, roundCount: 2, doubleBlank: 0 })
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		addPlayer('Cy', id)
		addRound([10, 0, 4], id)
		addRound([0, 10, 9], id)
		expect(getWinners(game(id)).map((p) => p.name)).toEqual(['Ann', 'Bob'])
	})

	it('checks pips and seats', () => {
		const id = addGame()
		addPlayer('Ann', id)
		// A double-12 set holds 1,092 pips, less the double-12 engine.
		expect(setPips(12)).toBe(1092)
		expect(maxHandPips(game(id), 1)).toBe(1068)
		expect(() => addRound([-1], id)).toThrow('between 0 and 1068')
		expect(() => addRound([1069], id)).toThrow('between 0 and 1068')
		expect(() => addRound([2.5], id)).toThrow('pips left for every player')
		expect(() => addRound([], id)).toThrow('pips left for every player')
		for (const name of ['B', 'C', 'D', 'E', 'F', 'G', 'H']) addPlayer(name, id)
		expect(() => addPlayer('Ivy', id)).toThrow('at most 8 players')
		deletePlayer(game(id).players[7].id, id)
		addRound([1, 2, 3, 4, 5, 6, 7], id)
		expect(() => addPlayer('Ivy', id)).toThrow('before the first round')
	})

	it('caps a hand at what the set holds', () => {
		const small = addGame([], { highestDouble: 6, roundCount: 7, doubleBlank: 0 })
		addPlayer('Ann', small)
		expect(setPips(6)).toBe(168)
		expect(() => addRound([200], small)).toThrow('between 0 and 156 pips')
		addRound([156], small)
		// Round 2 starts on the double-5, so one more pip-pair is in hand.
		expect(maxHandPips(game(small), 2)).toBe(158)

		const blank = addGame([], { highestDouble: 6, roundCount: 7, doubleBlank: 50 })
		expect(maxHandPips(game(blank), 1)).toBe(206)
	})

	it('keeps totals in step with edits and deletes, and later rounds move up a double', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addRound([5], id)
		addRound([6], id)
		addRound([7], id)
		editRound(1, [1], id)
		expect(game(id).players[0].total).toBe(14)
		deleteRound(2, id)
		expect(game(id).players[0]).toMatchObject({ scores: [1, 7], total: 8 })
		expect(game(id).roundsPlayed).toBe(2)
		expect(engineDouble(game(id), 2)).toBe(11)
		expect(() => editRound(3, [0], id)).toThrow("doesn't exist")
	})

	it('changes the setup within the rules', () => {
		const id = addGame()
		addPlayer('Ann', id)
		setSetup({ highestDouble: 9, roundCount: 10, doubleBlank: 50 }, id)
		expect(game(id)).toMatchObject({ highestDouble: 9, roundCount: 10, doubleBlank: 50 })
		expect(() => setSetup({ highestDouble: 9, roundCount: 11, doubleBlank: 0 }, id)).toThrow(
			'1 to 10 rounds',
		)
		expect(() => setSetup({ highestDouble: 10, roundCount: 5, doubleBlank: 0 }, id)).toThrow(
			'Pick a domino set',
		)
		expect(() => setSetup({ highestDouble: 9, roundCount: 5, doubleBlank: 25 }, id)).toThrow(
			'0 or 50',
		)
		playRounds(id, 3)
		expect(() => setSetup({ highestDouble: 12, roundCount: 13, doubleBlank: 0 }, id)).toThrow(
			'only change before the first round',
		)
		expect(() => setSetup({ highestDouble: 9, roundCount: 2, doubleBlank: 0 }, id)).toThrow(
			'3 rounds are already played',
		)
		// Ending early: cutting the game to the rounds played finishes it.
		setSetup({ highestDouble: 9, roundCount: 3, doubleBlank: 0 }, id)
		expect(isGameOver(game(id))).toBe(true)
	})

	it('summarizes a game for the landing page', () => {
		const id = addGame()
		expect(summarizeGame(game(id))).toMatchObject({
			progress: '13 rounds · Not started',
			winnerIds: [],
		})
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		setSetup({ highestDouble: 12, roundCount: 2, doubleBlank: 0 }, id)
		addRound([3, 7], id)
		expect(summarizeGame(game(id)).progress).toBe('1 of 2 rounds played')
		addRound([0, 4], id)
		const done = summarizeGame(game(id))
		expect(done.winnerIds).toEqual([game(id).players[0].id])
		expect(done.players.map((p) => p.score)).toEqual([3, 11])
	})

	it('seats the same table in a rematch, with fresh scores and the same setup', () => {
		const first = addGame()
		addPlayer('Ann', first)
		addPlayer('Bob', first)
		addRound([5, 2], first)
		const table = game(first).players
		const id = addGame(table, { highestDouble: 9, roundCount: 10, doubleBlank: 50 })
		expect(game(id)).toMatchObject({ highestDouble: 9, roundCount: 10, doubleBlank: 50 })
		expect(game(id).players.map((p) => [p.name, p.colorIndex, p.total])).toEqual([
			['Ann', 0, 0],
			['Bob', 1, 0],
		])
		expect(game(id).players[0].id).not.toBe(table[0].id)
	})

	it('finds who went out most, the biggest hand and rounds played', () => {
		expect(getRecords([])).toEqual({ mostOut: null, biggestHand: null, roundsPlayed: 0 })
		const first = addGame()
		addPlayer('Ann', first)
		addPlayer('Bob', first)
		addRound([0, 42], first)
		addRound([8, 0], first)
		const second = addGame()
		addPlayer('bob', second)
		addPlayer('Cy', second)
		addRound([0, 61], second)
		const records = getRecords(useMexicanTrainStore.getState().games.values())
		expect(records.roundsPlayed).toBe(3)
		expect(records.mostOut).toMatchObject({ name: 'bob', count: 2 })
		expect(records.biggestHand).toEqual({ name: 'Cy', colorIndex: 1, score: 61 })
	})
})
