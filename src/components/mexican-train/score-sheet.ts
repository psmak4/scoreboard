import type { ScoreSheet } from '@/lib/score-sheet'

const doubles = ['12', '11', '10', '9', '8', '7', '6', '5', '4', '3', '2', '1', 'Blank']

const sheet: ScoreSheet = {
	description:
		'Free printable Mexican Train score sheet: all 13 rounds from double-12 to double-blank, with pip totals. Print or save a PDF.',
	intro: 'Each round starts on the next double down. Count your pips, and the lowest total wins.',
	columns: { kind: 'players', default: 6, min: 2, max: 8 },
	rowHeading: 'Double',
	rows: doubles.map((label) => ({ label })),
	reminders: [
		'When someone goes out, everyone else counts the pips left in their hand.',
		'Going out scores 0. If the round blocks, everyone counts what they’re holding.',
		'Double-blank left in your hand: 0, or 50 if your table plays it that way.',
		'After the last round, the lowest total wins.',
	],
}

export default sheet
