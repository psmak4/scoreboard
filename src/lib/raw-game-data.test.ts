import { beforeEach, describe, expect, it } from 'vitest'
import { rawGameData, savedDataForPath } from '@/lib/raw-game-data'

const KEY = 'scoreboard-test-games'
const save = {
	state: {
		games: {
			__type: 'Map',
			value: [
				['good', { id: 'good', players: [] }],
				['broken', { id: 'broken', players: 'oops' }],
			],
		},
	},
	version: 1,
}

beforeEach(() => localStorage.clear())

describe('rawGameData', () => {
	it("gives just the damaged game's entry for a game page", () => {
		localStorage.setItem(KEY, JSON.stringify(save))
		const data = rawGameData(KEY, 'broken')!
		expect(data.oneGame).toBe(true)
		expect(data.fileName).toBe('scoreboard-test-games-broken.json')
		expect(JSON.parse(data.json)).toEqual({
			storageKey: KEY,
			id: 'broken',
			game: { id: 'broken', players: 'oops' },
		})
	})

	it('falls back to the whole save, untouched, when it cannot pick one game out', () => {
		localStorage.setItem(KEY, '{not json')
		expect(rawGameData(KEY, 'broken')).toEqual({
			fileName: `${KEY}.json`,
			json: '{not json',
			oneGame: false,
		})
		localStorage.setItem(KEY, JSON.stringify(save))
		expect(rawGameData(KEY)!.json).toBe(JSON.stringify(save))
	})

	it('has nothing to offer when nothing is saved', () => {
		expect(rawGameData(KEY, 'any')).toBeNull()
	})

	it('never changes what is saved', () => {
		localStorage.setItem(KEY, JSON.stringify(save))
		rawGameData(KEY, 'broken')
		rawGameData(KEY)
		expect(localStorage.getItem(KEY)).toBe(JSON.stringify(save))
	})
})

describe('savedDataForPath', () => {
	const games = [{ path: '/nertz', storageKey: 'scoreboard-nertz-games' }]

	it('maps game pages to their saved data', () => {
		expect(savedDataForPath('/nertz/abc', games)).toEqual({
			storageKey: 'scoreboard-nertz-games',
			gameId: 'abc',
		})
		expect(savedDataForPath('/nertz', games)).toEqual({ storageKey: 'scoreboard-nertz-games' })
		expect(savedDataForPath('/players', games)).toBeNull()
		expect(savedDataForPath('/', games)).toBeNull()
	})
})
