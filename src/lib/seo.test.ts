import { describe, expect, it } from 'vitest'
import { GAMES } from '@/lib/games'
import {
	ABOUT_DESCRIPTION,
	CONTACT_DESCRIPTION,
	HOME_DESCRIPTION,
	HOME_TITLE,
	HOW_TO_PLAY_DESCRIPTION,
	MAX_DESCRIPTION_LENGTH,
	PRIVACY_DESCRIPTION,
	SCORE_SHEETS_DESCRIPTION,
	gameDescription,
	titleForPath,
} from '@/lib/seo'

describe('page titles', () => {
	it('names the game on its landing page and its saved games', () => {
		expect(titleForPath('/', GAMES)).toBe(HOME_TITLE)
		expect(titleForPath('/nertz', GAMES)).toBe('Nertz Score Keeper | Scoreboard')
		expect(titleForPath('/nertz/abc', GAMES)).toBe('Nertz Score Keeper | Scoreboard')
		expect(titleForPath('/phase10', GAMES)).toBe(
			'Phase 10 Score Keeper: Free Scoring App | Scoreboard',
		)
		expect(titleForPath('/uno', GAMES)).toBe('Uno Score Keeper: Free Scoring App | Scoreboard')
		expect(titleForPath('/euchre', GAMES)).toBe(
			'Euchre Scoreboard: Free Score Keeper App | Scoreboard',
		)
		expect(titleForPath('/euchre/score-sheet', GAMES)).toBe(
			'Euchre Score Sheets & Tally Cards: Free Printable | Scoreboard',
		)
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
			expect(description.length, game.name).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH)
		}
	})

	it('keeps every other page description short enough for link previews', () => {
		const pages = {
			home: HOME_DESCRIPTION,
			about: ABOUT_DESCRIPTION,
			privacy: PRIVACY_DESCRIPTION,
			contact: CONTACT_DESCRIPTION,
			howToPlay: HOW_TO_PLAY_DESCRIPTION,
			scoreSheets: SCORE_SHEETS_DESCRIPTION,
		}
		for (const [page, description] of Object.entries(pages)) {
			expect(description.length, page).toBeGreaterThan(50)
			expect(description.length, page).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH)
		}
	})
})
