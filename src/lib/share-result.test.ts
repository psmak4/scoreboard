import { describe, expect, it } from 'vitest'
import type { GameSummary, SummaryPlayer } from '@/lib/game-summary'
import {
	SHARE_SITE_LABEL,
	resultHeadline,
	shareFileName,
	shareResult,
	shareText,
	shareTextWithLink,
	shareUrl,
} from '@/lib/share-result'

const player = (id: string, name: string, score: number, extra: Partial<SummaryPlayer> = {}) => ({
	id,
	name,
	colorIndex: 0,
	score,
	...extra,
})

const summary = (players: SummaryPlayer[], winnerIds: string[]): GameSummary => ({
	id: 'g1',
	createdAt: new Date(2026, 11, 13),
	updatedAt: new Date(2026, 11, 13),
	players,
	winnerIds,
	progress: 'Round 9',
})

const nertz = { name: 'Nertz', path: '/nertz' }
const golf = { name: 'Golf', path: '/golf', lowWins: true }

describe('shareResult', () => {
	it('is null until someone wins', () => {
		expect(shareResult(nertz, summary([player('a', 'Ann', 40)], []))).toBeNull()
	})

	it('puts the standings best first', () => {
		const result = shareResult(
			golf,
			summary([player('a', 'Ann', 41), player('b', 'Bob', 32), player('c', 'Cy', 50)], ['b']),
		)!
		expect(result.standings.map((p) => p.name)).toEqual(['Bob', 'Ann', 'Cy'])
		expect(result.winners.map((p) => p.name)).toEqual(['Bob'])
	})
})

describe('resultHeadline', () => {
	it('names the winner and the score against the runner-up', () => {
		const result = shareResult(
			nertz,
			summary(
				[player('a', 'Ann', 98), player('p', 'Preston', 112), player('c', 'Cy', -4)],
				['p'],
			),
		)!
		expect(resultHeadline(result)).toBe('Preston won Nertz 112 to 98 🏆')
	})

	it('reads low-wins games the same way', () => {
		const result = shareResult(
			golf,
			summary([player('a', 'Ann', 41), player('b', 'Bob', -3)], ['b']),
		)!
		expect(resultHeadline(result)).toBe('Bob won Golf −3 to 41 🏆')
	})

	it('calls a shared win a tie', () => {
		const result = shareResult(
			golf,
			summary(
				[
					player('a', 'Ann', 32),
					player('b', 'Bob', 32),
					player('c', 'Cy', 32),
					player('d', 'Di', 40),
				],
				['a', 'b', 'c'],
			),
		)!
		expect(resultHeadline(result)).toBe('Ann, Bob and Cy tied for the win in Golf at 32 🏆')
	})

	it('works for a solo game', () => {
		const result = shareResult(
			{ name: 'Yahtzee', path: '/yahtzee' },
			summary([player('a', 'Ann', 254)], ['a']),
		)!
		expect(resultHeadline(result)).toBe('Ann scored 254 in Yahtzee 🏆')
	})
})

describe('share text', () => {
	const result = shareResult(
		nertz,
		summary([player('a', 'Ann', 98), player('p', 'Preston', 112)], ['p']),
	)!

	it('links to the game on the public site', () => {
		expect(shareUrl('/nertz')).toBe('https://thescoreboard.games/nertz')
		expect(SHARE_SITE_LABEL).toBe('thescoreboard.games')
		expect(shareText(result)).toEqual({
			title: 'Nertz results',
			text: 'Preston won Nertz 112 to 98 🏆\nKept score with Scoreboard',
			url: 'https://thescoreboard.games/nertz',
		})
	})

	it('puts the link in the copied text', () => {
		expect(shareTextWithLink(result)).toBe(
			'Preston won Nertz 112 to 98 🏆\nKept score with Scoreboard https://thescoreboard.games/nertz',
		)
	})

	it('names the image after the game', () => {
		expect(shareFileName({ name: 'Phase 10', path: '/phase10' })).toBe('phase-10-results.png')
		expect(shareFileName({ name: 'Skip-Bo', path: '/skipbo' })).toBe('skip-bo-results.png')
	})
})
