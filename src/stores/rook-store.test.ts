import { beforeEach, describe, expect, it } from 'vitest'
import {
	addGame,
	addHand,
	computeRecords,
	deleteHand,
	editHand,
	getStandings,
	getWinner,
	handPoints,
	nextDealer,
	passDeal,
	playAgain,
	scoreGame,
	setRules,
	summarizeGame,
	updateTeams,
	useRookStore,
	type RookHand,
} from '@/stores/rook-store'

const game = (id: string) => useRookStore.getState().games.get(id)!

const log = (id: string, ...hands: RookHand[]) => hands.forEach((h) => addHand(h, id))

const rules = { targetScore: 300, deck: 120, minBid: 70 } as const

beforeEach(() => {
	useRookStore.setState({ games: new Map() })
})

describe('Rook scoring', () => {
	it('gives each team its counters when the bid is made', () => {
		expect(handPoints({ bidder: 0, bid: 80, points: 85 }, 120)).toEqual([85, 35])
		expect(handPoints({ bidder: 1, bid: 120, points: 120 }, 120)).toEqual([0, 120])
		expect(handPoints({ bidder: 0, bid: 100, points: 100 }, 180)).toEqual([100, 80])
	})

	it('takes the bid away from a set team, and the other team still scores', () => {
		expect(handPoints({ bidder: 0, bid: 90, points: 85 }, 120)).toEqual([-90, 35])
		expect(handPoints({ bidder: 1, bid: 150, points: 140 }, 200)).toEqual([60, -150])
	})

	it('keeps running totals and the last hand for each team', () => {
		const id = addGame()
		log(
			id,
			{ bidder: 0, bid: 70, points: 80 },
			{ bidder: 1, bid: 100, points: 60 },
			{ bidder: 1, bid: 75, points: 120 },
		)
		expect(scoreGame(game(id)).map((r) => r.totals)).toEqual([
			[80, 40],
			[140, -60],
			[140, 60],
		])
		expect(getStandings(game(id)).map((s) => [s.total, s.lastPoints])).toEqual([
			[140, 0],
			[60, 120],
		])
	})

	it('ends the game when a team reaches the target', () => {
		const id = addGame()
		log(id, { bidder: 0, bid: 120, points: 120 }, { bidder: 0, bid: 120, points: 120 })
		expect(getWinner(game(id))).toBeNull()
		log(id, { bidder: 0, bid: 70, points: 70 })
		expect(getWinner(game(id))?.id).toBe(game(id).teams[0].id)
		expect(() => addHand({ bidder: 1, bid: 70, points: 70 }, id)).toThrow('already over')
		expect(summarizeGame(game(id)).winnerIds).toEqual([game(id).teams[0].id])
	})

	it('keeps playing when both teams reach the target tied', () => {
		const id = addGame()
		setRules({ ...rules, targetScore: 60 }, id)
		log(id, { bidder: 0, bid: 70, points: 60 })
		// Set: Team 1 −70, Team 2 takes the other 60 and reaches the target.
		expect(getWinner(game(id))?.id).toBe(game(id).teams[1].id)

		const tied = addGame()
		setRules({ ...rules, targetScore: 100 }, tied)
		log(tied, { bidder: 0, bid: 70, points: 70 }, { bidder: 1, bid: 70, points: 70 })
		// 70 + 50 = 120 each.
		expect(getWinner(game(tied))).toBeNull()
		expect(summarizeGame(game(tied)).progress).toBe('Tied after hand 2')
	})

	it('turns away bids and points no real hand can have', () => {
		const id = addGame()
		expect(() => addHand({ bidder: 0, bid: 65, points: 70 }, id)).toThrow('Bids go up in 5s')
		expect(() => addHand({ bidder: 0, bid: 125, points: 70 }, id)).toThrow('Bids go up')
		expect(() => addHand({ bidder: 0, bid: 72, points: 70 }, id)).toThrow('Bids go up')
		expect(() => addHand({ bidder: 0, bid: 70, points: 125 }, id)).toThrow('points go in 5s')
		expect(() => addHand({ bidder: 0, bid: 70, points: 33 }, id)).toThrow('points go in 5s')
		expect(() => addHand({ bidder: 0, bid: 70, points: -5 }, id)).toThrow('points go in 5s')
		expect(() => addHand({ bidder: 2 as 0, bid: 70, points: 70 }, id)).toThrow('won the bid')
		expect(game(id).hands).toEqual([])
		// The bigger decks allow bigger bids and points.
		setRules({ ...rules, deck: 200, minBid: 100 }, id)
		expect(() => addHand({ bidder: 0, bid: 95, points: 70 }, id)).toThrow('from 100 to 200')
		addHand({ bidder: 0, bid: 200, points: 200 }, id)
		expect(getStandings(game(id)).map((s) => s.total)).toEqual([200, 0])
	})

	it('fixes and deletes hands', () => {
		const id = addGame()
		log(id, { bidder: 0, bid: 70, points: 80 }, { bidder: 1, bid: 90, points: 95 })
		editHand(1, { bidder: 1, bid: 80, points: 75 }, id)
		expect(getStandings(game(id)).map((s) => s.total)).toEqual([45 + 25, -80 + 95])
		deleteHand(2, id)
		expect(game(id).hands).toEqual([{ bidder: 1, bid: 80, points: 75 }])
		expect(() => editHand(5, { bidder: 0, bid: 70, points: 70 }, id)).toThrow("doesn't exist")
	})

	it('saves only the fields a hand needs', () => {
		const id = addGame()
		addHand({ bidder: 0, bid: 70, points: 70, extra: 1 } as unknown as RookHand, id)
		expect(game(id).hands[0]).toEqual({ bidder: 0, bid: 70, points: 70 })
	})
})

describe('Rook rules', () => {
	it('starts with the official rules: 120 points a hand, bids from 70, to 300', () => {
		const g = game(addGame())
		expect([g.deck, g.minBid, g.targetScore]).toEqual([120, 70, 300])
	})

	it('checks the target, the deck and the lowest bid', () => {
		const id = addGame()
		expect(() => setRules({ ...rules, targetScore: 0 }, id)).toThrow('Play to')
		expect(() => setRules({ ...rules, deck: 150 as 120 }, id)).toThrow('deck')
		expect(() => setRules({ ...rules, minBid: 72 }, id)).toThrow('lowest bid')
		expect(() => setRules({ ...rules, minBid: 125 }, id)).toThrow('lowest bid')
		log(id, { bidder: 0, bid: 80, points: 80 })
		expect(() => setRules({ ...rules, deck: 180 }, id)).toThrow('can’t change')
		expect(() => setRules({ ...rules, minBid: 85 }, id)).toThrow('Hand 1')
		setRules({ ...rules, targetScore: 500, minBid: 80 }, id)
		expect([game(id).targetScore, game(id).minBid]).toEqual([500, 80])
	})

	it('starts new tables with the newest game’s rules', () => {
		const id = addGame()
		setRules({ targetScore: 500, deck: 180, minBid: 100 }, id)
		const next = game(addGame())
		expect([next.deck, next.minBid, next.targetScore]).toEqual([180, 100, 500])
	})
})

describe('Rook table', () => {
	it('passes the deal to the left once all four partners have names', () => {
		const id = addGame()
		expect(nextDealer(game(id))).toBeNull()
		updateTeams(
			[
				{ name: 'Team 1', players: ['Ann', 'Cy'] },
				{ name: 'Team 2', players: ['Bob', 'Dee'] },
			],
			id,
		)
		expect(nextDealer(game(id))?.name).toBe('Ann')
		log(id, { bidder: 0, bid: 70, points: 70 })
		expect(nextDealer(game(id))?.name).toBe('Bob')
		passDeal(id)
		expect(nextDealer(game(id))?.name).toBe('Cy')
	})

	it('seats a group of four as partners across the table', () => {
		const seats = ['Ann', 'Bob', 'Cy', 'Dee'].map((name, i) => ({
			id: `p-${name}`,
			name,
			colorIndex: i,
			profileId: `p-${name}`,
		}))
		const id = addGame(seats)
		const summary = summarizeGame(game(id))
		expect(summary.players.map((p) => p.name)).toEqual(['Ann + Cy', 'Bob + Dee'])
		expect(summary.players[0].profileId).toBe('p-Ann+p-Cy')
	})

	it('rematches and plays again with the same teams and rules', () => {
		const id = addGame()
		updateTeams(
			[
				{ name: 'Birds', players: ['Ann', 'Cy'] },
				{ name: 'Nest', players: ['Bob', 'Dee'] },
			],
			id,
		)
		setRules({ targetScore: 500, deck: 200, minBid: 100 }, id)
		addGame() // a newer game with other rules shouldn't leak into the rematch
		setRules({ ...rules }, [...useRookStore.getState().games.keys()].at(-1)!)

		const rematch = game(addGame(summarizeGame(game(id)).players))
		expect(rematch.teams.map((t) => t.name)).toEqual(['Birds', 'Nest'])
		expect(rematch.teams[0].id).not.toBe(game(id).teams[0].id)
		expect([rematch.deck, rematch.minBid, rematch.targetScore]).toEqual([200, 100, 500])

		const again = game(playAgain(id)!)
		expect(again.teams.map((t) => t.players)).toEqual([
			['Ann', 'Cy'],
			['Bob', 'Dee'],
		])
		expect([again.deck, again.minBid, again.targetScore]).toEqual([200, 100, 500])
		expect(again.hands).toEqual([])
	})
})

describe('Rook records', () => {
	it('finds the biggest bid made and counts the sets', () => {
		const id = addGame()
		log(
			id,
			{ bidder: 0, bid: 95, points: 100 },
			{ bidder: 1, bid: 110, points: 105 },
			{ bidder: 1, bid: 120, points: 0 },
			{ bidder: 0, bid: 115, points: 110 },
		)
		expect(computeRecords([game(id)])).toEqual({
			bestBid: { bid: 95, team: 'Team 1' },
			sets: { count: 3, leader: 'Team 1' },
		})
		expect(computeRecords([])).toEqual({ bestBid: null, sets: { count: 0, leader: null } })
	})
})
