import { describe, expect, it } from 'vitest'
import { GAMES } from '@/lib/games'
import { howToPlayPath } from '@/lib/how-to-play'
import { MAX_DESCRIPTION_LENGTH, titleForPath } from '@/lib/seo'

const guides = GAMES.filter((game) => game.category !== 'other')

describe('how-to-play guides', () => {
	it('gives every real game a guide (Wild Card is any game, so it has none)', () => {
		for (const game of guides) expect(game.howToPlay, game.name).toBeDefined()
		expect(GAMES.find((game) => game.path === '/wild-card')?.howToPlay).toBeUndefined()
	})

	it('names the game in the page title', () => {
		expect(titleForPath('/nertz/how-to-play', GAMES)).toBe(
			'How to play Nertz: rules & scoring | Scoreboard',
		)
		expect(titleForPath(howToPlayPath('/five-crowns'), GAMES)).toBe(
			'How to play Five Crowns: rules & scoring | Scoreboard',
		)
		expect(titleForPath('/how-to-play', GAMES)).toMatch(/^How to play/)
	})

	for (const game of guides) {
		it(`${game.name}: a complete guide with a short description`, async () => {
			const rules = await game.howToPlay!()
			expect(rules.description.length).toBeGreaterThan(50)
			expect(rules.description.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH)
			expect(rules.intro.length).toBeGreaterThan(80)
			expect(rules.sections.length).toBeGreaterThanOrEqual(5)
			expect(rules.faq.length).toBeGreaterThanOrEqual(2)

			// Anchors are unique, and don't clash with the page's own sections.
			const ids = rules.sections.map((section) => section.id)
			expect(new Set(ids).size).toBe(ids.length)
			expect(ids).not.toContain('questions')
			expect(ids).not.toContain('keep-score')
			for (const section of rules.sections) {
				expect(section.id, section.title).toMatch(/^[a-z0-9-]+$/)
				const pieces = [
					section.paragraphs,
					section.steps,
					section.bullets,
					section.table?.rows,
				].filter((piece) => piece && piece.length > 0)
				expect(pieces.length, section.title).toBeGreaterThan(0)
			}
			// Every guide says where its rules come from.
			expect(rules.sources.length).toBeGreaterThanOrEqual(1)
			for (const { label, url } of rules.sources) {
				expect(label.length).toBeGreaterThan(2)
				expect(url).toMatch(/^https:\/\//)
			}
			expect(new Set(rules.sources.map(({ url }) => url)).size).toBe(rules.sources.length)
			// Every guide ends a game the same way: a section on how to win.
			expect(ids).toContain('winning')
		})
	}
})
