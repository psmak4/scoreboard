import { beforeEach, describe, expect, it } from 'vitest'
import {
	CATEGORIES,
	addGame,
	addPlayer,
	changeYahtzeeBonuses,
	clearScore,
	getTotals,
	getUpNext,
	getRecords,
	getWinners,
	setScore,
	summarizeGame,
	useYahtzeeStore,
} from '@/stores/yahtzee-store'

const game = (id: string) => useYahtzeeStore.getState().games.get(id)!

beforeEach(() => {
	useYahtzeeStore.setState({ games: new Map() })
})

describe('Yahtzee store', () => {
	it('adds the upper bonus and bonus Yahtzees', () => {
		const id = addGame()
		addPlayer('Ann', id)
		const ann = game(id).players[0]
		setScore(ann.id, 'fours', 16, id)
		setScore(ann.id, 'fives', 20, id)
		expect(getTotals(game(id).players[0]).upperBonusToGo).toBe(27)
		setScore(ann.id, 'sixes', 30, id)
		expect(getTotals(game(id).players[0]).upperBonusToGo).toBeNull()
		expect(() => changeYahtzeeBonuses(ann.id, 1, id)).toThrow('needs 50')
		setScore(ann.id, 'yahtzee', 50, id)
		changeYahtzeeBonuses(ann.id, 1, id)
		expect(getTotals(game(id).players[0])).toMatchObject({
			upper: 66,
			upperBonus: 35,
			upperBonusToGo: null,
			lower: 150,
			grand: 251,
		})
		expect(() => clearScore(ann.id, 'yahtzee', id)).toThrow('Remove the bonuses first')
		expect(() => setScore(ann.id, 'ones', 7, id)).toThrow("can't go in Ones")
	})

	it('picks the next player and the winner', () => {
		const id = addGame()
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		const [ann, bob] = game(id).players
		setScore(ann.id, 'chance', 20, id)
		expect(getUpNext(game(id))?.name).toBe('Bob')
		for (const c of CATEGORIES) {
			if (c.id !== 'chance') setScore(ann.id, c.id, 0, id)
			setScore(bob.id, c.id, c.id === 'chance' ? 21 : 0, id)
		}
		expect(getWinners(game(id)).map((p) => [p.name, p.total])).toEqual([['Bob', 21]])
		expect(() => addPlayer('Cy', id)).toThrow('already over')
	})

	it('seats the same table for a rematch, with fresh ids and blank cards', () => {
		const first = addGame()
		addPlayer('Ann', first)
		addPlayer('Bob', first)
		setScore(game(first).players[0].id, 'chance', 22, first)
		const rematch = addGame(game(first).players)
		expect(
			game(rematch).players.map((p) => [p.name, p.colorIndex, p.scores, p.yahtzeeBonuses]),
		).toEqual([
			['Ann', 0, {}, 0],
			['Bob', 1, {}, 0],
		])
		expect(game(rematch).players[0].id).not.toBe(game(first).players[0].id)
	})

	const fillCard = (playerId: string, id: string, chance: number) => {
		for (const c of CATEGORIES) {
			if (c.id === 'chance') setScore(playerId, c.id, chance, id)
			else if (c.id === 'yahtzee') setScore(playerId, c.id, 50, id)
			else setScore(playerId, c.id, 0, id)
		}
	}

	it('summarizes a game for the landing page', () => {
		const id = addGame()
		expect(summarizeGame(game(id))).toMatchObject({ progress: 'Not started', winnerIds: [] })
		addPlayer('Ann', id)
		addPlayer('Bob', id)
		const [ann, bob] = game(id).players
		setScore(ann.id, 'ones', 3, id)
		expect(summarizeGame(game(id)).progress).toBe('Turn 1 of 13')
		setScore(bob.id, 'ones', 2, id)
		expect(summarizeGame(game(id)).progress).toBe('Turn 2 of 13')
		fillCard(ann.id, id, 20)
		fillCard(bob.id, id, 10)
		const done = summarizeGame(game(id))
		expect(done.winnerIds).toEqual([ann.id])
		expect(done.players.map((p) => p.score)).toEqual([70, 60])
	})

	it('keeps the high score from finished games and counts every Yahtzee', () => {
		const done = addGame()
		addPlayer('Ann', done)
		const ann = game(done).players[0]
		fillCard(ann.id, done, 25)
		changeYahtzeeBonuses(ann.id, 1, done)

		const going = addGame()
		addPlayer('bob', going)
		addPlayer('ANN', going)
		const [bob, ann2] = game(going).players
		setScore(bob.id, 'chance', 30, going)
		setScore(bob.id, 'yahtzee', 50, going)
		setScore(ann2.id, 'yahtzee', 50, going)

		const records = getRecords(useYahtzeeStore.getState().games.values())
		expect(records.highScore).toMatchObject({ name: 'Ann', score: 175 })
		expect(records.mostYahtzees).toMatchObject({ name: 'ANN', count: 3 })
		expect(getRecords([])).toEqual({ highScore: null, mostYahtzees: null })
	})
})
