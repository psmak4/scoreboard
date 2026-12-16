import { describe, expect, it } from 'vitest'
import {
	filterHistory,
	historyPlayers,
	parseStatusFilter,
	recentSavedGames,
} from '@/lib/game-history'
import type { GameSummary, SummaryPlayer } from '@/lib/game-summary'

const player = (id: string, name: string, profileId?: string): SummaryPlayer => ({
	id,
	name,
	colorIndex: 0,
	score: 0,
	...(profileId ? { profileId } : {}),
})

const summary = (day: number, players: SummaryPlayer[], winnerIds: string[] = []): GameSummary => ({
	id: `game-${day}`,
	createdAt: new Date(2026, 11, day),
	updatedAt: new Date(2026, 11, day),
	players,
	winnerIds,
	progress: '',
})

// Newest first, as the pages sort them.
const games = [
	summary(9, [player('a9', 'Annie', 'p-ann'), player('b9', 'Bob')]),
	summary(8, [player('a8', 'Ann', 'p-ann'), player('c8', 'Cy')], ['a8']),
	summary(7, [player('b7', 'bob'), player('c7', 'Cy')], ['c7']),
	summary(6, [player('d6', 'Dee')]),
	summary(5, [player('d5', 'Dee')], ['d5']),
	summary(4, []),
]

describe('game history', () => {
	it('shows the newest few saved games, leaving out the one to continue', () => {
		const { recent, total } = recentSavedGames(games, 'game-9')
		expect(recent.map((s) => s.id)).toEqual(['game-8', 'game-7', 'game-6', 'game-5'])
		expect(total).toBe(5)

		expect(recentSavedGames(games, undefined, 2)).toEqual({
			recent: games.slice(0, 2),
			total: 6,
		})
		expect(recentSavedGames([games[0]], 'game-9')).toEqual({ recent: [], total: 0 })
	})

	it('lists everyone who played, matched across games, most games first', () => {
		const players = historyPlayers(games)
		expect(players.map((p) => [p.name, p.games])).toEqual([
			// Saved player Ann goes by her newest name; Bob matches "bob" by name.
			['Annie', 2],
			['Bob', 2],
			['Cy', 2],
			['Dee', 2],
		])
		expect(players[0]).toMatchObject({ key: 'profile:p-ann', profileId: 'p-ann' })
		expect(players[1].key).toBe('name:bob')
	})

	it('filters by status and by player', () => {
		const ids = (list: GameSummary[]) => list.map((s) => s.id)
		expect(ids(filterHistory(games, {}))).toEqual(ids(games))
		expect(ids(filterHistory(games, { status: 'finished' }))).toEqual([
			'game-8',
			'game-7',
			'game-5',
		])
		expect(ids(filterHistory(games, { status: 'playing' }))).toEqual([
			'game-9',
			'game-6',
			'game-4',
		])
		expect(ids(filterHistory(games, { player: 'profile:p-ann' }))).toEqual(['game-9', 'game-8'])
		expect(ids(filterHistory(games, { status: 'finished', player: 'name:bob' }))).toEqual([
			'game-7',
		])
		expect(filterHistory(games, { player: 'name:nobody' })).toEqual([])
	})

	it('reads an unknown status as all', () => {
		expect(parseStatusFilter('finished')).toBe('finished')
		expect(parseStatusFilter('playing')).toBe('playing')
		expect(parseStatusFilter('nope')).toBe('all')
		expect(parseStatusFilter(null)).toBe('all')
	})
})
