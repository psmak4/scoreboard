import { beforeEach, describe, expect, it } from 'vitest'
import {
	addGame,
	addPeg,
	addPlayer,
	deletePeg,
	editPeg,
	findSkunkings,
	getWinner,
	skunkLevel,
	summarizeGame,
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

	it('refuses counts no hand can make', () => {
		const id = addGame()
		addPlayer('Ann', id)
		const ann = game(id).players[0].id
		expect(() => addPeg(ann, 19, id)).toThrow('slang for a zero')
		for (const points of [25, 26, 27]) {
			expect(() => addPeg(ann, points, id)).toThrow(`No hand counts ${points}`)
		}
		addPeg(ann, 24, id)
		addPeg(ann, 28, id)
		addPeg(ann, 29, id)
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

	it('seats the same table for a rematch, with fresh ids and no pegs', () => {
		const first = addGame()
		addPlayer('Ann', first)
		addPlayer('Bob', first)
		const rematch = addGame(game(first).players)
		expect(game(rematch).players.map((p) => [p.name, p.colorIndex])).toEqual([
			['Ann', 0],
			['Bob', 1],
		])
		expect(game(rematch).players[0].id).not.toBe(game(first).players[0].id)
		expect(game(rematch).pegs).toEqual([])
	})

	it('summarizes a game for the landing page', () => {
		const id = addGame()
		expect(summarizeGame(game(id))).toMatchObject({ progress: 'Not started', winnerIds: [] })
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		const [ann, bob] = game(id).players
		addPeg(ann.id, 21, id)
		addPeg(bob.id, 8, id)
		expect(summarizeGame(game(id)).progress).toBe('Pegging · 100 to go')
		for (let i = 0; i < 4; i++) addPeg(ann.id, 29, id)
		const done = summarizeGame(game(id))
		expect(done.winnerIds).toEqual([ann.id])
		expect(done.players.map((p) => p.score)).toEqual([121, 8])
	})

	it('finds skunks and double skunks in finished games only', () => {
		const play = (names: string[], totals: number[]) => {
			const id = addGame()
			names.forEach((name) => addPlayer(name, id))
			// Whoever reaches 121 ends the game, so they peg last.
			const order = game(id)
				.players.map((p, i) => ({ p, total: totals[i] }))
				.sort((a, b) => a.total - b.total)
			order.forEach(({ p, total }) => {
				let left = total
				while (left > 0) {
					const points = Math.min(left, 29)
					addPeg(p.id, points, id)
					left -= points
				}
			})
			return id
		}
		play(['Ann', 'Bob', 'Cy'], [50, 95, 121])
		play(['Ann', 'Bob'], [121, 80])
		play(['Ann', 'Bob'], [40, 20])
		const skunks = findSkunkings(useCribbageStore.getState().games.values()).map((s) => [
			s.winner.name,
			s.loser.name,
			s.level,
			s.total,
		])
		// Bob (95) made it past the skunk line, and the unfinished game doesn't count.
		expect(skunks).toHaveLength(2)
		expect(skunks).toEqual(
			expect.arrayContaining([
				['Ann', 'Bob', 'skunk', 80],
				['Cy', 'Ann', 'double', 50],
			]),
		)
	})
})
