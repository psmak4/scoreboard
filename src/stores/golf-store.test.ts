import { beforeEach, describe, expect, it } from 'vitest'
import {
	addGame,
	addHole,
	addPlayer,
	deleteHole,
	editHole,
	getRecords,
	getWinners,
	isGameOver,
	setHoleCount,
	summarizeGame,
	useGolfStore,
} from '@/stores/golf-store'

const game = (id: string) => useGolfStore.getState().games.get(id)!

beforeEach(() => {
	useGolfStore.setState({ games: new Map() })
})

describe('Golf store', () => {
	it('plays to the hole count and shares ties for lowest', () => {
		const id = addGame()
		expect(game(id).holeCount).toBe(9)
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		addPlayer('Cy', id)
		setHoleCount(2, id)
		addHole([3, 4, 9], id)
		expect(() => addPlayer('Dee', id)).toThrow('before the first hole')
		expect(isGameOver(game(id))).toBe(false)
		addHole([4, 3, -2], id)
		expect(getWinners(game(id)).map((p) => p.name)).toEqual(['Ann', 'Bob', 'Cy'])
		expect(() => addHole([0, 0, 0], id)).toThrow('already over')
	})

	it('keeps totals in step with edits and deletes', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addHole([5], id)
		addHole([6], id)
		editHole(1, [-1], id)
		expect(game(id).players[0].total).toBe(5)
		deleteHole(2, id)
		expect(game(id).players[0]).toMatchObject({ scores: [-1], total: -1 })
		expect(() => addHole([151], id)).toThrow('between -50 and 150')
	})

	it("won't shrink below the holes played", () => {
		const id = addGame()
		addPlayer('Ann', id)
		addHole([1], id)
		addHole([1], id)
		expect(() => setHoleCount(1, id)).toThrow('2 holes are already played')
		expect(() => setHoleCount(37, id)).toThrow('1 to 36')
	})

	it('summarizes a game for the landing page', () => {
		const id = addGame()
		expect(summarizeGame(game(id))).toMatchObject({
			progress: '9 holes · Not started',
			winnerIds: [],
		})
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		setHoleCount(2, id)
		addHole([3, 7], id)
		expect(summarizeGame(game(id)).progress).toBe('1 of 2 holes played')
		addHole([-2, 4], id)
		const done = summarizeGame(game(id))
		expect(done.winnerIds).toEqual([game(id).players[0].id])
		expect(done.players.map((p) => p.score)).toEqual([1, 11])
	})

	it('seats the same table in a rematch, with fresh scores', () => {
		const first = addGame()
		addPlayer('Ann', first)
		addPlayer('Bob', first)
		addHole([5, 2], first)
		const table = game(first).players
		const id = addGame(table, 18)
		expect(game(id).holeCount).toBe(18)
		expect(game(id).holesPlayed).toBe(0)
		expect(game(id).players.map((p) => [p.name, p.colorIndex, p.total])).toEqual([
			['Ann', 0, 0],
			['Bob', 1, 0],
		])
		expect(game(id).players[0].id).not.toBe(table[0].id)
	})

	it('finds the best single hole and counts holes across games', () => {
		expect(getRecords([])).toEqual({ bestHole: null, holesPlayed: 0 })
		const first = addGame()
		addPlayer('Ann', first)
		addPlayer('Bob', first)
		addHole([4, -2], first)
		addHole([-2, 6], first)
		const second = addGame()
		addPlayer('Cy', second)
		addHole([0], second)
		const records = getRecords(useGolfStore.getState().games.values())
		expect(records.holesPlayed).toBe(3)
		expect(records.bestHole).toEqual({ name: 'Bob', colorIndex: 1, score: -2 })
	})
})
