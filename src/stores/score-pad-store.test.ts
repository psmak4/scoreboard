import { beforeEach, describe, expect, it } from 'vitest'
import { computeStats, summaryStandings } from '@/lib/game-summary'
import { shareResult } from '@/lib/share-result'
import {
	DEFAULT_SETUP,
	addGame,
	addPlayer,
	addRound,
	deleteRound,
	editRound,
	endGame,
	getRecords,
	getWinners,
	isGameOver,
	keepPlaying,
	playAgain,
	rankPlayers,
	scorePlayers,
	setSetup,
	summarizeGame,
	useScorePadStore,
	type ScorePadSetup,
} from '@/stores/score-pad-store'

const game = (id: string) => useScorePadStore.getState().games.get(id)!
const totals = (id: string) => scorePlayers(game(id)).map((p) => p.total)
const winners = (id: string) => getWinners(game(id)).map((p) => p.name)

const withSetup = (setup: Partial<ScorePadSetup>) => {
	const id = addGame([], { ...DEFAULT_SETUP, ...setup })
	addPlayer('Ann', id)
	addPlayer('Bob', id)
	return id
}

beforeEach(() => {
	useScorePadStore.setState({ games: new Map() })
})

describe('Score pad store', () => {
	it('starts open-ended with high wins, and only ends when the players call it', () => {
		const id = withSetup({})
		expect(game(id)).toMatchObject({ title: '', lowWins: false, goal: 'open' })
		expect(() => endGame(id)).toThrow('Score a round')
		addRound([10, 4], id)
		addRound([-3, 2], id)
		expect(totals(id)).toEqual([7, 6])
		expect(isGameOver(game(id))).toBe(false)
		endGame(id)
		expect(winners(id)).toEqual(['Ann'])
		expect(game(id).completedAt).toBeInstanceOf(Date)
		expect(() => addRound([1, 1], id)).toThrow('already over')
		keepPlaying(id)
		expect(isGameOver(game(id))).toBe(false)
		expect(game(id).completedAt).toBeUndefined()
	})

	it('ends on a target and crowns the lowest total when low wins', () => {
		const id = withSetup({ lowWins: true, goal: 'target', targetScore: 50 })
		addRound([20, 30], id)
		expect(isGameOver(game(id))).toBe(false)
		addRound([20, 25], id)
		expect(winners(id)).toEqual(['Ann'])
		expect(rankPlayers(game(id)).map(({ player, rank }) => [player.name, rank])).toEqual([
			['Ann', 1],
			['Bob', 2],
		])
	})

	it('ends after the set rounds and shares a tie', () => {
		const id = withSetup({ goal: 'rounds', roundCount: 2 })
		addRound([5, 3], id)
		addRound([1, 3], id)
		expect(winners(id)).toEqual(['Ann', 'Bob'])
		// Deleting a round reopens it.
		deleteRound(2, id)
		expect(isGameOver(game(id))).toBe(false)
		expect(() => setSetup({ ...game(id), roundCount: 0 }, id)).toThrow('1 to 100 rounds')
	})

	it("won't set fewer rounds than are played", () => {
		const id = withSetup({})
		addRound([1, 1], id)
		addRound([1, 1], id)
		expect(() => setSetup({ ...game(id), goal: 'rounds', roundCount: 1 }, id)).toThrow(
			'2 rounds are already played',
		)
		setSetup({ ...game(id), goal: 'rounds', roundCount: 2, title: '  Wingspan ' }, id)
		expect(game(id).title).toBe('Wingspan')
		expect(isGameOver(game(id))).toBe(true)
	})

	it('lets late arrivals join, counting missed rounds as 0, and takes blanks as sat out', () => {
		const id = withSetup({})
		addRound([4, 6], id)
		addPlayer('Cy', id)
		expect(game(id).players[2].scores).toEqual([null])
		addRound([1, null, 9], id)
		expect(totals(id)).toEqual([5, 6, 9])
		expect(() => addRound([null, null, null], id)).toThrow('at least one score')
		expect(() => addRound([1.5, 0, 0], id)).toThrow('whole numbers')
		expect(() => addRound([2_000_000, 0, 0], id)).toThrow('looks like a typo')
		editRound(1, [4, 6, 2], id)
		expect(totals(id)).toEqual([5, 6, 11])
	})

	it('summarizes with its own name and direction, so standings and sharing follow it', () => {
		const id = withSetup({ title: 'Golf-ish', lowWins: true, goal: 'rounds', roundCount: 1 })
		addRound([3, 8], id)
		const summary = summarizeGame(game(id))
		expect(summary).toMatchObject({ title: 'Golf-ish', lowWins: true })
		expect(summary.progress).toBe('1 of 1 round played')
		expect(summarizeGame({ ...game(id), title: '' }).title).toBeUndefined()
		// The landing page treats the pad as high-wins; the summary overrides it.
		expect(summaryStandings(summary).map((p) => p.name)).toEqual(['Ann', 'Bob'])
		expect(computeStats([summary]).biggestWin?.margin).toBe(5)
		const result = shareResult({ name: 'Any other game', path: '/score-pad' }, summary)
		expect(result?.game).toMatchObject({ name: 'Golf-ish', lowWins: true })
		expect(result?.winners.map((p) => p.name)).toEqual(['Ann'])
	})

	it('plays again with the same players and setup', () => {
		const id = withSetup({ title: 'Wingspan', goal: 'target', targetScore: 80 })
		addRound([90, 10], id)
		const next = game(playAgain(id)!)
		expect(next).toMatchObject({
			title: 'Wingspan',
			goal: 'target',
			targetScore: 80,
			rounds: 0,
		})
		expect(next.players.map((p) => p.name)).toEqual(['Ann', 'Bob'])
	})

	it('counts the most-played names and the rounds scored', () => {
		const a = withSetup({ title: 'Wingspan' })
		addRound([1, 2], a)
		withSetup({ title: 'wingspan' })
		withSetup({ title: 'Catan' })
		withSetup({})
		expect(getRecords(useScorePadStore.getState().games.values())).toEqual({
			favorite: { title: 'Wingspan', count: 2 },
			titles: 2,
			rounds: 1,
		})
	})
})
