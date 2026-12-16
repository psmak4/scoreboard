import { describe, expect, it } from 'vitest'
import {
	computeStats,
	findGameInProgress,
	findLastTable,
	sortStandings,
	type GameSummary,
	type SummaryPlayer,
} from '@/lib/game-summary'

const player = (id: string, score: number, name = id): SummaryPlayer => ({
	id,
	name,
	colorIndex: 0,
	score,
})

const summary = (day: number, players: SummaryPlayer[], winnerIds: string[] = []): GameSummary => ({
	id: `game-${day}`,
	createdAt: new Date(2026, 11, day),
	updatedAt: new Date(2026, 11, day),
	players,
	winnerIds,
	progress: '',
})

describe('game summaries', () => {
	const games = [
		summary(1, [player('a1', 120, 'Ann'), player('b1', 80, 'Bob')], ['a1']),
		summary(2, [player('a2', 60, 'ann'), player('b2', 101, 'Bob')], ['b2']),
		summary(3, [player('a3', 150, 'Ann'), player('c3', 40, 'Cy')], ['a3']),
		summary(4, [player('a4', 30, 'Ann'), player('d4', 12, 'Dee')]),
		summary(5, []),
	]

	it('finds the newest unfinished game and the newest table with players', () => {
		expect(findGameInProgress(games)?.id).toBe('game-5')
		expect(findLastTable(games).map((p) => p.name)).toEqual(['Ann', 'Dee'])
		expect(findLastTable([])).toEqual([])
	})

	it('counts games, names the latest champ and the biggest win', () => {
		const stats = computeStats(games)
		expect(stats.saved).toBe(5)
		expect(stats.finished).toBe(3)
		expect(stats.champs.map((p) => p.name)).toEqual(['Ann'])
		expect(stats.biggestWin).toMatchObject({ winner: { name: 'Ann' }, margin: 110 })
	})

	it('ranks the leaderboard by wins, matching names across games regardless of case', () => {
		expect(computeStats(games).leaderboard).toEqual([
			{ name: 'Ann', colorIndex: 0, wins: 2, played: 3 },
			{ name: 'Bob', colorIndex: 0, wins: 1, played: 2 },
		])
	})

	it('measures margins from the bottom when low scores win, and skips shared wins', () => {
		const golf = [
			summary(1, [player('a', 20), player('b', 35), player('c', 50)], ['a']),
			summary(2, [player('a', 30), player('b', 30)], ['a', 'b']),
		]
		const stats = computeStats(golf, { lowWins: true })
		expect(stats.biggestWin).toMatchObject({ winner: { id: 'a' }, margin: 15 })
		expect(stats.champs.map((p) => p.id)).toEqual(['a', 'b'])
	})

	it('has no champ or biggest win before any game is finished', () => {
		const stats = computeStats([summary(1, [player('a', 10)])])
		expect(stats).toMatchObject({ finished: 0, champs: [], biggestWin: null, leaderboard: [] })
	})
})

describe('ranked standings', () => {
	it('sorts by rank before points and skips wins taken on more points', () => {
		const ranked = [
			{ id: 'b', name: 'Bob', colorIndex: 1, score: 10, rank: 2 },
			{ id: 'a', name: 'Ann', colorIndex: 0, score: 60, rank: 1 },
		]
		expect(sortStandings(ranked, { lowWins: true }).map((p) => p.id)).toEqual(['a', 'b'])
		const game: GameSummary = {
			id: 'g',
			createdAt: new Date(2026, 0, 1),
			updatedAt: new Date(2026, 0, 1),
			players: ranked,
			winnerIds: ['a'],
			progress: '',
		}
		expect(computeStats([game], { lowWins: true }).biggestWin).toBeNull()
	})
})

describe('game order helpers', () => {
	const g = (id: string, created: number, played: number, players: string[] = []) => ({
		id,
		createdAt: new Date(2026, 11, created),
		updatedAt: new Date(2026, 11, played),
		players: players.map((p) => ({ id: p })),
	})

	it('sorts oldest started first', async () => {
		const { oldestFirst } = await import('@/lib/game-summary')
		expect(oldestFirst([g('b', 3, 3), g('a', 1, 9)]).map((x) => x.id)).toEqual(['a', 'b'])
	})

	it('finds the last game played by any of the table', async () => {
		const { lastGameWith } = await import('@/lib/game-summary')
		const games = [
			g('old', 1, 2, ['p1']),
			g('new', 2, 5, ['p1', 'p2']),
			g('other', 3, 9, ['p3']),
		]
		expect(lastGameWith(games, ['p1'])?.id).toBe('new')
		expect(lastGameWith(games, ['nobody'])).toBeUndefined()
	})
})
