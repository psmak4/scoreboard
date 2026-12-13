import { beforeEach, describe, expect, it } from 'vitest'
import {
	addGame,
	addHand,
	getStandings,
	getWinner,
	scoreGame,
	scoreTeamHand,
	setTargetScore,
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
