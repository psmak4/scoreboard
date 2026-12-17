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
		setRules({ targetScore: 25, moonRule: 'others-add', jackOfDiamonds: false }, id)
		addHand([24, 1, 1], id)
		addHand([2, 12, 12], id)
		expect(isTiedAtTarget(game(id))).toBe(true)
		expect(getWinners(game(id))).toEqual([])
		expect(summarizeGame(game(id)).progress).toBe('Tied after hand 2')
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

	it('only takes hands that add up to 26', () => {
		const id = table('Ann', 'Bob', 'Cy')
		expect(() => addHand([1.5, 0, 0], id)).toThrow('whole-number')
		expect(() => addHand([7, 7, 7], id)).toThrow('adds up to 21, but every hand comes to 26')
		expect(() => addHand([30, -4, 0], id)).toThrow("Bob can't score below 0")
		expect(() => addHand([27, 0, -1], id)).toThrow("Cy can't score below 0")
		expect(() => addHand([26, 0, 0], id)).toThrow("That's shooting the moon")
		addHand([13, 10, 3], id)
	})

	it('counts the jack of diamonds as −10', () => {
		const id = table('Ann', 'Bob', 'Cy')
		setRules({ targetScore: 100, moonRule: 'others-add', jackOfDiamonds: true }, id)
		expect(expectedHandTotal(game(id))).toBe(16)
		addHand([-10, 13, 13], id)
		expect(() => addHand([13, 13, 0], id)).toThrow('comes to 16')
		expect(() => addHand([-11, 14, 13], id)).toThrow('below −10')
		expect(game(id).players.map((p) => p.total)).toEqual([-10, 13, 13])
		// Moon rules and the jack are set once a hand is in.
		expect(() =>
			setRules({ targetScore: 100, moonRule: 'others-add', jackOfDiamonds: false }, id),
		).toThrow('set once the first hand is scored')
		setRules({ targetScore: 150, moonRule: 'others-add', jackOfDiamonds: true }, id)
	})

	it('only takes moon shots scored the way the table plays them', () => {
		const id = table('Ann', 'Bob', 'Cy')
		const ann = game(id).players[0].id
		expect(() => addHand([0, 26, 25], id, ann)).toThrow('everyone else 26')
		addHand([0, 26, 26], id, ann)

		const jack = table('Ann', 'Bob', 'Cy')
		setRules({ targetScore: 100, moonRule: 'shooter-subtracts', jackOfDiamonds: true }, jack)
		const shooter = game(jack).players[0].id
		// The jack still goes to whoever took it, shooter included.
		addHand([-26, -10, 0], jack, shooter)
		addHand([-36, 0, 0], jack, shooter)
		expect(() => addHand([-26, 0, 0], jack, shooter)).toThrow('jack of diamonds takes 10 off')
		expect(() => addHand([-26, -10, -10], jack, shooter)).toThrow('jack of diamonds')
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
