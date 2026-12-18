import { beforeEach, describe, expect, it } from 'vitest'
import {
	DEFAULT_SETUP,
	addGame,
	addPlayer,
	addRound,
	cardsForRound,
	clearBids,
	currentRound,
	dealOrder,
	deleteLastRound,
	deletePlayer,
	editRound,
	entryScore,
	getRecords,
	getWinners,
	isGameOver,
	maxCardsFor,
	pendingBids,
	playAgain,
	playerTotal,
	roundCount,
	setBids,
	setSetup,
	setupLabel,
	summarizeGame,
	useSkullKingStore,
	validateRound,
	type SkullKingEntry,
	type SkullKingGame,
} from '@/stores/skull-king-store'

const game = (id: string) => useSkullKingStore.getState().games.get(id)!

const newGame = (names: string[], setup = DEFAULT_SETUP) => {
	const id = addGame([], setup)
	for (const name of names) addPlayer(name, id)
	return id
}

/** A round where the first player takes every trick they bid and the rest bid 0 and take none. */
const sweep = (id: string): SkullKingEntry[] => {
	const g = game(id)
	const cards = cardsForRound(g, currentRound(g)!)
	return g.players.map((_, i) =>
		i === 0 ? { bid: cards, tricks: cards } : { bid: 0, tricks: 0 },
	)
}

beforeEach(() => {
	useSkullKingStore.setState({ games: new Map() })
})

describe('Skull King scoring', () => {
	it('pays 20 a trick for an exact bid and takes 10 a trick off a miss', () => {
		expect(entryScore({ bid: 3, tricks: 3 }, 5, 'skull-king')).toBe(60)
		expect(entryScore({ bid: 3, tricks: 1 }, 5, 'skull-king')).toBe(-20)
		expect(entryScore({ bid: 2, tricks: 5 }, 5, 'skull-king')).toBe(-30)
	})

	it('pays 10 a card for a zero bid made, and takes that off when it fails', () => {
		expect(entryScore({ bid: 0, tricks: 0 }, 7, 'skull-king')).toBe(70)
		expect(entryScore({ bid: 0, tricks: 2 }, 7, 'skull-king')).toBe(-70)
	})

	it('adds bonuses only when the bid is made', () => {
		const bonus = { fourteens: 2, black14: true, mermaids: 1, pirates: 1, loot: 1 }
		// 20 + 20 + 20 + 30 + 20 = 110
		expect(entryScore({ bid: 2, tricks: 2, bonus }, 5, 'skull-king')).toBe(150)
		expect(entryScore({ bid: 2, tricks: 3, bonus }, 5, 'skull-king')).toBe(-10)
		expect(entryScore({ bid: 1, tricks: 1, bonus: { skullKing: true } }, 5, 'skull-king')).toBe(
			60,
		)
	})

	it('scores Rascal’s way: all, half or nothing of 10 a card', () => {
		expect(entryScore({ bid: 2, tricks: 2 }, 6, 'rascal')).toBe(60)
		expect(entryScore({ bid: 0, tricks: 1 }, 6, 'rascal')).toBe(30)
		expect(entryScore({ bid: 4, tricks: 2 }, 6, 'rascal')).toBe(0)
		expect(entryScore({ bid: 1, tricks: 2, bonus: { fourteens: 1 } }, 6, 'rascal')).toBe(35)
	})

	it('scores a cannonball 15 a card when exact and nothing otherwise', () => {
		expect(entryScore({ bid: 2, tricks: 2, cannonball: true }, 4, 'rascal', true)).toBe(60)
		expect(entryScore({ bid: 2, tricks: 1, cannonball: true }, 4, 'rascal', true)).toBe(0)
		// Without cannonballs on, it's just a regular Rascal bid.
		expect(entryScore({ bid: 2, tricks: 1, cannonball: true }, 4, 'rascal')).toBe(20)
	})
})

describe('Skull King deals', () => {
	it('deals 1 to 10 cards over 10 rounds by default', () => {
		const id = newGame(['Ann', 'Bob', 'Cy'])
		expect(roundCount(game(id))).toBe(10)
		expect(dealOrder(game(id))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
	})

	it('repeats 8 cards in the last rounds when 8 play', () => {
		const id = newGame(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])
		expect(maxCardsFor(8, false)).toBe(8)
		expect(dealOrder(game(id)).slice(-3)).toEqual([8, 8, 8])
		expect(maxCardsFor(8, true)).toBe(9)
		expect(maxCardsFor(2, false)).toBe(23)
	})

	it('plays the rulebook variants', () => {
		const id = newGame(['Ann', 'Bob'], { ...DEFAULT_SETUP, deal: 'whirlpool' })
		expect(dealOrder(game(id))).toEqual([9, 9, 7, 7, 5, 5, 3, 3, 1, 1])
		setSetup({ ...DEFAULT_SETUP, deal: 'brawl', scoring: 'rascal', cannonball: true }, id)
		expect(dealOrder(game(id))).toEqual([6, 7, 8, 9, 10])
		expect(setupLabel(game(id))).toBe('Skip to the Brawl · Rascal + cannonballs')
	})

	it('drops cannonballs outside Rascal’s scoring', () => {
		const id = addGame([], { ...DEFAULT_SETUP, cannonball: true })
		expect(game(id).cannonball).toBe(false)
	})

	it('locks the rules once a round is scored', () => {
		const id = newGame(['Ann', 'Bob'])
		addRound(sweep(id), id)
		expect(() => setSetup({ ...DEFAULT_SETUP, deal: 'barrage' }, id)).toThrow(/set once/)
	})
})

describe('Skull King store', () => {
	it('plays every round and the highest total wins', () => {
		const id = newGame(['Ann', 'Bob', 'Cy'])
		for (let r = 1; r <= 10; r++) {
			expect(currentRound(game(id))).toBe(r)
			addRound(sweep(id), id)
		}
		expect(isGameOver(game(id))).toBe(true)
		expect(getWinners(game(id)).map((p) => p.name)).toEqual(['Ann'])
		// Ann: 20 × (1 + … + 10) = 1100. Others: 10 × the same.
		expect(playerTotal(game(id), game(id).players[0])).toBe(1100)
		expect(playerTotal(game(id), game(id).players[1])).toBe(550)
		expect(summarizeGame(game(id)).progress).toBe('10 rounds played')
		expect(() => addRound(sweep(id), id)).toThrow(/over/)
	})

	it('shares a tied win', () => {
		const id = newGame(['Ann', 'Bob'], { ...DEFAULT_SETUP, deal: 'bedtime' })
		addRound(
			[
				{ bid: 1, tricks: 1 },
				{ bid: 1, tricks: 0 },
			],
			id,
		)
		// Ann 20, Bob -10.
		expect(getWinners(game(id)).map((p) => p.name)).toEqual(['Ann'])
		editRound(
			1,
			[
				{ bid: 0, tricks: 0 },
				{ bid: 0, tricks: 0 },
			],
			id,
		)
		// Two players means Graybeard took the trick; both zero bids pay 10.
		expect(getWinners(game(id)).map((p) => p.name)).toEqual(['Ann', 'Bob'])
	})

	it('keeps a round’s card count once scored', () => {
		const id = newGame(['Ann', 'Bob', 'Cy'])
		addRound(sweep(id), id)
		expect(game(id).dealt).toEqual([1])
		deletePlayer(game(id).players[2].id, id)
		expect(cardsForRound(game(id), 1)).toBe(1)
		deleteLastRound(id)
		expect(game(id).dealt).toEqual([])
	})

	it('only lets players join before the first round', () => {
		const id = newGame(['Ann', 'Bob'])
		addRound(sweep(id), id)
		expect(() => addPlayer('Cy', id)).toThrow(/before the first round/)
		expect(() => deletePlayer(game(id).players[0].id, id)).toThrow(/at least 2/)
	})

	it('saves bids for the round, then clears them when it’s scored', () => {
		const id = newGame(['Ann', 'Bob', 'Cy'])
		addRound(sweep(id), id)
		setBids([1, 0, 1], id)
		expect(pendingBids(game(id))).toEqual([1, 0, 1])
		expect(() => setBids([3, 0, 0], id)).toThrow(/can't bid 3 with 2 cards/)
		clearBids(id)
		expect(pendingBids(game(id))).toBeNull()
		setBids([1, 0, 1], id)
		addRound(
			[
				{ bid: 1, tricks: 1 },
				{ bid: 0, tricks: 0 },
				{ bid: 1, tricks: 1 },
			],
			id,
		)
		expect(game(id).bids).toBeUndefined()
	})

	it('starts a rematch with the same players and rules', () => {
		const id = newGame(['Ann', 'Bob'], { ...DEFAULT_SETUP, deal: 'skirmish', expansion: true })
		addRound(sweep(id), id)
		const again = playAgain(id)!
		expect(game(again).players.map((p) => p.name)).toEqual(['Ann', 'Bob'])
		expect(game(again).deal).toBe('skirmish')
		expect(game(again).expansion).toBe(true)
		expect(game(again).dealt).toEqual([])
	})
})

describe('Skull King impossible rounds', () => {
	const table = (
		players: number,
		setup: Partial<Pick<SkullKingGame, 'expansion' | 'scoring' | 'cannonball'>> = {},
	) => ({
		players: Array.from({ length: players }, (_, i) => ({ name: `P${i + 1}` })),
		expansion: false,
		scoring: 'skull-king' as const,
		cannonball: false,
		...setup,
	})
	const check = (entries: SkullKingEntry[], cards: number, t = table(entries.length)) =>
		validateRound(entries, cards, t as Parameters<typeof validateRound>[2])

	it('rejects bids and tricks above the cards dealt', () => {
		expect(() =>
			check(
				[
					{ bid: 4, tricks: 0 },
					{ bid: 0, tricks: 3 },
					{ bid: 0, tricks: 0 },
				],
				3,
			),
		).toThrow(/can't bid 4 with 3 cards/)
		expect(() =>
			check(
				[
					{ bid: 0, tricks: 4 },
					{ bid: 0, tricks: 0 },
					{ bid: 0, tricks: 0 },
				],
				3,
			),
		).toThrow(/only 3 were played/)
	})

	it('needs every trick won by someone', () => {
		expect(() =>
			check(
				[
					{ bid: 1, tricks: 1 },
					{ bid: 1, tricks: 1 },
					{ bid: 1, tricks: 0 },
				],
				3,
			),
		).toThrow(/only 2 of 3 tricks/)
		expect(() =>
			check(
				[
					{ bid: 1, tricks: 2 },
					{ bid: 1, tricks: 1 },
					{ bid: 1, tricks: 1 },
				],
				3,
			),
		).toThrow(/That's 4 tricks/)
		// The Kraken and White Whale can sink one each.
		expect(() =>
			check(
				[
					{ bid: 1, tricks: 1 },
					{ bid: 0, tricks: 0 },
					{ bid: 0, tricks: 0 },
				],
				3,
				table(3, { expansion: true }),
			),
		).not.toThrow()
		expect(() =>
			check(
				[
					{ bid: 0, tricks: 0 },
					{ bid: 0, tricks: 0 },
					{ bid: 0, tricks: 0 },
				],
				3,
				table(3, { expansion: true }),
			),
		).toThrow(/sink at most one each/)
		// Two players: Graybeard can take the lot.
		expect(() =>
			check(
				[
					{ bid: 0, tricks: 0 },
					{ bid: 0, tricks: 0 },
				],
				3,
			),
		).not.toThrow()
	})

	it('rejects bonuses the deck or the tricks couldn’t hold', () => {
		const made = (bonus: SkullKingEntry['bonus'], tricks = 1): SkullKingEntry => ({
			bid: tricks,
			tricks,
			bonus,
		})
		const rest = (tricks: number): SkullKingEntry[] => [
			{ bid: 0, tricks },
			{ bid: 0, tricks: 0 },
		]
		expect(() => check([made({ fourteens: 1 }, 0), ...rest(2)], 2)).toThrow(/took no tricks/)
		expect(() => check([made({ fourteens: 3, black14: true }), ...rest(0)], 1)).toThrow(
			/held only 3 cards/,
		)
		expect(() =>
			check(
				[
					made({ fourteens: 2 }),
					{ bid: 1, tricks: 1, bonus: { fourteens: 2 } },
					{ bid: 0, tricks: 0 },
				],
				2,
			),
		).toThrow(/only 3 colored 14s/)
		expect(() => check([made({ pirates: 1, skullKing: true }, 2), ...rest(0)], 2)).toThrow(
			/also capture the Skull King/,
		)
		expect(() =>
			check(
				[
					made({ pirates: 1 }),
					{ bid: 1, tricks: 1, bonus: { skullKing: true } },
					{ bid: 0, tricks: 0 },
				],
				2,
			),
		).toThrow(/not both/)
		expect(() =>
			check(
				[
					made({ skullKing: true }),
					{ bid: 1, tricks: 1, bonus: { mermaids: 2 } },
					{ bid: 0, tricks: 0 },
				],
				2,
			),
		).toThrow(/only one can be captured/)
		expect(() => check([made({ pirates: 3 }, 2), ...rest(0)], 2)).toThrow(/at most 2 pirates/)
		expect(() => check([made({ loot: 1 }), ...rest(0)], 1)).toThrow(/expansion card/)
		expect(() => check([made({ fourteens: 1, mermaids: 1 }), ...rest(0)], 1)).not.toThrow()
	})

	it('only takes cannonballs with Rascal’s cannonballs on', () => {
		const entries: SkullKingEntry[] = [
			{ bid: 1, tricks: 1, cannonball: true },
			{ bid: 0, tricks: 0 },
		]
		expect(() => check(entries, 1)).toThrow(/Cannonballs/)
		expect(() =>
			check(entries, 1, table(2, { scoring: 'rascal', cannonball: true })),
		).not.toThrow()
	})
})

describe('Skull King records', () => {
	it('counts bids made, sunk Skull Kings and the best standard game', () => {
		const id = newGame(['Ann', 'Bob', 'Cy'])
		for (let r = 1; r <= 10; r++) addRound(sweep(id), id)
		const short = newGame(['Dee', 'Bob'], { ...DEFAULT_SETUP, deal: 'bedtime' })
		addRound(
			[
				{ bid: 1, tricks: 1, bonus: { skullKing: true } },
				{ bid: 1, tricks: 0 },
			],
			short,
		)
		const records = getRecords(useSkullKingStore.getState().games.values())
		expect(records.bestGame).toMatchObject({ name: 'Ann', score: 1100 })
		expect(records.bidsTotal).toBe(32)
		expect(records.bidsMade).toBe(31)
		expect(records.skullKingsSunk).toBe(1)
	})
})
