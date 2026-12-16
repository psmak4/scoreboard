import { beforeEach, describe, expect, it } from 'vitest'
import {
	addGame,
	playAgain,
	addPlayer,
	addRound,
	deleteGame,
	deletePlayer,
	deleteRound,
	editRound,
	getWinners,
	isTiedAtTarget,
	setTargetScore,
	summarizeGame,
	useNertzStore,
	scorePlayers,
} from '@/stores/nertz-store'

const game = (id: string) => useNertzStore.getState().games.get(id)!

beforeEach(() => {
	useNertzStore.setState({ games: new Map() })
})

describe('Nertz store', () => {
	it('adds and deletes games', () => {
		const id = addGame()
		expect(game(id)).toMatchObject({ rounds: 0, players: [], targetScore: 100 })
		expect(game(id).createdAt).toBeInstanceOf(Date)
		deleteGame(id)
		expect(useNertzStore.getState().games.size).toBe(0)
	})

	it('trims names, refuses blanks and duplicates, and gives each player a free color', () => {
		const id = addGame()
		addPlayer('  Ann ', id)
		expect(() => addPlayer('   ', id)).toThrow('Enter a name')
		expect(() => addPlayer('ann', id)).toThrow('Ann is already in this game')
		addPlayer('Bob', id)
		addPlayer('Cy', id)
		deletePlayer(game(id).players[1].id, id)
		addPlayer('Dee', id)
		expect(game(id).players.map((p) => [p.name, p.colorIndex])).toEqual([
			['Ann', 0],
			['Cy', 2],
			['Dee', 1],
		])
	})

	it('pads late joiners with nulls and keeps totals in step', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addRound([10], id)
		addPlayer('Bob', id)
		addRound([5, 7], id)
		expect(scorePlayers(game(id)).map((p) => [p.scores, p.total])).toEqual([
			[[10, 5], 15],
			[[null, 7], 7],
		])

		editRound(1, [20, null], id)
		expect(scorePlayers(game(id))[0].total).toBe(25)
		deleteRound(1, id)
		expect(game(id).rounds).toBe(1)
		expect(game(id).players.map((p) => p.scores)).toEqual([[5], [7]])
	})

	it('checks the score range', () => {
		const id = addGame()
		addPlayer('Ann', id)
		expect(() => addRound([53], id)).toThrow('between -26 and 52')
		expect(() => addRound([1.5], id)).toThrow('whole-number')
	})

	it('needs an outright leader at the target to end', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		setTargetScore(50, id)
		addRound([50, 50], id)
		expect(isTiedAtTarget(game(id))).toBe(true)
		expect(getWinners(game(id))).toEqual([])
		addRound([1, 0], id)
		expect(getWinners(game(id)).map((p) => p.name)).toEqual(['Ann'])
		expect(() => addRound([1, 1], id)).toThrow('already over')
		expect(() => deletePlayer(game(id).players[0].id, id)).toThrow('game is over')
	})

	it('drops rounds nobody left played when a player is removed', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addRound([3], id)
		addPlayer('Bob', id)
		addRound([4, 5], id)
		deletePlayer(game(id).players[0].id, id)
		expect(game(id).rounds).toBe(1)
		expect(game(id).players[0].scores).toEqual([5])
	})

	it('migrates a version 0 save', async () => {
		localStorage.setItem(
			'scoreboard-nertz-games',
			JSON.stringify({
				state: {
					games: {
						__type: 'Map',
						value: [
							[
								'old',
								{
									id: 'old',
									createdAt: '2026-11-01T00:00:00.000Z',
									rounds: 2,
									targetScore: 100,
									players: [
										{ name: 'Ann', scores: [10, 20], total: 0 },
										{ name: 'Bob', scores: [7], total: 7 },
									],
								},
							],
						],
					},
				},
				version: 0,
			}),
		)
		await useNertzStore.persist.rehydrate()

		const old = game('old')
		expect(old.createdAt).toBeInstanceOf(Date)
		expect(old.players.every((p) => typeof p.id === 'string' && p.id.length > 0)).toBe(true)
		expect(scorePlayers(old).map((p) => [p.scores, p.total, p.colorIndex])).toEqual([
			[[10, 20], 30, 0],
			[[null, 7], 7, 1],
		])
		// Totals are worked out now, not saved.
		expect(old.players.some((p) => 'total' in p)).toBe(false)
	})

	it('drops the saved totals from a v2 save, keeping the scores', async () => {
		localStorage.setItem(
			'scoreboard-nertz-games',
			JSON.stringify({
				state: {
					games: {
						__type: 'Map',
						value: [
							[
								'v2',
								{
									id: 'v2',
									createdAt: '2026-12-01T00:00:00.000Z',
									updatedAt: '2026-12-01T00:00:00.000Z',
									rounds: 1,
									targetScore: 100,
									players: [
										{
											id: 'a',
											name: 'Ann',
											colorIndex: 0,
											scores: [12],
											total: 999,
										},
									],
								},
							],
						],
					},
				},
				version: 2,
			}),
		)
		await useNertzStore.persist.rehydrate()

		const saved = game('v2')
		expect('total' in saved.players[0]).toBe(false)
		expect(scorePlayers(saved)[0].total).toBe(12)
		expect(JSON.parse(localStorage.getItem('scoreboard-nertz-games')!).version).toBe(3)
		expect(localStorage.getItem('scoreboard-nertz-games:v2')).not.toBeNull()
	})

	it('seats the same table for a rematch, with fresh ids and no scores', () => {
		const first = addGame()
		addPlayer('Ann', first)
		addPlayer('Bob', first)
		const rematch = addGame(game(first).players)
		expect(
			scorePlayers(game(rematch)).map((p) => [p.name, p.colorIndex, p.scores, p.total]),
		).toEqual([
			['Ann', 0, [], 0],
			['Bob', 1, [], 0],
		])
		expect(game(rematch).players[0].id).not.toBe(game(first).players[0].id)
	})

	it('summarizes a game for the landing page', () => {
		const id = addGame()
		expect(summarizeGame(game(id))).toMatchObject({ progress: 'Not started', winnerIds: [] })
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		addRound([52, 10], id)
		expect(summarizeGame(game(id)).progress).toBe('Round 1 played')
		addRound([52, 10], id)
		const done = summarizeGame(game(id))
		expect(done.winnerIds).toEqual([game(id).players[0].id])
		expect(done.players.map((p) => p.score)).toEqual([104, 20])
	})
})

describe('Nertz play again', () => {
	it('seats the same table with the same target, scores cleared, and marks the win', () => {
		const id = addGame()
		addPlayer({ name: 'Ann', colorIndex: 5 }, id)
		addPlayer('Bob', id)
		setTargetScore(20, id)
		addRound([25, 3], id)
		expect(game(id).completedAt).toBeInstanceOf(Date)

		const next = playAgain(id)!
		expect(next).not.toBe(id)
		expect(game(next)).toMatchObject({ rounds: 0, targetScore: 20 })
		expect(game(next).completedAt).toBeUndefined()
		expect(scorePlayers(game(next)).map((p) => [p.name, p.colorIndex, p.total])).toEqual(
			game(id).players.map((p) => [p.name, p.colorIndex, 0]),
		)
		expect(game(next).players[0].id).not.toBe(game(id).players[0].id)
	})
})
