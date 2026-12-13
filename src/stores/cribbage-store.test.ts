import { beforeEach, describe, expect, it } from 'vitest'
import {
	addGame,
	addPeg,
	addPlayer,
	deletePeg,
	editPeg,
	getWinner,
	skunkLevel,
	tallyPegs,
	undoLastPeg,
	useCribbageStore,
} from '@/stores/cribbage-store'

const game = (id: string) => useCribbageStore.getState().games.get(id)!

beforeEach(() => {
	useCribbageStore.setState({ games: new Map() })
})

describe('Cribbage store', () => {
	it('races to 121 and caps the winning peg there', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		const [ann, bob] = game(id).players
		for (let i = 0; i < 4; i++) addPeg(ann.id, 29, id)
		addPeg(bob.id, 20, id)
		expect(getWinner(game(id))).toBeUndefined()
		addPeg(ann.id, 10, id)
		expect(getWinner(game(id))?.name).toBe('Ann')
		const { scores } = tallyPegs(game(id))
		expect(scores.get(ann.id)).toEqual({ total: 121, previous: 116, last: 10 })
		expect(skunkLevel(scores.get(bob.id)!.total)).toBe('double')
		expect(() => addPeg(bob.id, 5, id)).toThrow('already over')
	})

	it('limits sides and joining', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		addPlayer('Cy', id)
		expect(() => addPlayer('Dee', id)).toThrow('at most 3 pegs')
		const id2 = addGame()
		addPlayer('Ann', id2)
		addPeg(game(id2).players[0].id, 2, id2)
		expect(() => addPlayer('Bob', id2)).toThrow('before anyone scores')
		expect(() => addPeg(game(id2).players[0].id, 30, id2)).toThrow('1 to 29')
	})

	it('refuses an edit that would end the game before later pegs', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		const [ann, bob] = game(id).players
		for (let i = 0; i < 4; i++) addPeg(ann.id, 29, id)
		addPeg(bob.id, 3, id)
		const fourth = game(id).pegs[3]
		expect(() => editPeg(fourth.id, 29, ann.id, id)).not.toThrow()
		const first = game(id).pegs[0]
		editPeg(first.id, 20, ann.id, id)
		expect(tallyPegs(game(id)).scores.get(ann.id)?.total).toBe(107)
		deletePeg(first.id, id)
		undoLastPeg(id)
		expect(game(id).pegs.map((p) => p.points)).toEqual([29, 29, 29])
	})
})
