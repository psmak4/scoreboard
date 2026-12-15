import { beforeEach, describe, expect, it } from 'vitest'
import {
	addGame,
	addHand,
	addPlayer,
	deleteHand,
	deletePlayer,
	editHand,
	expectedHandTotal,
	getRecords,
	getWinners,
	isGameOver,
	isTiedAtTarget,
	moonScores,
	setRules,
	summarizeGame,
	useHeartsStore,
} from '@/stores/hearts-store'

const game = (id: string) => useHeartsStore.getState().games.get(id)!

const table = (...names: string[]) => {
	const id = addGame()
	for (const name of names) addPlayer(name, id)
	return id
}

beforeEach(() => {
	useHeartsStore.setState({ games: new Map() })
})

describe('Hearts store', () => {
	it('starts with standard rules: to 100, moon adds 26 to the others, no jack', () => {
		const id = addGame()
		expect(game(id)).toMatchObject({
			targetScore: 100,
			moonRule: 'others-add',
			jackOfDiamonds: false,
			hands: 0,
		})
	})

	it('ends once anyone reaches the target, and the lowest total wins', () => {
		const id = table('Ann', 'Bob', 'Cy', 'Dee')
		setRules({ targetScore: 30, moonRule: 'others-add', jackOfDiamonds: false }, id)
		addHand([13, 5, 4, 4], id)
		expect(isGameOver(game(id))).toBe(false)
		addHand([13, 6, 2, 5], id)
		expect(game(id).players.map((p) => p.total)).toEqual([26, 11, 6, 9])
		expect(isGameOver(game(id))).toBe(false)
		addHand([4, 0, 9, 13], id)
		expect(getWinners(game(id)).map((p) => p.name)).toEqual(['Bob'])
		expect(() => addHand([0, 0, 0, 26], id)).toThrow('already over')
		expect(summarizeGame(game(id)).winnerIds).toEqual([game(id).players[1].id])
	})

	it('keeps playing while the lowest total is tied', () => {
		const id = table('Ann', 'Bob', 'Cy')
		setRules({ targetScore: 50, moonRule: 'others-add', jackOfDiamonds: false }, id)
		addHand([50, 0, 0], id)
		expect(isTiedAtTarget(game(id))).toBe(true)
		expect(getWinners(game(id))).toEqual([])
		expect(summarizeGame(game(id)).progress).toBe('Tied after hand 1')
		addHand([0, 1, 25], id)
		expect(getWinners(game(id)).map((p) => p.name)).toEqual(['Bob'])
	})

	it('fills in a moon shot either way and records who shot it', () => {
		const id = table('Ann', 'Bob', 'Cy', 'Dee')
		expect(moonScores(game(id), 2)).toEqual([26, 26, 0, 26])
		setRules({ targetScore: 100, moonRule: 'shooter-subtracts', jackOfDiamonds: false }, id)
		expect(moonScores(game(id), 2)).toEqual([0, 0, -26, 0])

		const cy = game(id).players[2].id
		addHand(moonScores(game(id), 2), id, cy)
		expect(game(id).moons).toEqual([cy])
		expect(game(id).players[2].total).toBe(-26)
	})

	it('logs scores as entered, whatever they add up to', () => {
		const id = table('Ann', 'Bob', 'Cy')
		setRules({ targetScore: 100, moonRule: 'others-add', jackOfDiamonds: true }, id)
		expect(expectedHandTotal(game(id))).toBe(16)
		addHand([-10, 13, 3], id)
		addHand([7, 7, 7], id)
		expect(game(id).players.map((p) => p.total)).toEqual([-3, 20, 10])
		expect(() => addHand([61, 0, 0], id)).toThrow('between -50 and 60')
		expect(() => addHand([1.5, 0, 0], id)).toThrow('whole-number')
	})

	it('needs 3 to 6 players, all seated before the first hand', () => {
		const id = table('Ann', 'Bob')
		expect(() => addHand([13, 13], id)).toThrow('at least 3')
		addPlayer('Cy', id)
		addPlayer('Dee', id)
		addPlayer('Eve', id)
		addPlayer('Fay', id)
		expect(() => addPlayer('Gus', id)).toThrow('at most 6')
		deletePlayer(game(id).players[5].id, id)
		addHand([1, 2, 3, 4, 16], id)
		expect(() => addPlayer('Gus', id)).toThrow('before the first hand')
	})

	it('keeps totals and moon shots in step with edits and deletes', () => {
		const id = table('Ann', 'Bob', 'Cy')
		const [ann, bob] = game(id).players.map((p) => p.id)
		addHand([0, 26, 26], id, ann)
		addHand([13, 13, 0], id)
		editHand(2, [26, 0, 26], id, bob)
		expect(game(id).moons).toEqual([ann, bob])
		expect(game(id).players.map((p) => p.total)).toEqual([26, 26, 52])
		deleteHand(1, id)
		expect(game(id).hands).toBe(1)
		expect(game(id).moons).toEqual([bob])
		expect(game(id).players.map((p) => p.scores)).toEqual([[26], [0], [26]])
		expect(() => editHand(3, [0, 0, 0], id)).toThrow("doesn't exist")
	})

	it('checks the target', () => {
		const id = addGame()
		expect(() =>
			setRules({ targetScore: 10, moonRule: 'others-add', jackOfDiamonds: false }, id),
		).toThrow('from 25 to 1,000')
	})

	it('seats a rematch with the same table and house rules', () => {
		const id = addGame([{ name: 'Ann', colorIndex: 3 }, { name: 'Bob' }, { name: 'Cy' }], {
			targetScore: 50,
			moonRule: 'shooter-subtracts',
			jackOfDiamonds: true,
		})
		expect(game(id).players.map((p) => [p.name, p.colorIndex])).toEqual([
			['Ann', 3],
			['Bob', 0],
			['Cy', 1],
		])
		expect(game(id)).toMatchObject({ targetScore: 50, jackOfDiamonds: true })
	})

	it('finds the most moon shots across games, saved players as one person', () => {
		const first = addGame([
			{ name: 'Ann', profileId: 'p-ann' },
			{ name: 'Bob' },
			{ name: 'Cy' },
		])
		const [ann1, bob] = game(first).players.map((p) => p.id)
		addHand([0, 26, 26], first, ann1)
		addHand([26, 0, 26], first, bob)
		const second = addGame([
			{ name: 'Annie', profileId: 'p-ann' },
			{ name: 'Dee' },
			{ name: 'Eve' },
		])
		addHand([0, 26, 26], second, game(second).players[0].id)

		const records = getRecords(useHeartsStore.getState().games.values())
		expect(records.moonShooter).toMatchObject({ name: 'Ann', count: 2 })
		expect(records.moonShots).toBe(3)
		expect(records.handsPlayed).toBe(3)
	})
})
