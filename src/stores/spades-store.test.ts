import { beforeEach, describe, expect, it } from 'vitest'
import {
	addGame,
	playAgain,
	addHand,
	computeRecords,
	getStandings,
	getWinner,
	scoreGame,
	scoreTeamHand,
	setTargetScore,
	summarizeGame,
	teamLabel,
	updateTeams,
	useSpadesStore,
	type SpadesHand,
} from '@/stores/spades-store'

const game = (id: string) => useSpadesStore.getState().games.get(id)!

beforeEach(() => {
	useSpadesStore.setState({ games: new Map() })
})

describe('Spades scoring', () => {
	it('scores made bids, sets and nils', () => {
		expect(scoreTeamHand({ bid: 4, tricks: 6, nils: [] })).toEqual({
			points: 42,
			bags: 2,
			madeBid: true,
		})
		expect(scoreTeamHand({ bid: 5, tricks: 4, nils: [] })).toEqual({
			points: -50,
			bags: 0,
			madeBid: false,
		})
		// A failed nil's tricks are bags and don't help the partner's bid.
		expect(
			scoreTeamHand({ bid: 4, tricks: 5, nils: [{ seat: 1, blind: false, tricks: 2 }] }),
		).toEqual({
			points: -40 + 2 - 100,
			bags: 2,
			madeBid: false,
		})
		expect(
			scoreTeamHand({
				bid: 0,
				tricks: 0,
				nils: [
					{ seat: 0, blind: true, tricks: 0 },
					{ seat: 1, blind: false, tricks: 0 },
				],
			}).points,
		).toBe(300)
	})

	it('takes 100 off at 10 bags and carries the rest', () => {
		const id = addGame()
		const hand: SpadesHand = [
			{ bid: 1, tricks: 7, nils: [] },
			{ bid: 6, tricks: 6, nils: [] },
		]
		addHand(hand, id)
		addHand(hand, id)
		const [team1] = scoreGame(game(id))
		expect(team1.map((r) => [r.points, r.bagPenalty, r.bagsCarried, r.total])).toEqual([
			[16, false, 6, 16],
			[16 - 100, true, 2, -68],
		])
		expect(getStandings(game(id))[0]).toMatchObject({ total: -68, bagsCarried: 2 })
	})

	it('ends at the target unless the scores tie', () => {
		const id = addGame()
		setTargetScore(100, id)
		addHand(
			[
				{ bid: 7, tricks: 7, nils: [] },
				{ bid: 6, tricks: 6, nils: [] },
			],
			id,
		)
		addHand(
			[
				{ bid: 6, tricks: 6, nils: [] },
				{ bid: 7, tricks: 7, nils: [] },
			],
			id,
		)
		expect(getWinner(game(id))).toBeNull()
		addHand(
			[
				{ bid: 7, tricks: 7, nils: [] },
				{ bid: 6, tricks: 6, nils: [] },
			],
			id,
		)
		expect(getWinner(game(id))?.name).toBe('Team 1')
	})

	it('validates hands and team names', () => {
		const id = addGame()
		expect(() =>
			addHand(
				[
					{ bid: 3, tricks: 6, nils: [] },
					{ bid: 3, tricks: 6, nils: [] },
				],
				id,
			),
		).toThrow('add up to 13')
		expect(() =>
			updateTeams(
				[
					{ name: 'Us', players: ['', ''] },
					{ name: 'us', players: ['', ''] },
				],
				id,
			),
		).toThrow('different names')
		updateTeams(
			[
				{ name: ' Us ', players: [' Ann', ''] },
				{ name: 'Them', players: ['', ''] },
			],
			id,
		)
		expect(game(id).teams[0]).toMatchObject({ name: 'Us', players: ['Ann', ''], colorIndex: 0 })
		expect(game(id).teams[1].colorIndex).toBe(3)
	})
})

const hand = (aBid: number, aTricks: number, bBid: number): SpadesHand => [
	{ bid: aBid, tricks: aTricks, nils: [] },
	{ bid: bBid, tricks: 13 - aTricks, nils: [] },
]

describe('Spades landing page', () => {
	it('names default teams after their partners', () => {
		const id = addGame()
		expect(teamLabel(game(id).teams[0])).toBe('Team 1')
		updateTeams(
			[
				{ name: 'Team 1', players: ['Ann', 'Bob'] },
				{ name: 'Sharks', players: ['Cy', 'Di'] },
			],
			id,
		)
		const [a, b] = game(id).teams
		expect(teamLabel(a)).toBe('Ann + Bob')
		expect(teamLabel(b)).toBe('Sharks')
	})

	it('summarizes teams, progress and the winner', () => {
		const id = addGame()
		expect(summarizeGame(game(id)).progress).toBe('To 500 · Not started')
		setTargetScore(100, id)
		addHand(hand(6, 7, 6), id)
		let summary = summarizeGame(game(id))
		expect(summary.progress).toBe('Hand 1 played')
		expect(summary.players.map((p) => p.score)).toEqual([61, 60])
		expect(summary.winnerIds).toEqual([])
		addHand(hand(5, 6, 6), id)
		summary = summarizeGame(game(id))
		expect(summary.players.map((p) => p.score)).toEqual([112, 121])
		expect(summary.winnerIds).toEqual([game(id).teams[1].id])
	})

	it('reports a tie at the target', () => {
		const id = addGame()
		setTargetScore(100, id)
		addHand(hand(6, 6, 7), id)
		addHand(hand(7, 7, 6), id)
		expect(summarizeGame(game(id)).progress).toBe('Tied after hand 2')
	})

	it('rematches with the same teams, partners and colors', () => {
		const first = addGame()
		updateTeams(
			[
				{ name: 'Sharks', players: ['Ann', 'Bob'] },
				{ name: 'Jets', players: ['Cy', ''] },
			],
			first,
		)
		const rematch = addGame(summarizeGame(game(first)).players)
		const teams = game(rematch).teams
		expect(teams.map((t) => [t.name, t.players, t.colorIndex])).toEqual([
			['Sharks', ['Ann', 'Bob'], 0],
			['Jets', ['Cy', ''], 3],
		])
		expect(teams[0].id).not.toBe(game(first).teams[0].id)
		expect(game(rematch).hands).toEqual([])
	})

	it('finds the best hand and counts nils made', () => {
		const id = addGame()
		addHand(
			[
				{ bid: 4, tricks: 5, nils: [{ seat: 1, blind: true, tricks: 0 }] },
				{ bid: 3, tricks: 8, nils: [{ seat: 0, blind: false, tricks: 1 }] },
			],
			id,
		)
		addHand(hand(3, 3, 9), id)
		expect(computeRecords(useSpadesStore.getState().games.values())).toEqual({
			bestHand: { name: 'Team 1', points: 241 },
			nilsMade: 1,
			blindNilsMade: 1,
		})
		expect(computeRecords([])).toEqual({ bestHand: null, nilsMade: 0, blindNilsMade: 0 })
	})
})

describe('Spades play again', () => {
	it('copies both teams and the target into a fresh game', () => {
		const id = addGame()
		updateTeams(
			[
				{ name: 'Sharks', players: ['Ann', 'Cy'] },
				{ name: 'Jets', players: ['Bob', 'Dee'] },
			],
			id,
		)
		setTargetScore(300, id)
		const next = playAgain(id)!
		expect(game(next).targetScore).toBe(300)
		expect(game(next).hands).toEqual([])
		expect(game(next).teams.map((t) => [t.name, t.players, t.colorIndex])).toEqual(
			game(id).teams.map((t) => [t.name, t.players, t.colorIndex]),
		)
		expect(game(next).teams[0].id).not.toBe(game(id).teams[0].id)
	})
})
