import { beforeEach, describe, expect, it } from 'vitest'
import { deckProblem, worstHand } from '@/lib/card-count'
import {
	addGame,
	addPlayer,
	addRound,
	deletePlayer,
	deleteRound,
	editRound,
	getRecords,
	getWinners,
	isDoubled,
	isGameOver,
	MAX_HAND,
	MAX_PLAYERS,
	maxTableTotal,
	MIN_HAND,
	playAgain,
	scorePlayers,
	setRules,
	skyjoDeck,
	summarizeGame,
	useSkyjoStore,
} from '@/stores/skyjo-store'

const game = (id: string) => useSkyjoStore.getState().games.get(id)!
const totals = (id: string) => scorePlayers(game(id)).map((p) => p.total)
const playerId = (id: string, name: string) => game(id).players.find((p) => p.name === name)!.id

const table = (...names: string[]) => {
	const id = addGame()
	for (const name of names) addPlayer(name, id)
	return id
}

beforeEach(() => {
	useSkyjoStore.setState({ games: new Map() })
})

describe('Skyjo store', () => {
	it('starts with standard rules: to 100, the round ender doubles', () => {
		const id = addGame()
		expect(game(id)).toMatchObject({ targetScore: 100, doubleEnder: true, rounds: 0 })
	})

	it('doubles the ender unless they have the lowest score on their own', () => {
		const id = table('Ann', 'Bob', 'Cy')
		const ann = playerId(id, 'Ann')
		// Ann ends with 10, Bob has 8: doubled to 20.
		addRound([10, 8, 30], ann, id)
		// Ann ends with 5 and nobody is lower: stays 5.
		addRound([5, 6, 20], ann, id)
		// Ann ends tied with Cy: a tie isn't the lowest, so it doubles.
		addRound([4, 9, 4], ann, id)
		// Ann ends on −3 without the lowest: minus scores never double.
		addRound([-3, -5, 10], ann, id)
		expect(scorePlayers(game(id))[0].scores).toEqual([20, 5, 8, -3])
		expect(totals(id)).toEqual([30, 18, 64])
		// The hands are saved as entered.
		expect(game(id).players[0].hands).toEqual([10, 5, 4, -3])
	})

	it('needs someone to have ended the round while doubling is on', () => {
		const id = table('Ann', 'Bob')
		expect(() => addRound([10, 8], null, id)).toThrow('who ended the round')
		setRules({ targetScore: 100, doubleEnder: false }, id)
		addRound([10, 8], null, id)
		expect(totals(id)).toEqual([10, 8])
	})

	it("can't turn doubling on while a round doesn't say who ended it", () => {
		const id = table('Ann', 'Bob')
		setRules({ targetScore: 100, doubleEnder: false }, id)
		addRound([10, 8], null, id)
		expect(() => setRules({ targetScore: 100, doubleEnder: true }, id)).toThrow('Round 1')
		editRound(1, [10, 8], playerId(id, 'Ann'), id)
		setRules({ targetScore: 100, doubleEnder: true }, id)
		// Turning it on re-scores the rounds already played.
		expect(totals(id)).toEqual([20, 8])
	})

	it('ends once anyone reaches the target, and the lowest total wins', () => {
		const id = table('Ann', 'Bob', 'Cy')
		const bob = playerId(id, 'Bob')
		setRules({ targetScore: 50, doubleEnder: true }, id)
		addRound([30, 2, 20], bob, id)
		expect(isGameOver(game(id))).toBe(false)
		addRound([25, 10, 12], bob, id)
		expect(getWinners(game(id)).map((p) => p.name)).toEqual(['Bob'])
		expect(() => addRound([1, 1, 1], bob, id)).toThrow('already over')
		expect(summarizeGame(game(id))).toMatchObject({
			winnerIds: [bob],
			progress: '2 rounds played',
		})
	})

	it('shares the win when the lowest total is tied at the end', () => {
		const id = table('Ann', 'Bob', 'Cy')
		setRules({ targetScore: 50, doubleEnder: false }, id)
		addRound([20, 20, 60], null, id)
		expect(getWinners(game(id)).map((p) => p.name)).toEqual(['Ann', 'Bob'])
	})

	it('rejects grids no Skyjo hand can make', () => {
		const id = table('Ann', 'Bob')
		const ann = playerId(id, 'Ann')
		expect(() => addRound([MIN_HAND - 1, 10], ann, id)).toThrow('lowest grid in Skyjo is -16')
		expect(() => addRound([MAX_HAND + 1, 10], ann, id)).toThrow('highest grid in Skyjo is 140')
		expect(() => addRound([1.5, 10], ann, id)).toThrow('whole-number')
		addRound([MIN_HAND, 0], ann, id)
		expect(game(id).rounds).toBe(1)
	})

	it('rejects a table that holds more minus cards than the deck', () => {
		const id = table('Ann', 'Bob')
		const ann = playerId(id, 'Ann')
		// Two −12 grids would need 24 points of minus cards; the deck has 20.
		expect(() => addRound([-12, -12], ann, id)).toThrow('only has -20 in minus cards')
		addRound([-12, -8], ann, id)
	})

	it('rejects a table that scores more than the deck’s highest cards', () => {
		const id = table('A', 'B', 'C', 'D', 'E', 'F')
		const a = playerId(id, 'A')
		expect(maxTableTotal(6)).toBe(640)
		expect(() => addRound([140, 140, 140, 140, 90, 0], a, id)).toThrow('only come to 640')
		addRound([140, 140, 140, 140, 80, 0], a, id)
	})

	it('backs the grid limits with the real deck', () => {
		const deck = skyjoDeck()
		const counts = deck.kinds.reduce((n, k) => n + k.copies, 0)
		expect(counts).toBe(150)
		// Ten 12s and two 11s, before matching columns clear: MAX_HAND is lower.
		expect(worstHand(deck)).toBe(142)
		expect(deckProblem(deck, [{ '-2': 6 }])).toMatch('only has 5')
	})

	it('knows when the ender doubles', () => {
		const rules = { doubleEnder: true }
		expect(isDoubled(rules, [10, 11], 0)).toBe(false)
		expect(isDoubled(rules, [10, 10], 0)).toBe(true)
		expect(isDoubled(rules, [0, -1], 0)).toBe(false)
		expect(isDoubled(rules, [10, 1], -1)).toBe(false)
		expect(isDoubled({ doubleEnder: false }, [10, 1], 0)).toBe(false)
	})

	it('only lets players join before the first round, up to eight', () => {
		const id = table('Ann', 'Bob')
		addRound([1, 2], playerId(id, 'Ann'), id)
		expect(() => addPlayer('Cy', id)).toThrow('before the first round')

		const full = table(...Array.from({ length: MAX_PLAYERS }, (_, i) => `P${i}`))
		expect(() => addPlayer('Extra', full)).toThrow('at most 8')
	})

	it('needs two players to score', () => {
		const id = table('Ann')
		expect(() => addRound([1], playerId(id, 'Ann'), id)).toThrow('at least 2')
	})

	it('edits and deletes rounds, and forgets a removed ender', () => {
		const id = table('Ann', 'Bob', 'Cy')
		const [ann, bob] = [playerId(id, 'Ann'), playerId(id, 'Bob')]
		addRound([10, 8, 30], ann, id)
		addRound([5, 6, 20], bob, id)
		editRound(1, [7, 8, 30], ann, id)
		expect(totals(id)).toEqual([12, 20, 50])
		deleteRound(1, id)
		expect(game(id).rounds).toBe(1)
		expect(game(id).enders).toEqual([bob])
		deletePlayer(bob, id)
		expect(game(id).enders).toEqual([null])
	})

	it('plays again with the same players and house rules', () => {
		const id = table('Ann', 'Bob')
		setRules({ targetScore: 150, doubleEnder: false }, id)
		const again = playAgain(id)!
		expect(game(again)).toMatchObject({ targetScore: 150, doubleEnder: false, rounds: 0 })
		expect(game(again).players.map((p) => p.name)).toEqual(['Ann', 'Bob'])
	})

	it('checks the target', () => {
		const id = table('Ann', 'Bob')
		expect(() => setRules({ targetScore: 10, doubleEnder: true }, id)).toThrow('25 to 1,000')
	})

	it('keeps records: best round, who ended the most and how often enders doubled', () => {
		const id = table('Ann', 'Bob')
		const [ann, bob] = [playerId(id, 'Ann'), playerId(id, 'Bob')]
		addRound([10, 8], ann, id)
		addRound([-4, 6], ann, id)
		addRound([3, 2], bob, id)
		expect(getRecords(useSkyjoStore.getState().games.values())).toEqual({
			bestRound: { name: 'Ann', colorIndex: 0, score: -4 },
			topEnder: { name: 'Ann', colorIndex: 0, count: 2 },
			doubled: 1,
			roundsPlayed: 3,
		})
	})
})
