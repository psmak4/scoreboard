import { beforeEach, describe, expect, it } from 'vitest'
import {
	addGame,
	addPlayer,
	addTurn,
	deletePlayer,
	deleteTurn,
	editTurn,
	getRecords,
	nextPlayer,
	setRules,
	summarizeGame,
	tallyGame,
	useFarkleStore,
	type FarkleGame,
} from '@/stores/farkle-store'

const game = (id: string) => useFarkleStore.getState().games.get(id)!
const totals = (g: FarkleGame) => g.players.map((p) => tallyGame(g).byPlayer.get(p.id)!.total)
const idOf = (id: string, name: string) => game(id).players.find((p) => p.name === name)!.id

/** Logs turns in seat order, starting from whoever is up. */
const play = (id: string, ...points: number[]) => {
	for (const p of points) addTurn(nextPlayer(game(id))!.id, p, id)
}

const newTable = (...names: string[]) => {
	const id = addGame()
	for (const name of names) addPlayer(name, id)
	return id
}

beforeEach(() => {
	useFarkleStore.setState({ games: new Map() })
})

describe('Farkle store', () => {
	it('starts with standard rules: to 10,000, 500 to get on the board, no penalty', () => {
		const g = game(addGame())
		expect(g.targetScore).toBe(10000)
		expect(g.minToBoard).toBe(500)
		expect(g.farklePenalty).toBe(0)
	})

	it('adds banked turns, scores Farkles as 0 and passes the dice in seat order', () => {
		const id = newTable('Ann', 'Bob', 'Cy')
		expect(nextPlayer(game(id))?.name).toBe('Ann')
		play(id, 500, 0, 1000)
		expect(nextPlayer(game(id))?.name).toBe('Ann')
		play(id, 350)
		expect(totals(game(id))).toEqual([850, 0, 1000])
		expect(tallyGame(game(id)).byPlayer.get(idOf(id, 'Bob'))!.farkles).toBe(1)
		expect(nextPlayer(game(id))?.name).toBe('Bob')
	})

	it('needs the minimum in one turn to get on the board, unless it is off', () => {
		const id = newTable('Ann', 'Bob')
		const ann = idOf(id, 'Ann')
		expect(() => addTurn(ann, 300, id)).toThrow('500 in one turn')
		addTurn(ann, 500, id)
		addTurn(idOf(id, 'Bob'), 0, id)
		addTurn(ann, 50, id) // on the board now, so any amount counts
		expect(totals(game(id))).toEqual([550, 0])

		setRules({ targetScore: 10000, minToBoard: 0, farklePenalty: 0 }, id)
		addTurn(idOf(id, 'Bob'), 100, id)
		expect(totals(game(id))).toEqual([550, 100])
	})

	it('only takes points in steps of 50', () => {
		const id = newTable('Ann')
		expect(() => addTurn(idOf(id, 'Ann'), 525, id)).toThrow('steps of 50')
		expect(() => addTurn(idOf(id, 'Ann'), -50, id)).toThrow()
	})

	it('takes the penalty off on every third Farkle in a row when it is on', () => {
		const id = newTable('Ann')
		const ann = idOf(id, 'Ann')
		setRules({ targetScore: 10000, minToBoard: 0, farklePenalty: 1000 }, id)
		addTurn(ann, 2000, id)
		addTurn(ann, 0, id)
		addTurn(ann, 0, id)
		addTurn(ann, 300, id) // a bank breaks the streak
		addTurn(ann, 0, id)
		addTurn(ann, 0, id)
		expect(totals(game(id))).toEqual([2300])
		addTurn(ann, 0, id)
		expect(totals(game(id))).toEqual([1300])
		const tally = tallyGame(game(id))
		expect(tally.turns.at(-1)?.penalty).toBe(1000)
		expect(tally.byPlayer.get(ann)!.streak).toBe(0)
		// The streak starts over after a penalty.
		addTurn(ann, 0, id)
		addTurn(ann, 0, id)
		expect(totals(game(id))).toEqual([1300])
		addTurn(ann, 0, id)
		expect(totals(game(id))).toEqual([300])
	})

	it('gives everyone else one final turn after someone reaches the target', () => {
		const id = newTable('Ann', 'Bob', 'Cy')
		setRules({ targetScore: 2000, minToBoard: 0, farklePenalty: 0 }, id)
		play(id, 1000, 1000, 500)
		play(id, 1500, 500) // Ann hits 2,500 and sets off the final round
		let tally = tallyGame(game(id))
		expect(tally.triggeredBy?.name).toBe('Ann')
		expect(tally.finalTurnsLeft.map((p) => p.name)).toEqual(['Cy'])
		expect(summarizeGame(game(id)).progress).toBe('Final round · Ann hit 2,000')
		expect(() => addTurn(idOf(id, 'Ann'), 100, id)).toThrow('final turn')
		expect(() => addPlayer('Dee', id)).toThrow('final round')
		play(id, 2500) // Cy passes Ann on the last turn
		tally = tallyGame(game(id))
		expect(tally.isOver).toBe(true)
		expect(tally.winners.map((p) => p.name)).toEqual(['Cy'])
		expect(nextPlayer(game(id))).toBeNull()
		expect(() => addTurn(idOf(id, 'Ann'), 100, id)).toThrow('already over')
		expect(summarizeGame(game(id)).winnerIds).toEqual([idOf(id, 'Cy')])
	})

	it('shares the win on a tie after the final round', () => {
		const id = newTable('Ann', 'Bob')
		setRules({ targetScore: 1000, minToBoard: 0, farklePenalty: 0 }, id)
		play(id, 1000, 1000)
		expect(tallyGame(game(id)).winners.map((p) => p.name)).toEqual(['Ann', 'Bob'])
	})

	it('recounts everything when a turn is edited or deleted', () => {
		const id = newTable('Ann', 'Bob')
		setRules({ targetScore: 2000, minToBoard: 500, farklePenalty: 0 }, id)
		play(id, 2000, 600)
		expect(tallyGame(game(id)).isOver).toBe(true)

		const [first, second] = game(id).turns
		editTurn(first.id, 0, id)
		expect(tallyGame(game(id)).triggeredBy).toBeNull()
		expect(totals(game(id))).toEqual([0, 600])
		// Bob's first turn has to make the minimum.
		expect(() => editTurn(second.id, 300, id)).toThrow('get on the board')

		deleteTurn(second.id, id)
		expect(totals(game(id))).toEqual([0, 0])
		expect(nextPlayer(game(id))?.name).toBe('Bob')
	})

	it('drops a removed player’s turns and remembers house rules for the next game', () => {
		const id = newTable('Ann', 'Bob')
		play(id, 500, 700)
		deletePlayer(idOf(id, 'Bob'), id)
		expect(game(id).turns).toHaveLength(1)
		setRules({ targetScore: 5000, minToBoard: 0, farklePenalty: 1000 }, id)

		const next = game(addGame())
		expect(next.targetScore).toBe(5000)
		expect(next.minToBoard).toBe(0)
		expect(next.farklePenalty).toBe(1000)
	})

	it('checks house rules', () => {
		const id = addGame()
		expect(() => setRules({ targetScore: 0, minToBoard: 0, farklePenalty: 0 }, id)).toThrow()
		expect(() =>
			setRules({ targetScore: 10000, minToBoard: 75, farklePenalty: 0 }, id),
		).toThrow()
		expect(() =>
			setRules({ targetScore: 10000, minToBoard: 0, farklePenalty: -1000 }, id),
		).toThrow()
	})

	it('finds the best turn and counts Farkles for the Hall of fame', () => {
		const id = newTable('Ann', 'Bob')
		play(id, 500, 0, 3000, 0)
		const other = newTable('Cy')
		play(other, 3000)
		expect(getRecords(useFarkleStore.getState().games.values())).toEqual({
			bestTurn: { name: 'Ann', colorIndex: 0, points: 3000 },
			farkles: 2,
		})
	})
})
