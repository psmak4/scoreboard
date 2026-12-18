/**
 * A game's printable score sheet at /<game>/score-sheet: one page with a
 * blank grid for the table that would rather keep score on paper, a scoring
 * reminder, and a QR code that opens the game's score keeper in the app.
 *
 * Each game's sheet lives in `src/components/<game>/score-sheet.ts` and loads
 * only when its page opens (see `scoreSheet` in the game registry).
 */
import type { RulesTable } from '@/lib/how-to-play'
import { SITE_URL } from '@/lib/seo'

/** One row of the grid. */
export type SheetRow = {
	label: string
	/** Small print beside the label, like "Count 3s" or "25". */
	hint?: string
	/** A row you work out rather than play, like a subtotal. Shaded. */
	sum?: boolean
}

/** Who gets a column: any number of players (picked on the page), or a fixed set of teams or sides. */
export type SheetColumns =
	| {
			kind: 'players'
			/** How many columns the sheet starts with. */
			default: number
			min: number
			/** At most `MAX_SHEET_PLAYERS`, so the columns stay wide enough to write in. */
			max: number
	  }
	| {
			kind: 'teams'
			count: number
			/** What each column is, like "Team" or "Player or team". */
			label: string
	  }

/** A blank at the top of the sheet, like "Playing to 100". */
export type SheetField = { label: string; value?: string }

export type ScoreSheet = {
	/** For search results and link previews. At most `MAX_DESCRIPTION_LENGTH` characters. */
	description: string
	/** One line under the title, on the page and on paper. */
	intro: string
	columns: SheetColumns
	/** The little columns under each name, like ["Score", "Total"]. Leave out for one column. */
	perPlayer?: string[]
	/** What a row is, like "Round", "Hand" or "Hole". Heads the first column. */
	rowHeading: string
	/** The rows to play: a count (numbered from 1) or each row spelled out. */
	rows: number | SheetRow[]
	/** Rows under the grid's heavy line. Defaults to one shaded "Total" row. */
	footer?: SheetRow[]
	/** Blanks at the top after the date, like the target score. */
	fields?: SheetField[]
	/** "How scoring works" on paper: three to five short lines. */
	reminders: string[]
	/** A quick-reference table beside the reminders, like Phase 10's ten phases. */
	table?: RulesTable
}

/** The most player columns any sheet offers. */
export const MAX_SHEET_PLAYERS = 8

/** The page's address for a game at `path`, like "/nertz/score-sheet". */
export const scoreSheetPath = (path: string) => `${path}/score-sheet`

/** The page that lists every game's score sheet. */
export const SCORE_SHEETS_INDEX_PATH = '/score-sheets'

/** The rows to play, spelled out. */
export const sheetRows = (sheet: ScoreSheet): SheetRow[] =>
	typeof sheet.rows === 'number'
		? Array.from({ length: sheet.rows }, (_, i) => ({ label: String(i + 1) }))
		: sheet.rows

export const sheetFooter = (sheet: ScoreSheet): SheetRow[] =>
	sheet.footer ?? [{ label: 'Total', sum: true }]

/** How many name columns a sheet starts with. */
export const defaultColumnCount = (columns: SheetColumns) =>
	columns.kind === 'players' ? columns.default : columns.count

const SHEET_SCAN_PARAM = 'utm_source=score-sheet'

/**
 * Where a printed sheet's QR code goes: the game's score keeper on the real
 * site (never a deploy preview), tagged so analytics can tell scans apart.
 */
export const sheetQrUrl = (path: string) => `${SITE_URL}${path}?${SHEET_SCAN_PARAM}`

/** True when a page was opened from a printed sheet's QR code (see `sheetQrUrl`). */
export const isSheetScan = (search: string) =>
	new URLSearchParams(search).get('utm_source') === 'score-sheet'

/** The address printed under the QR code, for anyone without a camera handy. */
export const sheetDisplayUrl = (path: string) => `${SITE_URL.replace(/^https:\/\//, '')}${path}`
