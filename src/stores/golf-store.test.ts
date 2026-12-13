import { beforeEach, describe, expect, it } from 'vitest'
import {
	addGame,
	addHole,
	addPlayer,
	deleteHole,
	editHole,
	getWinners,
	isGameOver,
	setHoleCount,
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
})
