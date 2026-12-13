import { beforeEach, describe, expect, it } from 'vitest'
import {
	CATEGORIES,
	addGame,
	addPlayer,
	changeYahtzeeBonuses,
	clearScore,
	getTotals,
	getUpNext,
	getWinners,
	setScore,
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
})
