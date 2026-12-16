import { describe, expect, it } from 'vitest'
import { hasSavedGames, prerenderScript } from '@/lib/prerender'

const KEY = 'scoreboard-nertz-games'
const saved = (entries: unknown[]) =>
	JSON.stringify({ state: { games: { __type: 'Map', value: entries } }, version: 2 })

/** Runs a page's head script against a stand-in document, location and storage. */
const run = (script: string, url: string, items: Record<string, string> = {}) => {
	const dataset: Record<string, string> = {}
	const { pathname, search } = new URL(url, 'https://example.com')
	new Function('document', 'location', 'localStorage', script)(
		{ documentElement: { dataset } },
		{ pathname, search },
		{ getItem: (k: string) => items[k] ?? null },
	)
	return dataset.prerender
}

describe('hasSavedGames', () => {
	it('is true only for a store holding at least one game', () => {
		expect(hasSavedGames(null)).toBe(false)
		expect(hasSavedGames(saved([]))).toBe(false)
		expect(hasSavedGames(saved([['g1', { id: 'g1' }]]))).toBe(true)
	})
})

describe('prerenderScript', () => {
	const script = prerenderScript('/nertz', [KEY])

	it('hydrates the page it was rendered for', () => {
		expect(run(script, '/nertz')).toBe('live')
		expect(run(script, '/nertz', { [KEY]: saved([]) })).toBe('live')
	})

	it('holds the page body back while saved games load', () => {
		expect(run(script, '/nertz', { [KEY]: saved([['g1', { id: 'g1' }]]) })).toBe('hold')
		expect(run(script, '/nertz', { 'scoreboard-golf-games': saved([['g', {}]]) })).toBe('live')
	})

	it('starts over on any other page served the same HTML', () => {
		expect(run(script, '/nertz/abc')).toBe('stale')
		expect(run(script, '/players')).toBe('stale')
		expect(run(script, '/nertz?type=dice')).toBe('stale')
	})

	it('still hydrates when storage is off limits', () => {
		const blocked = prerenderScript('/', [KEY]).replace('localStorage.getItem', 'null.getItem')
		expect(run(blocked, '/')).toBe('live')
	})
})
