import type { ScoreSheet, SheetRow } from '@/lib/score-sheet'

const holes = (from: number): SheetRow[] =>
	Array.from({ length: 9 }, (_, i) => ({ label: String(from + i) }))

const sheet: ScoreSheet = {
	description:
		'Free printable Golf card game score sheet: 18 holes, front and back nine totals and the card values. Print or save a PDF.',
	intro: 'One hand per hole. Play nine or all eighteen, and the lowest total wins.',
	columns: { kind: 'players', default: 6, min: 2, max: 8 },
	rowHeading: 'Hole',
	rows: [
		...holes(1),
		{ label: 'Out', hint: 'Holes 1–9', sum: true },
		...holes(10),
		{ label: 'In', hint: 'Holes 10–18', sum: true },
	],
	reminders: [
		'At the end of each hole, add up the cards in front of you.',
		'Number cards count face value and aces are 1.',
		'Kings 0, 2s −2, jacks and queens 10.',
		'A matching pair in the same column cancels out to 0.',
	],
}

export default sheet
