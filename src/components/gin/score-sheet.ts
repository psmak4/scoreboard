import type { ScoreSheet } from '@/lib/score-sheet'

const sheet: ScoreSheet = {
	description:
		'Free printable Gin Rummy score sheet: every hand to 100, then box and game bonuses for the final tally. Print or save a PDF.',
	intro: 'Score each hand to the winner and keep a running total. First to 100, then add the bonuses.',
	columns: { kind: 'players', default: 2, min: 2, max: 2 },
	perPlayer: ['Score', 'Total'],
	rowHeading: 'Hand',
	rows: 16,
	footer: [
		{ label: 'Total', sum: true },
		{ label: 'Boxes', hint: '25 per hand won' },
		{ label: 'Game', hint: '100, 200 shutout' },
		{ label: 'Final', sum: true },
	],
	fields: [{ label: 'Playing to', value: '100' }],
	reminders: [
		'Knock: score the difference between their deadwood and yours.',
		'Gin (no deadwood): their deadwood plus 25.',
		'Undercut: they score the difference plus 25.',
		'Face cards 10, aces 1, the rest their number.',
	],
}

export default sheet
