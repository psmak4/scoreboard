import { describe, expect, it } from 'vitest'
import {
	MAX_QUEUED,
	appendToQueue,
	cleanPath,
	cleanReferrer,
	cleanUrl,
	errorFromInfo,
	errorInfo,
	gameFromPath,
	gameFromStorageKey,
	parseQueue,
	scrubProperties,
	shouldRun,
	type QueuedEvent,
} from '@/lib/analytics'
import { GAMES } from '@/lib/games'

const ID = '3f2b8c1e-9a4d-4e6f-8b21-0c5d7e9f1a2b'

describe('analytics', () => {
	it('only runs on the live site, in a production build, in a real browser', () => {
		const live = { prod: true, hostname: 'thescoreboard.games', webdriver: false }
		expect(shouldRun(live)).toBe(true)
		expect(shouldRun({ ...live, prod: false })).toBe(false)
		expect(shouldRun({ ...live, webdriver: true })).toBe(false)
		expect(shouldRun({ ...live, hostname: 'localhost' })).toBe(false)
		expect(
			shouldRun({ ...live, hostname: 'deploy-preview-47--the-scoreboard-app.netlify.app' }),
		).toBe(false)
		// Tests themselves: Node, no browser.
		expect(shouldRun()).toBe(false)
	})

	it('counts every saved game as one page and keeps queries off the wire', () => {
		expect(cleanPath(`/nertz/${ID}`)).toBe('/nertz/:id')
		expect(cleanUrl(`https://thescoreboard.games/nertz/games?player=Grandma%20Jo#top`)).toBe(
			'https://thescoreboard.games/nertz/games',
		)
		expect(cleanUrl(`https://thescoreboard.games/golf/${ID.toUpperCase()}`)).toBe(
			'https://thescoreboard.games/golf/:id',
		)
		expect(cleanReferrer('https://www.google.com/search?q=nertz+score')).toBe(
			'https://www.google.com',
		)
		expect(cleanUrl('not a url')).toBeUndefined()
	})

	it('scrubs what PostHog adds on its own', () => {
		expect(
			scrubProperties({
				$current_url: 'https://thescoreboard.games/players?q=Ann',
				$pathname: `/hearts/${ID}`,
				$referrer: 'https://example.com/some/page?u=1',
				$initial_referrer: '$direct',
				$session_entry_url: 'https://thescoreboard.games/?x=1',
				$set_once: { a: 1 },
				game: 'hearts',
			}),
		).toEqual({
			$current_url: 'https://thescoreboard.games/players',
			$pathname: '/hearts/:id',
			$referrer: 'https://example.com',
			$initial_referrer: '$direct',
			game: 'hearts',
		})
	})

	it('keeps only the newest offline events and ignores a damaged queue', () => {
		const item = (n: number): QueuedEvent => ({
			event: '$pageview',
			properties: {},
			timestamp: n,
		})
		let queue: QueuedEvent[] = []
		for (let n = 0; n < MAX_QUEUED + 5; n++) queue = appendToQueue(queue, item(n))
		expect(queue).toHaveLength(MAX_QUEUED)
		expect(queue[0].timestamp).toBe(5)

		expect(parseQueue(JSON.stringify(queue))).toEqual(queue)
		expect(parseQueue('{oops')).toEqual([])
		expect(parseQueue(JSON.stringify([item(1), { event: 'x' }, null]))).toEqual([item(1)])
	})

	it('reports crashes as plain data, without saved game ids', () => {
		const info = errorInfo(new TypeError(`No game ${ID}`))
		expect(info).toMatchObject({ name: 'TypeError', message: 'No game :id' })
		expect(info.stack).not.toContain(ID)
		const rebuilt = errorFromInfo(info)
		expect(rebuilt).toBeInstanceOf(Error)
		expect([rebuilt.name, rebuilt.message, rebuilt.stack]).toEqual([
			'TypeError',
			'No game :id',
			info.stack,
		])
		expect(errorInfo('oops')).toEqual({ name: 'Error', message: 'oops' })
	})

	it('names each game the same way from its store and its page', () => {
		for (const game of GAMES)
			expect(gameFromStorageKey(game.storageKey), game.name).toBe(gameFromPath(game.path))
	})
})
