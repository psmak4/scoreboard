import { describe, expect, it } from 'vitest'
import { GAMES } from '@/lib/games'
import {
	MAX_CARD_ROWS,
	MAX_SHEET_PLAYERS,
	defaultColumnCount,
	isSheetScan,
	scoreSheetPath,
	sheetDisplayUrl,
	sheetFooter,
	sheetQrUrl,
	sheetRows,
} from '@/lib/score-sheet'
import { MAX_DESCRIPTION_LENGTH, titleForPath } from '@/lib/seo'

/** Rows that still fit one Letter page with the reminders under them (fewer beside a table). */
const MAX_ROWS = 21
const MAX_ROWS_WITH_TABLE = 19
/** Small columns across the page, so each stays wide enough to write a score in. */
const MAX_CELLS = 16

describe('score sheets', () => {
	it('gives every game a printable sheet, Wild Card included', () => {
		for (const game of GAMES) expect(game.scoreSheet, game.name).toBeDefined()
	})

	it('names the game in the page title', () => {
		expect(titleForPath('/nertz/score-sheet', GAMES)).toBe(
			'Printable Nertz score sheet (free PDF) | Scoreboard',
		)
		expect(titleForPath(scoreSheetPath('/five-crowns'), GAMES)).toMatch(
			/Five Crowns score sheet/,
		)
		expect(titleForPath('/score-sheets', GAMES)).toMatch(/^Free printable score sheets/)
	})

	it('points the QR code at the live site, tagged as a scan', () => {
		expect(sheetQrUrl('/nertz')).toBe(
			'https://thescoreboard.games/nertz?utm_source=score-sheet',
		)
		expect(sheetDisplayUrl('/nertz')).toBe('thescoreboard.games/nertz')
		expect(isSheetScan('?utm_source=score-sheet')).toBe(true)
		expect(isSheetScan('?status=finished')).toBe(false)
		expect(isSheetScan('')).toBe(false)
	})

	for (const game of GAMES) {
		it(`${game.name}: a sheet that fits one page`, async () => {
			const sheet = await game.scoreSheet!()
			expect(sheet.description.length).toBeGreaterThan(50)
			expect(sheet.description.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH)
			expect(sheet.description).toMatch(/printable/i)
			expect(sheet.intro.length).toBeGreaterThan(30)
			expect(sheet.reminders.length).toBeGreaterThanOrEqual(2)
			expect(sheet.reminders.length).toBeLessThanOrEqual(5)

			const { columns } = sheet
			if (columns.kind === 'players') {
				expect(columns.min).toBeLessThanOrEqual(columns.default)
				expect(columns.default).toBeLessThanOrEqual(columns.max)
				expect(columns.max).toBeLessThanOrEqual(MAX_SHEET_PLAYERS)
				// Never more columns than the game seats.
				if (game.seats?.max) expect(columns.max).toBeLessThanOrEqual(game.seats.max)
				if (game.seats?.min) expect(columns.min).toBeGreaterThanOrEqual(game.seats.min)
			}
			const widest = columns.kind === 'players' ? columns.max : columns.count
			expect(widest * Math.max(1, sheet.perPlayer?.length ?? 1)).toBeLessThanOrEqual(
				MAX_CELLS,
			)
			expect(defaultColumnCount(columns)).toBeGreaterThan(0)

			const rows = [...sheetRows(sheet), ...sheetFooter(sheet)]
			expect(rows.length).toBeLessThanOrEqual(sheet.table ? MAX_ROWS_WITH_TABLE : MAX_ROWS)
			for (const cards of sheet.cards ?? []) {
				expect(cards.rows).toBeLessThanOrEqual(MAX_CARD_ROWS)
				expect(cards.groups.flatMap((g) => g.columns).length).toBeLessThanOrEqual(4)
			}
			// Labels key the rows, so they must be unique.
			const labels = rows.map((row) => row.label)
			expect(new Set(labels).size).toBe(labels.length)
		})
	}
})
