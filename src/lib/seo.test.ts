import { describe, expect, it } from 'vitest'
import { GAMES } from '@/lib/games'
import { HOME_TITLE, gameDescription, titleForPath } from '@/lib/seo'

describe('page titles', () => {
	it('names the game on its landing page and its saved games', () => {
		expect(titleForPath('/', GAMES)).toBe(HOME_TITLE)
		expect(titleForPath('/nertz', GAMES)).toBe('Nertz Score Keeper | Scoreboard')
		expect(titleForPath('/nertz/abc', GAMES)).toBe('Nertz Score Keeper | Scoreboard')
		expect(titleForPath('/nertz/games', GAMES)).toBe('Nertz games | Scoreboard')
		expect(titleForPath('/nertzy', GAMES)).toBe('Scoreboard')
		expect(titleForPath('/about', GAMES)).toBe('About | Scoreboard')
		expect(titleForPath('/privacy', GAMES)).toBe('Privacy & terms | Scoreboard')
		expect(titleForPath('/contact', GAMES)).toBe('Contact | Scoreboard')
	})

	it('gives every game a search description of a sensible length', () => {
		for (const game of GAMES) {
			const description = gameDescription(game)
			expect(description.length, game.name).toBeGreaterThan(50)
			expect(description.length, game.name).toBeLessThanOrEqual(200)
		}
	})
})
