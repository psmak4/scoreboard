import { beforeEach, describe, expect, it } from 'vitest'
import {
	addGame,
	addHand,
	breakdownNote,
	breakdownTotal,
	computeRecords,
	deleteHand,
	editHand,
	getStandings,
	getWinner,
	MAX_HAND_POINTS,
	minimumMeld,
	redThreeValue,
	scoreGame,
	setTargetScore,
	summarizeGame,
	updateSetup,
	useCanastaStore,
	type HandBreakdown,
} from '@/stores/canasta-store'

const game = (id: string) => useCanastaStore.getState().games.get(id)!

const hand = (...points: number[]) => points.map((p) => ({ points: p }))
const withCount = (b: HandBreakdown) => ({ points: breakdownTotal(b), breakdown: b })

const counted = (b: Partial<HandBreakdown>): HandBreakdown => ({
	natural: 0,
	mixed: 0,
	redThrees: 0,
	out: 'none',
	melded: 0,
	inHand: 0,
	...b,
})

beforeEach(() => {
	useCanastaStore.setState({ games: new Map() })
})

describe('Canasta minimum meld', () => {
	it('follows the standard table by score going in', () => {
		expect(minimumMeld(-5)).toBe(15)
		expect(minimumMeld(0)).toBe(50)
		expect(minimumMeld(1495)).toBe(50)
		expect(minimumMeld(1500)).toBe(90)
		expect(minimumMeld(2995)).toBe(90)
		expect(minimumMeld(3000)).toBe(120)
		expect(minimumMeld(4995)).toBe(120)
	})

	it('records each hand’s minimum from the score before it', () => {
		const id = addGame()
		addHand(hand(1600, -40), id)
		addHand(hand(1500, 100), id)
		const [a, b] = scoreGame(game(id))
		expect(a.map((r) => r.minimum)).toEqual([50, 90])
		expect(b.map((r) => r.minimum)).toEqual([50, 15])
		expect(getStandings(game(id)).map((s) => s.minimum)).toEqual([120, 50])
	})
})

describe('Canasta count-up helper', () => {
	it('adds canastas, red threes, going out and cards', () => {
		// 2 natural + 1 mixed + 2 red threes + went out + 340 melded - 0 left
		expect(
			breakdownTotal(
				counted({ natural: 2, mixed: 1, redThrees: 2, out: 'out', melded: 340 }),
			),
		).toBe(1000 + 300 + 200 + 100 + 340)
		expect(breakdownTotal(counted({ out: 'concealed', natural: 1, melded: 150 }))).toBe(850)
		expect(breakdownTotal(counted({ mixed: 1, melded: 200, inHand: 65 }))).toBe(435)
	})

	it('pays 800 for all four red threes, and charges them if the side never melded', () => {
		expect(redThreeValue(3, true)).toBe(300)
		expect(redThreeValue(4, true)).toBe(800)
		expect(redThreeValue(4, false)).toBe(-800)
		expect(breakdownTotal(counted({ redThrees: 1, inHand: 85 }))).toBe(-185)
		expect(breakdownNote(counted({ redThrees: 1, inHand: 85 }))).toBe('1 red three against')
	})

	it('saves a counted hand only when the total matches', () => {
		const id = addGame()
		const b = counted({ natural: 1, melded: 200 })
		addHand([{ points: 700, breakdown: b }, { points: -50 }], id)
		expect(game(id).hands[0][0].breakdown).toEqual(b)
		expect(() => addHand([{ points: 705, breakdown: b }, { points: 0 }], id)).toThrow(
			"doesn't match",
		)
	})

	it('lets only one side go out', () => {
		const id = addGame()
		const out = counted({ out: 'out', mixed: 1, melded: 100 })
		expect(() =>
			addHand(
				[
					{ points: 500, breakdown: out },
					{ points: 500, breakdown: out },
				],
				id,
			),
		).toThrow('Only one side')
	})

	it('needs a canasta to go out, and only has so many red threes and canastas', () => {
		const id = addGame()
		expect(() =>
			addHand(
				[{ points: 200, breakdown: counted({ out: 'out', melded: 100 }) }, hand(0)[1]],
				id,
			),
		).toThrow('at least one canasta')
		expect(() =>
			addHand(
				[
					withCount(counted({ redThrees: 3, melded: 50 })),
					withCount(counted({ redThrees: 2, melded: 50 })),
				],
				id,
			),
		).toThrow('only 4 red threes')
		expect(() =>
			addHand([withCount(counted({ natural: 8 })), withCount(counted({ natural: 7 }))], id),
		).toThrow('14 canastas')
		expect(() => addHand(hand(MAX_HAND_POINTS + 5, 0), id)).toThrow("can't be worth more")
	})
})

describe('Canasta hands', () => {
	it('allows negative totals but only in steps of 5', () => {
		const id = addGame()
		addHand(hand(-120, 2340), id)
		expect(getStandings(game(id)).map((s) => s.total)).toEqual([-120, 2340])
		expect(() => addHand(hand(12, 0), id)).toThrow('multiple of 5')
		expect(() => addHand(hand(10), id)).toThrow('every side')
	})

	it('edits and deletes hands', () => {
		const id = addGame()
		addHand(hand(100, 200), id)
		addHand(hand(300, 400), id)
		editHand(1, hand(150, 200), id)
		expect(getStandings(game(id)).map((s) => s.total)).toEqual([450, 600])
		deleteHand(1, id)
		expect(game(id).hands).toEqual([hand(300, 400)])
	})
})

describe('Canasta winner', () => {
	it('ends after the hand a side reaches the target; highest wins', () => {
		const id = addGame()
		addHand(hand(3000, 2500), id)
		expect(getWinner(game(id))).toBeNull()
		addHand(hand(1900, 2600), id)
		// 4900 vs 5100
		expect(getWinner(game(id))?.id).toBe(game(id).sides[1].id)
		expect(() => addHand(hand(0, 0), id)).toThrow('already over')
	})

	it('keeps playing when the leaders tie at or over the target', () => {
		const id = addGame()
		setTargetScore(1000, id)
		addHand(hand(1200, 1200), id)
		expect(getWinner(game(id))).toBeNull()
		expect(summarizeGame(game(id)).progress).toBe('Tied after hand 1')
		addHand(hand(5, 0), id)
		expect(getWinner(game(id))?.id).toBe(game(id).sides[0].id)
	})

	it('checks the target range', () => {
		const id = addGame()
		expect(() => setTargetScore(250, id)).toThrow()
		setTargetScore(7500, id)
		expect(game(id).targetScore).toBe(7500)
	})
})

describe('Canasta tables', () => {
	it('defaults to two teams of partners, to 5,000', () => {
		const g = game(addGame())
		expect(g.format).toBe('partners')
		expect(g.targetScore).toBe(5000)
		expect(g.sides.map((s) => s.name)).toEqual(['Team 1', 'Team 2'])
	})

	it('seats a group of 2 or 3 alone, and 4 as partners across', () => {
		const three = game(
			addGame([
				{ id: 'a', name: 'Ann' },
				{ id: 'b', name: 'Bob' },
				{ id: 'c', name: 'Cy' },
			]),
		)
		expect(three.format).toBe('three')
		expect(three.sides.map((s) => s.name)).toEqual(['Ann', 'Bob', 'Cy'])
		expect(new Set(three.sides.map((s) => s.colorIndex)).size).toBe(3)

		const four = game(
			addGame([
				{ id: 'a', name: 'Ann', profileId: 'p1' },
				{ id: 'b', name: 'Bob' },
				{ id: 'c', name: 'Cy', profileId: 'p3' },
				{ id: 'd', name: 'Di' },
			]),
		)
		expect(four.format).toBe('partners')
		expect(four.sides.map((s) => s.partners)).toEqual([
			['Ann', 'Cy'],
			['Bob', 'Di'],
		])
		// Two saved partners count as one team in the Hall of fame.
		expect(summarizeGame(four).players[0]).toMatchObject({
			name: 'Ann + Cy',
			profileId: 'p1+p3',
		})
	})

	it('rematches with the same format, names and colors', () => {
		const id = addGame([
			{ id: 'a', name: 'Ann' },
			{ id: 'b', name: 'Bob' },
		])
		const first = game(id)
		const again = game(addGame(summarizeGame(first).players))
		expect(again.format).toBe('two')
		expect(again.sides.map((s) => [s.name, s.colorIndex])).toEqual(
			first.sides.map((s) => [s.name, s.colorIndex]),
		)
		expect(again.sides[0].id).not.toBe(first.sides[0].id)
	})

	it('changes format only before the first hand', () => {
		const id = addGame()
		updateSetup(
			{
				format: 'three',
				sides: ['Ann', 'Bob', 'Cy'].map((name) => ({ name, partners: ['', ''] })),
			},
			id,
		)
		expect(game(id).sides.map((s) => s.name)).toEqual(['Ann', 'Bob', 'Cy'])
		expect(game(id).sides.every((s) => !s.partners)).toBe(true)
		addHand(hand(100, 50, -30), id)
		expect(() =>
			updateSetup(
				{
					format: 'two',
					sides: ['Ann', 'Bob'].map((name) => ({ name, partners: ['', ''] })),
				},
				id,
			),
		).toThrow('first hand')
		expect(() =>
			updateSetup(
				{
					format: 'three',
					sides: ['Ann', 'ann', 'Cy'].map((name) => ({ name, partners: ['', ''] })),
				},
				id,
			),
		).toThrow('already playing')
	})
})

describe('Canasta records', () => {
	it('finds the best hand and counts logged canastas', () => {
		const id = addGame([
			{ id: 'a', name: 'Ann' },
			{ id: 'b', name: 'Bob' },
		])
		addHand(
			[
				{ points: 1650, breakdown: counted({ natural: 2, mixed: 1, melded: 350 }) },
				{ points: 90 },
			],
			id,
		)
		addHand(hand(400, 2000), id)
		expect(computeRecords([game(id)])).toEqual({
			bestHand: { name: 'Bob', points: 2000 },
			natural: 2,
			mixed: 1,
		})
	})
})
