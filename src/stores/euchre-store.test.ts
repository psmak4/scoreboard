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
	scoreGame,
	setRules,
	summarizeGame,
	updateTeams,
	useEuchreStore,
	DEFAULT_SCORING,
	type EuchreHand,
} from '@/stores/euchre-store'

const game = (id: string) => useEuchreStore.getState().games.get(id)!

const log = (id: string, ...hands: EuchreHand[]) => hands.forEach((h) => addHand(h, id))

beforeEach(() => {
	useEuchreStore.setState({ games: new Map() })
})

describe('Euchre scoring', () => {
	it('scores each outcome for the team that called trump', () => {
		expect(handPoints({ caller: 0, outcome: 'made' }, DEFAULT_SCORING)).toEqual([1, 0])
		expect(handPoints({ caller: 1, outcome: 'march' }, DEFAULT_SCORING)).toEqual([0, 2])
		expect(handPoints({ caller: 0, outcome: 'loner' }, DEFAULT_SCORING)).toEqual([4, 0])
		// Getting euchred gives the other team the points.
		expect(handPoints({ caller: 0, outcome: 'euchred' }, DEFAULT_SCORING)).toEqual([0, 2])
		expect(handPoints({ outcome: 'points', points: [3, -1] }, DEFAULT_SCORING)).toEqual([3, -1])
	})

	it('keeps running totals and the last hand for each team', () => {
		const id = addGame()
		log(
			id,
			{ caller: 0, outcome: 'made' },
			{ caller: 1, outcome: 'euchred' },
			{ caller: 1, outcome: 'loner' },
		)
		expect(scoreGame(game(id)).map((r) => r.totals)).toEqual([
			[1, 0],
			[3, 0],
			[3, 4],
		])
		expect(getStandings(game(id)).map((s) => [s.total, s.lastPoints])).toEqual([
			[3, 0],
			[4, 4],
		])
	})

	it('ends the game when a team reaches the target', () => {
		const id = addGame()
		log(id, { caller: 0, outcome: 'loner' }, { caller: 0, outcome: 'loner' })
		expect(getWinner(game(id))).toBeNull()
		log(id, { caller: 0, outcome: 'march' })
		expect(getWinner(game(id))?.id).toBe(game(id).teams[0].id)
		expect(() => addHand({ caller: 1, outcome: 'made' }, id)).toThrow('already over')
		expect(summarizeGame(game(id)).winnerIds).toEqual([game(id).teams[0].id])
	})

	it('keeps playing when both teams reach the target tied', () => {
		const id = addGame()
		setRules({ targetScore: 5, scoring: DEFAULT_SCORING }, id)
		log(id, { outcome: 'points', points: [5, 5] })
		expect(getWinner(game(id))).toBeNull()
		expect(summarizeGame(game(id)).progress).toBe('Tied after hand 1')
		log(id, { caller: 1, outcome: 'made' })
		expect(getWinner(game(id))?.id).toBe(game(id).teams[1].id)
	})

	it('re-scores logged outcomes when the point values change, but not typed-in points', () => {
		const id = addGame()
		log(id, { caller: 0, outcome: 'loner' }, { outcome: 'points', points: [0, 3] })
		setRules({ targetScore: 11, scoring: { ...DEFAULT_SCORING, loner: 5 } }, id)
		expect(getStandings(game(id)).map((s) => s.total)).toEqual([5, 3])
		expect(game(id).targetScore).toBe(11)
	})

	it('turns away hands and rules that can’t be logged', () => {
		const id = addGame()
		expect(() => addHand({ outcome: 'points', points: [0, 0] }, id)).toThrow('some points')
		expect(() => addHand({ outcome: 'points', points: [1.5, 0] }, id)).toThrow('whole')
		expect(() => addHand({ caller: 2 as 0, outcome: 'made' }, id)).toThrow('called trump')
		expect(() => setRules({ targetScore: 0, scoring: DEFAULT_SCORING }, id)).toThrow('Play to')
		expect(() =>
			setRules({ targetScore: 10, scoring: { ...DEFAULT_SCORING, march: -1 } }, id),
		).toThrow('March')
		expect(game(id).hands).toEqual([])
	})

	it('fixes and deletes hands', () => {
		const id = addGame()
		log(id, { caller: 0, outcome: 'made' }, { caller: 1, outcome: 'march' })
		editHand(1, { caller: 1, outcome: 'euchred' }, id)
		expect(getStandings(game(id)).map((s) => s.total)).toEqual([2, 2])
		deleteHand(2, id)
		expect(game(id).hands).toEqual([{ caller: 1, outcome: 'euchred' }])
		expect(() => editHand(5, { caller: 0, outcome: 'made' }, id)).toThrow("doesn't exist")
	})

	it('saves only the fields a hand needs', () => {
		const id = addGame()
		addHand({ caller: 0, outcome: 'made', points: [9, 9] } as unknown as EuchreHand, id)
		expect(game(id).hands[0]).toEqual({ caller: 0, outcome: 'made' })
	})
})

describe('Euchre table', () => {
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
		log(id, { caller: 0, outcome: 'made' })
		expect(nextDealer(game(id))?.name).toBe('Bob')
		log(id, { caller: 0, outcome: 'made' })
		expect(nextDealer(game(id))?.name).toBe('Cy')
		passDeal(id)
		expect(nextDealer(game(id))?.name).toBe('Dee')
		expect(nextDealer(game(id))?.team).toBe(1)
	})

	it('seats a group of four as partners across the table', () => {
		const seats = ['Ann', 'Bob', 'Cy', 'Dee'].map((name, i) => ({
			id: `p-${name}`,
			name,
			colorIndex: i,
			profileId: `p-${name}`,
		}))
		const id = addGame(seats)
		expect(game(id).teams.map((t) => t.players)).toEqual([
			['Ann', 'Cy'],
			['Bob', 'Dee'],
		])
		const summary = summarizeGame(game(id))
		expect(summary.players.map((p) => p.name)).toEqual(['Ann + Cy', 'Bob + Dee'])
		expect(summary.players[0].profileId).toBe('p-Ann+p-Cy')
	})

	it('rematches with the same teams, target and point values', () => {
		const id = addGame()
		updateTeams(
			[
				{ name: 'Sharks', players: ['Ann', 'Cy'] },
				{ name: 'Jets', players: ['Bob', 'Dee'] },
			],
			id,
		)
		setRules({ targetScore: 11, scoring: { ...DEFAULT_SCORING, loner: 5 } }, id)
		const rematch = game(addGame(summarizeGame(game(id)).players))
		expect(rematch.teams.map((t) => t.name)).toEqual(['Sharks', 'Jets'])
		expect(rematch.teams[0].id).not.toBe(game(id).teams[0].id)
		expect(rematch.targetScore).toBe(11)
		expect(rematch.scoring.loner).toBe(5)
		expect(rematch.hands).toEqual([])
	})
})

describe('Euchre records', () => {
	it('counts loners and euchres and names the team with the most', () => {
		const id = addGame()
		log(
			id,
			{ caller: 0, outcome: 'loner' },
			{ caller: 0, outcome: 'loner' },
			{ caller: 1, outcome: 'loner' },
			{ caller: 0, outcome: 'euchred' },
		)
		expect(computeRecords([game(id)])).toEqual({
			loners: { count: 3, leader: 'Team 1' },
			euchres: { count: 1, leader: 'Team 2' },
		})
		expect(computeRecords([])).toEqual({
			loners: { count: 0, leader: null },
			euchres: { count: 0, leader: null },
		})
	})
})
